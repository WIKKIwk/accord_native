import { ListItem } from '@expo/ui';
import { Button, HStack, Spacer, Text } from '@expo/ui/swift-ui';
import { accessibilityLabel, labelStyle } from '@expo/ui/swift-ui/modifiers';
import { ActivityIndicator, View } from 'react-native';
import { BaseHost } from '../components/BaseHost';
import { TransferDropZone, TransferPickerHeader, TwoPaneTransfer } from '../shared/transfer';
import { adminWorkMapMoveSame, type AdminWorkMapMoveSelection } from './adminWorkMapMoveModel';
import type { AdminWorkMapMovePane, AdminWorkMapMoveProps, AdminWorkMapMoveRow } from './adminWorkMapMoveTypes';

const header = (pane: AdminWorkMapMovePane) => <TransferPickerHeader testID={`admin-move-${pane.id}-picker`} title={pane.name} icon={{ ios: 'gearshape.2', android: 'precision_manufacturing' }} onPress={pane.onPick} />;
const rowId = (row: AdminWorkMapMoveRow) => row.id;
const rowContent = (row: AdminWorkMapMoveRow) => ({ code: row.code, title: row.title, subtitle: row.supporting });

/** @v2 _MoveDropZone: select orders and drag them by the handle into the other pane. */
function MovePane({ pane }: { pane: AdminWorkMapMovePane }) {
  return <View style={{ flex: 1 }}>
    {!pane.loaded ? <View style={{ flex: 1 }} /> : <TransferDropZone<AdminWorkMapMoveRow, AdminWorkMapMoveSelection> testID={`admin-move-${pane.id}-list`}
      zone={pane.zone} items={pane.rows} itemId={rowId} sameZone={adminWorkMapMoveSame} row={rowContent} selectedIds={pane.selectedIds}
      isItemDisabled={row => pane.isItemDisabled(row)} canMoveTo={pane.canMoveTo} dragItems={pane.dragItems}
      onToggleSelect={id => pane.onToggleSelect(id)} onMove={pane.onMove} empty={pane.empty} batchLabel={pane.batchLabel}
      onRefresh={pane.onRefresh} onEndReached={pane.hasMore && pane.error == null && !pane.loading ? () => { void pane.onMore(); } : undefined} />}
    {pane.error != null && <BaseHost matchContents={{ vertical: true }}><HStack spacing={8}><Text>{pane.error}</Text><Spacer />
      <Button label={pane.retryLabel} systemImage="arrow.clockwise" onPress={() => { void pane.onRefresh(); }}
        modifiers={[labelStyle('iconOnly'), accessibilityLabel(pane.retryLabel)]} /></HStack></BaseHost>}
  </View>;
}
/** @v2 _MoveModulePage: two apparatus panes; a move is allowed only while both panes show one server revision. */
export function AdminWorkMapMove(props: AdminWorkMapMoveProps) {
  const top = props.panes.find(pane => pane.id === 'top'), bottom = props.panes.find(pane => pane.id === 'bottom');
  return <View style={{ flex: 1 }}>
    {(!!props.error || !!props.empty) && <BaseHost matchContents={{ vertical: true }}>
      {!!props.error && <ListItem supportingText={props.error} onPress={() => { void props.onRetry(); }}>{props.retryLabel}</ListItem>}
      {!!props.empty && <Text>{props.empty}</Text>}
    </BaseHost>}
    {props.loading && !props.panes.length && <ActivityIndicator />}
    {top && bottom && <View style={{ flex: 1, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 4 }}>
      <TwoPaneTransfer testID="admin-move" topHeader={header(top)} topBody={<MovePane pane={top} />} bottomHeader={header(bottom)} bottomBody={<MovePane pane={bottom} />} />
    </View>}
  </View>;
}
