import { TransferDropZone, TransferMessage, TransferPickerHeader, TwoPaneTransfer } from '../shared/transfer';
import type { useWorkerPaddonTransfer } from './useWorkerPaddonTransfer';

type Model = ReturnType<typeof useWorkerPaddonTransfer>;
type Side = Model['sides'][number];
type Row = Side['rows'][number];

const none = new Set<string>();
const batchId = (row: Row) => row.batch.batch_id;
const same = (a: string, b: string) => a === b;

/** @v2 AparatchiPaddonTransferScreen panes: source and target Paddons in the shared TwoPaneTransfer. */
export function WorkerPaddonTransferPanes({ h }: { h: Model }) {
  const { state, p } = h, editable = h.sides.every(side => side.editable);
  const header = (side: Side) => <TransferPickerHeader testID={`paddon-transfer-${side.side}`} title={side.title} disabled={h.blocked}
    icon={{ ios: 'shippingbox', android: 'pallet' }} onPress={() => { void h.pick(side.side); }} />;
  const zone = (side: Side) => !side.code ? <TransferMessage text={side.empty} />
    : <TransferDropZone<Row, string> testID={`paddon-transfer-list-${side.code}`} zone={side.code} items={side.rows} itemId={batchId} sameZone={same}
      row={row => row.line} selectedIds={state.selectedCode === side.code ? new Set(state.selected) : none}
      isItemDisabled={row => !row.selectable}
      canMoveTo={(row, target, source) => !h.blocked && editable && row.selectable && target !== source}
      dragItems={(row, source, rows) => { const ids = new Set(h.dragIds(source, row.batch)); return rows.filter(item => ids.has(batchId(item))); }}
      onToggleSelect={(id, code) => h.controller.toggle(code, id)}
      onMove={(rows, from) => { if (h.current()) void h.drop(from, rows.map(batchId)); }}
      empty={side.empty} batchLabel={count => p('worker.paddon.transfer.move', { count })} />;
  const [source, target] = h.sides;
  return <TwoPaneTransfer testID="paddon-transfer" topHeader={header(source)} topBody={zone(source)} bottomHeader={header(target)} bottomBody={zone(target)} />;
}
