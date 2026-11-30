/** @v2 production_map_pechat_rules.dart. Canonical physical limits, not display-name heuristics. */
export const productionMapRubberSizeFromWidth = (width: number) => { if (!Number.isFinite(width))
    throw new RangeError('Non-finite Dart ceil'); return Math.min(27, Math.max(1, Math.ceil(width / 50))) * 50; };
export function productionMapRecommendedPechatColorCount(roll: number | null, width: number | null) { const hasRoll = roll !== null && roll > 0, hasWidth = width !== null && width > 0; if (!hasRoll && !hasWidth)
    return null; let count = 0; if (hasRoll) {
    if (roll > 9)
        return null;
    count = roll > 8 ? 9 : roll > 7 ? 8 : 7;
} if (hasWidth) {
    const size = productionMapRubberSizeFromWidth(width);
    if (size > 1350)
        return null;
    count = Math.max(count, size > 1050 ? 9 : size > 850 ? 8 : 7);
} return count || null; }
export function productionMapPechatCanHandleOrder(count: number, roll: number | null, width: number | null) { if (roll !== null && roll > count)
    return false; if (width === null || width <= 0)
    return true; if (!Number.isFinite(width) || width > 1350)
    return false; const size = productionMapRubberSizeFromWidth(width); return count === 7 ? size <= 850 : count === 8 ? size >= 150 && size <= 1050 : count === 9 ? size >= 800 && size <= 1350 : false; }
export function productionMapPechatCompatibilitySummary(roll: number | null, width: number | null) { const recommended = productionMapRecommendedPechatColorCount(roll, width), compatible = [7, 8, 9].filter(count => (recommended === null || count >= recommended) && productionMapPechatCanHandleOrder(count, roll, width)), label = (count: number) => `${count} ta rangli bosma`; if (!compatible.length)
    return 'Mos bosma topilmadi'; const text = compatible.map(label).join(', '); return recommended === null ? `Mos bosma: ${text}` : `Minimal ${label(recommended)} • Mos: ${text}`; }

type MoveNode = { kind: string; apparatus_id: string; alternative_group_id: string; alternative_assigned_apparatus_id: string };
type MoveApparatus = { id: string; operation: string; technology: string; lifecycle_state: string; color_stations: number | null;
  min_web_width_mm: number | null; max_web_width_mm: number | null };

/** @v2 productionMapPechatCanMoveOrder */
export function productionMapPechatCanMoveOrder(count: number, roll: number | null, width: number | null, sourceCount: number | null) {
  const recommended = productionMapRecommendedPechatColorCount(roll, width);
  if (recommended !== null && count < recommended) return false;
  if (sourceCount !== null && count < sourceCount) return width !== null && width > 0 && productionMapPechatCanHandleOrder(count, roll, width);
  if (roll === null || roll <= 0 || width === null || width <= 0) return count !== 9;
  return productionMapPechatCanHandleOrder(count, roll, width);
}

/** @v2 productionMapApparatusProfileCanHandleOrder */
export function productionMapApparatusProfileCanHandleOrder(apparatus: MoveApparatus, roll: number | null, width: number | null) {
  const stations = apparatus.color_stations;
  if (roll !== null && roll > 0 && stations !== null && roll > stations) return false;
  if (width === null || width <= 0) return true;
  if (apparatus.min_web_width_mm !== null && width < apparatus.min_web_width_mm) return false;
  return apparatus.max_web_width_mm === null || width <= apparatus.max_web_width_mm;
}

const effectiveApparatusId = (node: MoveNode) => node.alternative_assigned_apparatus_id.trim() || node.apparatus_id.trim();

/** @v2 productionMapAlternativeAssignedGroupContainsTarget */
export function productionMapAlternativeAssignedGroupContainsTarget(nodes: readonly MoveNode[], fromApparatusId: string, toApparatusId: string) {
  const from = fromApparatusId.trim(), to = toApparatusId.trim();
  if (!from || !to) return false;
  const groups = new Set(nodes.filter(node => node.kind === 'apparatus' && node.alternative_group_id.trim() &&
    node.alternative_assigned_apparatus_id.trim() === from).map(node => node.alternative_group_id.trim()));
  if (!groups.size) return true;
  return nodes.some(node => node.kind === 'apparatus' && groups.has(node.alternative_group_id.trim()) &&
    (node.apparatus_id.trim() === to || node.alternative_group_id.trim().startsWith('print_transfer_')));
}

/** @v2 productionMapUnassignedAlternativeGroupContainsTarget */
export function productionMapUnassignedAlternativeGroupContainsTarget(nodes: readonly MoveNode[], fromApparatusId: string, toApparatusId: string) {
  const from = fromApparatusId.trim(), to = toApparatusId.trim();
  if (!from || !to) return false;
  const groups = new Set(nodes.filter(node => node.kind === 'apparatus' && node.alternative_group_id.trim() &&
    !node.alternative_assigned_apparatus_id.trim() && node.apparatus_id.trim() === from).map(node => node.alternative_group_id.trim()));
  return [...groups].some(group => {
    const members = nodes.filter(node => node.kind === 'apparatus' && node.alternative_group_id.trim() === group);
    return members.length > 0 && members.every(node => !node.alternative_assigned_apparatus_id.trim()) && members.some(node => node.apparatus_id.trim() === to);
  });
}

/** @v2 productionMapCanMoveOrderToApparatus: same operation (and technology off print), physical print limits and alternative groups. */
export function productionMapCanMoveOrderToApparatus(nodes: readonly MoveNode[], from: MoveApparatus, to: MoveApparatus, roll: number | null, width: number | null) {
  const fromId = from.id.trim(), toId = to.id.trim();
  if (!fromId || !toId || fromId === toId) return false;
  const sources = nodes.filter(node => node.kind === 'apparatus' && (effectiveApparatusId(node) === fromId || node.apparatus_id.trim() === fromId));
  if (!sources.length) return false;
  const fromOperation = from.operation.trim(), toOperation = to.operation.trim();
  if (!fromOperation || !toOperation || fromOperation !== toOperation) return false;
  if (fromOperation !== 'print') {
    const fromTechnology = from.technology.trim(), toTechnology = to.technology.trim();
    if (!fromTechnology || !toTechnology || fromTechnology !== toTechnology) return false;
  } else {
    if (from.lifecycle_state !== 'active' || to.lifecycle_state !== 'active' || !productionMapApparatusProfileCanHandleOrder(to, roll, width)) return false;
    if (to.technology !== 'flexographic' && to.color_stations !== null &&
      !productionMapPechatCanMoveOrder(to.color_stations, roll, width, from.color_stations)) return false;
  }
  if (sources.some(node => node.alternative_group_id.trim()))
    return productionMapAlternativeAssignedGroupContainsTarget(nodes, fromId, toId) || productionMapUnassignedAlternativeGroupContainsTarget(nodes, fromId, toId);
  if (fromOperation === 'print' && to.technology === 'flexographic') return true;
  if (to.color_stations === null) return true;
  return productionMapPechatCanMoveOrder(to.color_stations, roll, width, from.color_stations);
}
