import { StyleSheet, Text, View } from 'react-native';
import type { PanGesture } from 'react-native-gesture-handler';
import { useBaseTheme } from '../components/useBaseTheme';
import { WorkerIconButton } from '../components/WorkerIconButton';
import { WorkerQueueConnectionProgress } from '../components/WorkerQueueConnectionProgress';
import { WorkerSheetButton } from '../components/WorkerSheetButton';
import { TransferDropZone, TransferMessage, TransferPickerHeader, TwoPaneTransfer } from '../shared/transfer';
import { adminWorkMapMoveSame, type AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';
import type { AdminWorkMapMovePane, AdminWorkMapMoveProps, AdminWorkMapMoveRow } from './adminWorkMapMoveTypes';

type ListContext = { active?: boolean; pagerGesture?: PanGesture };
const rowId = (row: AdminWorkMapMoveRow) => row.id;
const rowContent = (row: AdminWorkMapMoveRow) => ({ code: row.code, title: row.title, subtitle: row.supporting });
const header = (pane: AdminWorkMapMovePane) => <TransferPickerHeader testID={`admin-move-${pane.id}-picker`} title={pane.name} icon={{ ios: 'gearshape.2', android: 'precision_manufacturing' }} onPress={pane.onPick} />;

/** @v2 _MoveDropZone: select orders and drag them by the handle into the other pane. */
function MovePane({ pane }: { pane: AdminWorkMapMovePane }) {
  const { colors } = useBaseTheme();
  return <View style={styles.fill}>
    {!pane.loaded ? <View style={styles.fill} /> : <TransferDropZone<AdminWorkMapMoveRow, AdminWorkMapMoveSelection> testID={`admin-move-${pane.id}-list`}
      zone={pane.zone} items={pane.rows} itemId={rowId} sameZone={adminWorkMapMoveSame} row={rowContent} selectedIds={pane.selectedIds}
      isItemDisabled={row => pane.isItemDisabled(row)} canMoveTo={pane.canMoveTo} dragItems={pane.dragItems}
      onToggleSelect={id => pane.onToggleSelect(id)} onMove={pane.onMove} empty={pane.empty} batchLabel={pane.batchLabel}
      onRefresh={pane.onRefresh} onEndReached={pane.hasMore && pane.error == null && !pane.loading ? () => { void pane.onMore(); } : undefined} />}
    {pane.error != null && <View style={styles.retry} testID={`admin-move-${pane.id}-retry`}>
      <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>{pane.error}</Text>
      <WorkerIconButton icon="refresh" label={pane.retryLabel} onPress={() => { void pane.onRefresh(); }} />
    </View>}
  </View>;
}

/** `active` and `pagerGesture` come from the work map pager; the native list scrolls on its own. */
export function AdminWorkMapMove(props: AdminWorkMapMoveProps & ListContext) {
  const { colors } = useBaseTheme();
  const top = props.panes.find(pane => pane.id === 'top'), bottom = props.panes.find(pane => pane.id === 'bottom');
  return <View style={styles.fill}>
    {props.error && <View style={styles.problem}>
      <Text style={{ color: colors.onSurfaceVariant }}>{props.error}</Text>
      <WorkerSheetButton variant="text" label={props.retryLabel} onPress={() => { void props.onRetry(); }} />
    </View>}
    {!!props.empty && <TransferMessage text={props.empty} />}
    <WorkerQueueConnectionProgress active={props.loading || props.panes.some(pane => pane.loading)} />
    {top && bottom && <View style={styles.split}>
      <TwoPaneTransfer testID="admin-move" topHeader={header(top)} topBody={<MovePane pane={top} />}
        bottomHeader={header(bottom)} bottomBody={<MovePane pane={bottom} />} />
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 }, retry: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  message: { flex: 1 }, problem: { paddingHorizontal: 16, paddingTop: 8 },
  split: { flex: 1, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 4 },
});
