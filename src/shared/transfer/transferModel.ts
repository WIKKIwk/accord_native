/** Shared, view-free rules of V2 TwoPaneTransfer and TransferDropZone. */

export type TransferPoint = { x: number; y: number };
export type TransferRect = { x: number; y: number; width: number; height: number };

/**
 * V2 qolip and paddon payload: a selected row carries every selected, movable row of its zone in list order;
 * an unselected row moves alone.
 */
export function transferDragItems<T>(item: T, zoneItems: readonly T[], selected: ReadonlySet<string>,
  itemId: (item: T) => string, movable: (item: T) => boolean): T[] {
  if (!selected.has(itemId(item))) return [item];
  return zoneItems.filter(row => selected.has(itemId(row)) && movable(row));
}

/** V2 DragTarget: a zone accepts only from another zone and only when every dragged item may enter it. */
export function transferAccepts<T, Z>(items: readonly T[], target: Z, source: Z,
  sameZone: (a: Z, b: Z) => boolean, canMoveTo: (item: T, target: Z, source: Z) => boolean) {
  return !sameZone(source, target) && items.length > 0 && items.every(item => canMoveTo(item, target, source));
}

/** V2 `blocked`: another zone is veiled while any dragged item cannot enter it. */
export function transferBlocked<T, Z>(items: readonly T[], target: Z, source: Z,
  sameZone: (a: Z, b: Z) => boolean, canMoveTo: (item: T, target: Z, source: Z) => boolean) {
  return !sameZone(source, target) && items.some(item => !canMoveTo(item, target, source));
}

export function transferContains(rect: TransferRect, point: TransferPoint) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

/** V2 TwoPaneTransfer divider: each vertical drag delta over the layout height, kept within 24–76%. */
export class TransferSplit {
  private ratio = 0.5;
  private height = 0;
  private last = 0;
  private listeners = new Set<() => void>();
  getSnapshot = () => this.ratio;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  setHeight(value: number) { this.height = Number.isFinite(value) ? value : 0; }
  begin() { this.last = 0; }
  /** `translationY` is the distance since the drag began; only its change moves the divider. */
  drag(translationY: number) {
    if (!Number.isFinite(translationY)) return;
    const delta = translationY - this.last; this.last = translationY;
    if (this.height <= 0) return;
    const next = Math.max(0.24, Math.min(0.76, this.ratio + delta / this.height));
    if (next !== this.ratio) { this.ratio = next; this.listeners.forEach(listener => listener()); }
  }
}

/** Pane weights from the rendered ratio. Keep this a pure function of the snapshot: React Compiler caches method results. */
export function transferFlex(ratio: number) { const top = Math.round(ratio * 1000); return { top, bottom: 1000 - top }; }
