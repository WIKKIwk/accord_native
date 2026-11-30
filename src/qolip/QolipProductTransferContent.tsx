import { ActivityIndicator, View } from 'react-native';
import { WorkerSheetButton } from '../components/WorkerSheetButton';
import { TransferDropZone, TransferMessage, TransferPage, TransferPickerHeader, TwoPaneTransfer } from '../shared/transfer';
import { QolipProductTransferControls } from './QolipProductTransferNative';
import { useQolipProductTransfer } from './useQolipProductTransfer';
import type { QolipTransferProduct } from './qolipProductTransferState';

const normalized = (value: string) => value.trim().toLowerCase();
const moldId = (mold: QolipTransferProduct) => normalized(mold.qolip_code);
const sameProduct = (a: QolipTransferProduct, b: QolipTransferProduct) => normalized(a.code) === normalized(b.code);

export function QolipProductTransferContent() {
  const model = useQolipProductTransfer();
  if (model.loading) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  if (model.error) return <TransferPage><WorkerSheetButton label={model.text('action.retry')} onPress={() => { void model.controller.reload(); }} /></TransferPage>;
  const disabled = model.saving || model.scanning;
  const header = (side: 'source' | 'target') => <TransferPickerHeader testID={`qolip-product-transfer-${side}`}
    title={model[side]?.name ?? model.text(`product_transfer.${side}`)} disabled={disabled} onPress={() => model.pickProduct(side === 'source')}
    icon={side === 'source' ? { ios: 'shippingbox', android: 'inventory_2' } : { ios: 'folder', android: 'drive_file_move' }} />;
  const pane = (side: 'source' | 'target') => {
    const product = model[side];
    if (!product) return <TransferMessage text={model.text(`product_transfer.${side}`)} />;
    const scroll = model.scrollRequest?.code === normalized(product.code) ? model.scrollRequest.sequence : undefined;
    return <TransferDropZone<QolipTransferProduct, QolipTransferProduct> testID={`qolip-product-transfer-${side}-list`} zone={product}
      items={model.controller.forProduct(product)} itemId={moldId} sameZone={sameProduct} selectedIds={model.selected} scrollToTopKey={scroll}
      row={mold => ({ code: mold.qolip_code, title: mold.name, subtitle: model.subtitle(mold) })}
      isItemDisabled={mold => mold.is_in_use || disabled}
      canMoveTo={(mold, target, origin) => !disabled && !mold.is_in_use && target.code !== origin.code}
      dragItems={(mold, zone) => model.controller.dragItems(mold, zone)}
      onToggleSelect={(code, zone) => model.controller.toggle(code, zone)}
      onMove={(molds, from, to) => { void model.controller.move(molds.map(moldId), from, to); }}
      empty={model.text('product_transfer.empty')} batchLabel={count => model.text('product_transfer.move', { count })} />;
  };
  return <TransferPage><View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 16 }}>
    <QolipProductTransferControls hint={model.text('product_transfer.hint')} scanLabel={model.text('scanner.title.mold')} refreshLabel={model.text('tasks.check')}
      disabled={disabled} scan={() => { void model.controller.scanSource(); }} refresh={() => { void model.controller.reload(); }} />
    <View style={{ flex: 1, paddingTop: 8 }}>
      <TwoPaneTransfer topHeader={header('source')} topBody={pane('source')} bottomHeader={header('target')} bottomBody={pane('target')} />
    </View>
    {model.content}
  </View></TransferPage>;
}
