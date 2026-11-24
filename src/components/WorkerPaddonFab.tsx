import { Platform } from 'react-native';
import { Fab, type FabAction } from '../shared/buttons';
import type { useWorkerPaddonDetail, WorkerPaddonDetailProps } from './useWorkerPaddonDetail';
import type { useWorkerPaddonList } from './useWorkerPaddonList';

export function WorkerPaddonListFab({ model }: { model: ReturnType<typeof useWorkerPaddonList> }) {
  const { state, p, t, canCreate, canTransfer } = model;
  const ios = Platform.OS === 'ios';
  const actions: FabAction[] = [];
  if (canTransfer) actions.push({ id: 'transfer', label: p('worker.paddon.transfer.title'),
    icon: { ios: 'arrow.up.arrow.down', android: 'swap_vert' }, width: 310 });
  if (canCreate || (ios && state.apparatus)) actions.push({ id: 'create', label: p('worker.paddon.create'),
    icon: { ios: 'plus', android: 'add' }, width: 250, disabled: !canCreate });
  if (!actions.length) return null;
  return <Fab actions={actions} bottomOffset={ios ? 88 : 16} testIDPrefix="worker-paddon-fab"
    openLabel={t(ios ? 'Amallar' : 'Amallarni ochish')} closeLabel={t('Amallarni yopish')} onSelect={id => {
      if (!model.current() || model.presentation.isOpen()) return;
      if (id === 'transfer' && canTransfer) model.transfer();
      else if (id === 'create' && canCreate) void model.create();
    }} />;
}

type DetailFabProps = {
  model: ReturnType<typeof useWorkerPaddonDetail>;
  renderPrimaryAction?: WorkerPaddonDetailProps['renderPrimaryAction'];
};

export function WorkerPaddonDetailFab({ model, renderPrimaryAction }: DetailFabProps) {
  const { state, p, t, canManage, blocked } = model;
  const ios = Platform.OS === 'ios';
  const actions: FabAction[] = [];
  if (state.scanning) {
    actions.push({ id: 'confirm', label: p('worker.paddon.scan.confirm', { count: state.scanned.length }),
      icon: { ios: 'checkmark', android: 'check' }, width: 300, disabled: !model.canConfirmScan || state.review },
    { id: 'close', label: p('worker.paddon.scan.close'), icon: { ios: 'xmark', android: 'close' },
      width: 210, disabled: blocked || state.review });
  } else {
    const count = state.selected.length;
    if (!count) actions.push({ id: 'scan', label: p('worker.paddon.add_wip'), icon: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner' },
      width: 330, disabled: !canManage });
    for (const mode of ['add', 'remove'] as const) {
      const label = p(`worker.paddon.${mode}`);
      actions.push({ id: mode, label: state.mode === mode && count ? `${label} (${count})` : label,
        icon: mode === 'add' ? { ios: 'plus', android: 'playlist_add' } : { ios: 'minus', android: 'playlist_remove' },
        width: 220, disabled: !canManage || (count > 0 && state.mode !== mode) });
    }
    if (count) actions.push({ id: 'cancel', label: p('worker.action.cancel'), icon: { ios: 'xmark', android: 'close' },
      width: 200, disabled: ios ? blocked : !canManage });
  }
  const onSelect = (id: string) => {
    if (!model.current() || model.presentation.isOpen() || !actions.some(action => action.id === id && !action.disabled)) return;
    switch (id) {
      case 'scan': model.controller.startScan(); break;
      case 'add':
      case 'remove': void model.edit(id); break;
      case 'cancel': void model.cancelSelection(); break;
      case 'confirm': void model.controller.confirmScan(); break;
      case 'close': void model.cancelScan(); break;
    }
  };
  if (renderPrimaryAction) return renderPrimaryAction(actions.map(({ id, label, disabled }) => ({ id, label, enabled: !disabled })), onSelect);
  return <Fab actions={actions} onSelect={onSelect} bottomOffset={ios ? 88 : 16} testIDPrefix="worker-paddon-detail-fab"
    openLabel={t(ios ? 'Amallar' : 'Amallarni ochish')} closeLabel={t('Amallarni yopish')} resetKey={`${state.scanning}:${state.mode ?? ''}`} />;
}
