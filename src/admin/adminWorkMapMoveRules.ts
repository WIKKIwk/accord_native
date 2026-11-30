import type { AdminApparatus } from '../apparatusApi';
import type { productionMapSavedFromJson } from '../workerProductionMapSaved';
import type { AdminWorkMapPage } from './adminWorkMapController';
import { adminWorkMapMoveIsUnassigned, type AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';
import { productionMapCanMoveOrderToApparatus } from './productionMapPechatRules';

export type AdminWorkMapMoveOrder = ReturnType<typeof productionMapSavedFromJson>;
type MapDefinition = AdminWorkMapMoveOrder['map'];
export type AdminWorkMapMoveQueueState = 'print_preflight' | 'in_progress' | 'paused' | 'frozen' | 'completed' | 'pending';

/** Full maps and queue facts of both Move windows, certified by one shared epoch and revision. */
export type AdminWorkMapMoveAuthority = {
  orders: ReadonlyMap<string, AdminWorkMapMoveOrder>;
  queueState(orderId: string, apparatusId: string): AdminWorkMapMoveQueueState;
  interactionMode(orderId: string, apparatusId: string): string;
};

/** @v2 _adminActiveWindowVersionsMatch plus the loaded/clean window condition; anything else fails closed. */
export function adminWorkMapMoveAuthority(top: readonly AdminWorkMapPage[] | null, bottom: readonly AdminWorkMapPage[] | null): AdminWorkMapMoveAuthority | null {
  if (!top?.length || !bottom?.length) return null;
  const pages = [...top, ...bottom], first = pages[0];
  if (pages.some(page => page.epoch !== first.epoch || page.revision !== first.revision || !page.snapshot)) return null;
  const orders = new Map<string, AdminWorkMapMoveOrder>(), states = new Map<string, string>(), modes = new Map<string, string>();
  const key = (apparatus: string, order: string) => `${apparatus.trim()}\u0000${order.trim()}`;
  for (const page of pages) {
    const snapshot = page.snapshot!;
    for (const id of page.order_ids) {
      const saved = snapshot.maps.find(item => item?.map?.id === id) as AdminWorkMapMoveOrder | undefined;
      if (!saved) return null;
      orders.set(id.trim(), saved);
    }
    for (const [apparatus, rows] of Object.entries(snapshot.queue_states ?? {}))
      for (const [order, state] of Object.entries(rows)) states.set(key(apparatus, order), state);
    for (const [apparatus, rows] of Object.entries(snapshot.queue_action_controls ?? {}))
      for (const [order, control] of Object.entries(rows)) modes.set(key(apparatus, order), String(control?.interaction?.mode ?? ''));
  }
  return { orders, queueState: (order, apparatus) => adminWorkMapMoveQueueState(states.get(key(apparatus, order))),
    interactionMode: (order, apparatus) => modes.get(key(apparatus, order)) ?? '' };
}

/** @v2 apparatusQueueOrderStateFromRaw */
export function adminWorkMapMoveQueueState(raw: string | undefined): AdminWorkMapMoveQueueState {
  const value = raw?.trim().toLowerCase();
  return value === 'print_preflight' || value === 'in_progress' || value === 'paused' || value === 'frozen' || value === 'completed' ? value : 'pending';
}

/** @v2 _moveOrderRequiresSessionTransfer: paused, or pending after a requeue, needs the apparatus-transfer command with a reason. */
export function adminWorkMapMoveRequiresTransfer(state: AdminWorkMapMoveQueueState, mode: string) {
  return state === 'paused' || (state === 'pending' && (mode === 'requeued_waiting' || mode === 'requeued_ready'));
}

/** @v2 _isAlternativeOrderForApparatus */
export function adminWorkMapMoveIsAlternativeFor(order: AdminWorkMapMoveOrder, apparatus: AdminApparatus) {
  return order.map.nodes.some(node => node.kind === 'apparatus' && !!node.alternative_group_id.trim() && node.apparatus_id === apparatus.id);
}

/** @v2 _canMoveOrderToApparatus */
export function adminWorkMapMoveCanMove(order: AdminWorkMapMoveOrder, target: AdminWorkMapMoveSelection, source: AdminWorkMapMoveSelection) {
  if (adminWorkMapMoveIsUnassigned(source)) return !adminWorkMapMoveIsUnassigned(target) && adminWorkMapMoveIsAlternativeFor(order, target);
  if (adminWorkMapMoveIsUnassigned(target)) return adminWorkMapMoveReturnMap(order.map, source) !== null;
  return productionMapCanMoveOrderToApparatus(order.map.nodes, source, target, order.map.roll_count, order.map.print_val_size_mm ?? order.map.width_mm);
}

/** @v2 _isUnassignedAlternativeCandidateForApparatus */
export function adminWorkMapMoveUnassignedCandidate(order: AdminWorkMapMoveOrder, apparatus: AdminWorkMapMoveSelection) {
  if (adminWorkMapMoveIsUnassigned(apparatus)) return false;
  const matching = new Set<string>(), assigned = new Set<string>();
  for (const node of order.map.nodes) {
    const group = node.alternative_group_id.trim();
    if (node.kind !== 'apparatus' || !group) continue;
    if (node.apparatus_id === apparatus.id) matching.add(group);
    if (node.alternative_assigned_apparatus_id.trim()) assigned.add(group);
  }
  return [...matching].some(group => !assigned.has(group));
}

/** @v2 _returnAssignedMapToAlternatives: clears the alternative group assigned to `source`. */
export function adminWorkMapMoveReturnMap(map: MapDefinition, source: AdminApparatus): MapDefinition | null {
  const group = map.nodes.find(node => node.kind === 'apparatus' && node.alternative_group_id.trim() &&
    node.alternative_assigned_apparatus_id === source.id)?.alternative_group_id.trim();
  if (!group) return null;
  return { ...map, nodes: map.nodes.map(node => node.alternative_group_id.trim() === group
    ? { ...node, alternative_assigned_title: '', alternative_assigned_apparatus_id: '' } : node) };
}

/** @v2 _assignAlternativeMapToApparatus: assigns the alternative group that offers `apparatus`. */
export function adminWorkMapMoveAssignMap(map: MapDefinition, apparatus: AdminApparatus): MapDefinition {
  const group = map.nodes.find(node => node.kind === 'apparatus' && node.alternative_group_id.trim() && node.apparatus_id === apparatus.id)
    ?.alternative_group_id.trim();
  if (!group) return map;
  return { ...map, nodes: map.nodes.map(node => node.alternative_group_id.trim() === group
    ? { ...node, alternative_assigned_title: apparatus.name.trim(), alternative_assigned_apparatus_id: apparatus.id } : node) };
}

/** @v2 _moveDragPayload: the zone's selected orders, plus the dragged one when it is not selected; alone without a selection. */
export function adminWorkMapMoveDragIds(id: string, zoneIds: readonly string[], selected: ReadonlySet<string>) {
  const chosen = zoneIds.filter(item => selected.has(item.trim()));
  return !chosen.length ? [id] : chosen.some(item => item.trim() === id.trim()) ? chosen : [...chosen, id];
}
