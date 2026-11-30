import type { AdminApparatus } from '../apparatusApi';
import type { AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';
import { adminWorkMapMoveIsUnassigned } from './adminWorkMapMoveModel';
import { adminWorkMapMoveAssignMap, adminWorkMapMoveCanMove, adminWorkMapMoveIsAlternativeFor, adminWorkMapMoveRequiresTransfer,
  adminWorkMapMoveReturnMap, type AdminWorkMapMoveAuthority, type AdminWorkMapMoveOrder } from './adminWorkMapMoveRules';

type Order = AdminWorkMapMoveOrder;
type Writer = {
  transfer(input: { order_id: string; from_apparatus: string; to_apparatus: string; reason: string; idempotency_key: string }): Promise<Order>;
  moveBatch(input: { map_ids: string[]; from_apparatus: string; to_apparatus: string }): Promise<Order[]>;
  saveMap(map: Order['map']): Promise<Order>;
};
export type AdminWorkMapMoveCommandDeps = {
  /** Releases the one-move-at-a-time guard; null while another move runs. */
  begin(): (() => void) | null;
  /** The original account and screen are still current. */
  isCurrent(): boolean;
  authority(): AdminWorkMapMoveAuthority | null;
  /** Sales managers and read-only viewers never move orders. */
  allowed: boolean;
  askReason(input: { count: number; from: AdminApparatus; to: AdminApparatus }): Promise<string | null>;
  notify(message: string, tone: 'success' | 'error'): void;
  text(key: string, values?: Record<string, unknown>): string;
  writer(): Writer;
  /** Moved orders leave the selection. */
  settled(ids: readonly string[]): void;
  /** Re-reads both panes. */
  refresh(): Promise<void>;
  now(): number;
};

const idSet = (orders: readonly Order[]) => new Set(orders.map(order => order.map.id.trim()));
const incomplete = (message: string) => Object.assign(new Error(message), { code: 'move_incomplete' });
/** @v2 _savedProductionMapOrdersByIdOrThrow */
function byIdOrThrow(saved: readonly Order[], expected: ReadonlySet<string>, message: string) {
  const byId = new Map(saved.map(item => [item.map.id.trim(), item]));
  if (byId.size !== expected.size || [...expected].some(id => !byId.has(id))) throw incomplete(message);
  return byId;
}
/** @v2 _adminActionErrorText: server and contract errors carry their own message. */
function errorText(error: unknown, fallback: string) {
  return error instanceof Error && typeof (error as { code?: unknown }).code === 'string' && error.message ? error.message : fallback;
}

/** @v2 _moveOrdersBetweenApparatus: one guarded move of `ids` from one Move pane to the other. */
export async function adminWorkMapMoveOrders(deps: AdminWorkMapMoveCommandDeps, ids: readonly string[], from: AdminWorkMapMoveSelection, to: AdminWorkMapMoveSelection) {
  const release = deps.begin(); if (!release) return;
  try { await perform(deps, ids, from, to); } finally { release(); }
}

async function perform(deps: AdminWorkMapMoveCommandDeps, ids: readonly string[], from: AdminWorkMapMoveSelection, to: AdminWorkMapMoveSelection) {
  const authority = deps.authority();
  if (!authority || !deps.allowed || !deps.isCurrent() || !ids.length) return;
  const orders = ids.map(id => authority.orders.get(id.trim()));
  if (orders.some(order => !order)) { deps.notify(deps.text('production.move.invalid_target'), 'error'); return; }
  const found = orders as Order[];
  if (adminWorkMapMoveIsUnassigned(from) && !adminWorkMapMoveIsUnassigned(to)) return assign(deps, found, to);
  if (!adminWorkMapMoveIsUnassigned(from) && adminWorkMapMoveIsUnassigned(to)) return returnToUnassigned(deps, found, from);
  if (adminWorkMapMoveIsUnassigned(from) || adminWorkMapMoveIsUnassigned(to) || from.id.trim() === to.id.trim()) return;
  if (found.some(order => !adminWorkMapMoveCanMove(order, to, from))) { deps.notify(deps.text('production.move.invalid_target'), 'error'); return; }
  const state = (order: Order) => authority.queueState(order.map.id, from.id);
  const transfers = (order: Order) => adminWorkMapMoveRequiresTransfer(state(order), authority.interactionMode(order.map.id, from.id));
  if (found.some(order => state(order) === 'in_progress')) { deps.notify(deps.text('production.move.in_progress'), 'error'); return; }
  const transferOrders = found.filter(transfers), pendingOrders = found.filter(order => state(order) === 'pending' && !transfers(order));
  let reason = '';
  if (transferOrders.length) {
    const answer = await deps.askReason({ count: transferOrders.length, from, to });
    if (answer == null || !deps.isCurrent()) return;
    reason = answer;
  }
  const saved = new Map<string, Order>();
  try {
    const writer = deps.writer(), stamp = deps.now();
    for (const [index, order] of transferOrders.entries()) {
      const result = await writer.transfer({ order_id: order.map.id, from_apparatus: from.id, to_apparatus: to.id, reason,
        idempotency_key: `app-transfer-${order.map.id.trim()}-${stamp}-${index}` });
      if (!deps.isCurrent()) return;
      saved.set(order.map.id.trim(), result);
    }
    if (pendingOrders.length) {
      const result = await writer.moveBatch({ map_ids: pendingOrders.map(order => order.map.id), from_apparatus: from.id, to_apparatus: to.id });
      if (!deps.isCurrent()) return;
      byIdOrThrow(result, idSet(pendingOrders), deps.text('production.move.incomplete')).forEach((value, key) => saved.set(key, value));
    }
    byIdOrThrow([...saved.values()], idSet(found), deps.text('production.move.incomplete'));
    deps.settled([...saved.keys()]);
    await deps.refresh();
    if (deps.isCurrent()) deps.notify(deps.text('production.move.success', { count: found.length }), 'success');
  } catch (error) {
    if (!deps.isCurrent()) return;
    if (saved.size) {
      deps.settled([...saved.keys()]);
      deps.notify(deps.text('production.move.partial', { moved: saved.size, total: found.length }), 'error');
    } else deps.notify(errorText(error, deps.text('production.move.failed')), 'error');
    await deps.refresh();
  }
}

/** @v2 _assignAlternativeOrdersToApparatus: from Tanlanmagan, the order's alternative group is assigned to `apparatus`. */
async function assign(deps: AdminWorkMapMoveCommandDeps, orders: Order[], apparatus: AdminApparatus) {
  if (orders.some(order => !adminWorkMapMoveIsAlternativeFor(order, apparatus))) { deps.notify(deps.text('production.move.invalid_target'), 'error'); return; }
  await save(deps, orders.map(order => adminWorkMapMoveAssignMap(order.map, apparatus)), idSet(orders),
    'production.move.assign_incomplete', 'production.move.assign_success', 'production.move.assign_failed');
}

/** @v2 _returnOrdersToUnassigned: the group assigned to `source` returns to its alternatives. */
async function returnToUnassigned(deps: AdminWorkMapMoveCommandDeps, orders: Order[], source: AdminApparatus) {
  const maps = orders.map(order => adminWorkMapMoveReturnMap(order.map, source));
  if (maps.some(map => map === null)) { deps.notify(deps.text('production.move.not_unassigned'), 'error'); return; }
  await save(deps, maps as Order['map'][], idSet(orders),
    'production.move.return_incomplete', 'production.move.return_success', 'production.move.return_failed');
}

async function save(deps: AdminWorkMapMoveCommandDeps, maps: Order['map'][], ids: ReadonlySet<string>, incompleteKey: string, successKey: string, failedKey: string) {
  try {
    const writer = deps.writer(), saved: Order[] = [];
    for (const map of maps) { saved.push(await writer.saveMap(map)); if (!deps.isCurrent()) return; }
    byIdOrThrow(saved, ids, deps.text(incompleteKey));
    deps.settled([...ids]);
    deps.notify(deps.text(successKey, { count: ids.size }), 'success');
    await deps.refresh();
  } catch (error) {
    if (!deps.isCurrent()) return;
    deps.notify(errorText(error, deps.text(failedKey)), 'error');
    await deps.refresh();
  }
}
