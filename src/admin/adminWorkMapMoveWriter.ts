import type { Session } from '../auth';
import { adminTransferProductionMapOrder, type ProductionMapTransferInput } from '../productionMapTransferApi';
import { adminMoveProductionMapOrdersBatch } from '../workerProductionMapMoveApi';
import { adminSaveProductionMap } from './productionMapDraftApi';
import type { ProductionMapDraft } from './productionMapDraftModel';
import { adminWorkMapGuard } from './adminWorkMapReader';

export type AdminWorkMapMoveWriter = ReturnType<typeof adminWorkMapMoveWriter>;

/** Move writes inherit the Work Map account witness; a write that returns after the account changed is never applied. */
export function adminWorkMapMoveWriter(session: Session, isWitnessCurrent: () => boolean) {
  const { guard } = adminWorkMapGuard(session, isWitnessCurrent);
  return {
    async transfer(input: ProductionMapTransferInput) { guard(); const saved = await adminTransferProductionMapOrder(session, input); guard(); return saved; },
    async moveBatch(input: { map_ids: string[]; from_apparatus: string; to_apparatus: string }) {
      guard(); const saved = await adminMoveProductionMapOrdersBatch(session, input); guard(); return saved;
    },
    async saveMap(map: ProductionMapDraft) { guard(); const saved = await adminSaveProductionMap(session, map, guard); guard(); return saved; },
  };
}
