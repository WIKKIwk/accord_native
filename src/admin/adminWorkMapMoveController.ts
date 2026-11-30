import type { AdminApparatus } from '../apparatusApi';
import { adminWorkMapCurrent } from './adminWorkMapCurrent';
import { AdminWorkMapController, type AdminWorkMapPage, type AdminWorkMapRequest, type AdminWorkMapState } from './adminWorkMapController';
import { adminWorkMapMoveAuthority, type AdminWorkMapMoveAuthority } from './adminWorkMapMoveRules';
import { adminWorkMapMoveDefaults, adminWorkMapMovePickerOptions, adminWorkMapMoveSame, adminWorkMapMoveScope,
  type AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';

export type AdminWorkMapMoveState = { top: AdminWorkMapMoveSelection | null; bottom: AdminWorkMapMoveSelection | null;
  topWindow: AdminWorkMapState; bottomWindow: AdminWorkMapState; selected: ReadonlySet<string> };
type Dependencies = { isCurrent: () => boolean; read: (request: AdminWorkMapRequest & { search: string; cursor?: string | null }, witness: () => boolean) => Promise<AdminWorkMapPage | null> };
type Side = 'top' | 'bottom';
export type AdminWorkMapMovePicker = { generation: number; side: Side; selected: AdminWorkMapMoveSelection; options: readonly AdminWorkMapMoveSelection[] };
const none: ReadonlySet<string> = new Set();
/** Retries at most this many times when the two windows load different revisions; V2 waits for its live stream instead. */
const reconcileLimit = 3;
/**
 * Opposite Move windows plus the V2 order selection. A move is certified only by `authority()`: both windows loaded,
 * settled and on one epoch/revision. Commands run one at a time through `begin()`.
 */
export class AdminWorkMapMoveController {
  readonly topWindow: AdminWorkMapController;
  readonly bottomWindow: AdminWorkMapController;
  private state: AdminWorkMapMoveState;
  private catalog: readonly AdminApparatus[] = [];
  private pickerGeneration = 0;
  private listeners = new Set<() => void>();
  private active = false;
  private disposed = false;
  private invalidating = false;
  private batching = false;
  private stop: (() => void)[];
  private acting = false;
  private reconciles = 0;
  constructor(private readonly deps: Dependencies) {
    this.topWindow = new AdminWorkMapController({ ...deps, request: null });
    this.bottomWindow = new AdminWorkMapController({ ...deps, request: null });
    this.state = { top: null, bottom: null, topWindow: this.topWindow.getSnapshot(), bottomWindow: this.bottomWindow.getSnapshot(), selected: none };
    this.stop = [this.topWindow.subscribe(() => { this.publish({ topWindow: this.topWindow.getSnapshot() }); this.reconcile(); }),
      this.bottomWindow.subscribe(() => { this.publish({ bottomWindow: this.bottomWindow.getSnapshot() }); this.reconcile(); })];
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private current() { return !this.disposed && !this.invalidating && adminWorkMapCurrent(this.deps.isCurrent) && !this.disposed && !this.invalidating; }
  private publish(patch: Partial<AdminWorkMapMoveState>) {
    this.state = { ...this.state, ...patch }; if (!this.batching) this.listeners.forEach(listener => listener());
  }
  /** @v2 _toggleMoveOrderSelection: one selection across both panes. */
  toggle(id: string) {
    if (!this.current() || !this.active) return;
    const value = id.trim(), next = new Set(this.state.selected);
    if (!next.delete(value)) next.add(value);
    this.publish({ selected: next });
  }
  /** Drops settled orders from the selection. */
  forget(ids: readonly string[]) {
    if (!this.current() || !ids.some(id => this.state.selected.has(id.trim()))) return;
    const next = new Set(this.state.selected); ids.forEach(id => next.delete(id.trim())); this.publish({ selected: next });
  }
  authority(): AdminWorkMapMoveAuthority | null {
    return this.current() && this.active ? adminWorkMapMoveAuthority(this.topWindow.actionPages(), this.bottomWindow.actionPages()) : null;
  }
  /** One move at a time; returns the release function, or null while another move runs. */
  begin(): (() => void) | null {
    if (this.acting || !this.current() || !this.active) return null;
    this.acting = true; let released = false;
    return () => { if (!released) { released = true; this.acting = false; } };
  }
  /** Two independent reads may land on different revisions; re-read the older one a few times rather than certify a mixed pair. */
  private reconcile() {
    if (!this.current() || !this.active || this.batching) return;
    const top = this.topWindow.revision(), bottom = this.bottomWindow.revision();
    if (!top || !bottom || this.state.topWindow.error != null || this.state.bottomWindow.error != null) return;
    if (top.epoch === bottom.epoch && top.revision === bottom.revision) { this.reconciles = 0; return; }
    if (this.reconciles >= reconcileLimit) return;
    this.reconciles++;
    // The older window catches up; a different epoch re-reads both.
    const stale = top.epoch !== bottom.epoch ? null : (top.revision ?? -1) < (bottom.revision ?? -1) ? this.topWindow : this.bottomWindow;
    queueMicrotask(() => { if (this.current() && this.active) void (stale ? stale.reload() : this.reload()); });
  }
  start() { if (this.current()) { this.topWindow.start(); this.bottomWindow.start(); } }
  setCatalog(catalog: readonly AdminApparatus[]) {
    if (!this.current()) return;
    this.catalog = catalog; this.pickerGeneration++;
    this.state = { ...this.state, ...adminWorkMapMoveDefaults(catalog, this.state.top, this.state.bottom) }; this.configure();
  }
  setActive(active: boolean) { if (this.current() && this.active !== active) { this.active = active; this.pickerGeneration++; this.configure(); } }
  picker(side: Side): AdminWorkMapMovePicker | null {
    const selected = this.state[side], opposite = this.state[side === 'top' ? 'bottom' : 'top'];
    if (!this.current() || !this.active || !selected || !opposite) return null;
    return { generation: this.pickerGeneration, side, selected, options: adminWorkMapMovePickerOptions(this.catalog, opposite) };
  }
  choose(picker: AdminWorkMapMovePicker, selection: AdminWorkMapMoveSelection): boolean {
    if (!this.current() || !this.active || picker.generation !== this.pickerGeneration) return false;
    const opposite = this.state[picker.side === 'top' ? 'bottom' : 'top'];
    if (!opposite) return false;
    const selected = adminWorkMapMovePickerOptions(this.catalog, opposite).find(item => adminWorkMapMoveSame(item, selection));
    if (!selected) return false;
    const same = adminWorkMapMoveSame(this.state[picker.side], selected);
    this.pickerGeneration++; this.state = { ...this.state, [picker.side]: selected }; this.configure();
    if (same) void this.reload();
    return true;
  }
  private configure() {
    this.batching = true;
    try {
      const { top, bottom } = this.state, ready = this.active && top != null && bottom != null;
      // @v2 _pickMoveApparatus clears the paged selection whenever the pair changes.
      this.reconciles = 0; if (this.state.selected.size) this.state = { ...this.state, selected: none };
      this.topWindow.configure(ready ? { view: 'move', apparatus: adminWorkMapMoveScope(top), target: adminWorkMapMoveScope(bottom) } : null);
      this.bottomWindow.configure(ready ? { view: 'move', apparatus: adminWorkMapMoveScope(bottom), target: adminWorkMapMoveScope(top) } : null);
    } finally { this.batching = false; this.publish({}); }
  }
  setQuery(value: string) { if (this.current()) { this.topWindow.setQuery(value); this.bottomWindow.setQuery(value); } }
  async reload() { if (this.current() && this.active) await Promise.all([this.topWindow.reload(), this.bottomWindow.reload()]); }
  invalidate() {
    if (this.disposed || this.invalidating) return;
    this.invalidating = true; this.pickerGeneration++; this.catalog = []; this.batching = true;
    try { this.topWindow.invalidate(); this.bottomWindow.invalidate(); this.state = { ...this.state, top: null, bottom: null, selected: none }; }
    finally { this.batching = false; try { this.publish({}); } finally { this.invalidating = false; } }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.pickerGeneration++; this.catalog = []; this.batching = true;
    try { this.topWindow.dispose(); this.bottomWindow.dispose(); this.state = { ...this.state, top: null, bottom: null, selected: none }; }
    finally { this.batching = false; try { this.publish({}); } finally { this.stop.forEach(stop => stop()); this.listeners.clear(); } }
  }
}
