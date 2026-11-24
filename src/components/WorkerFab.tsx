import { useWorkerOrderText } from './useWorkerOrderText';
import { Fab, type FabAction } from '../shared/buttons';

const actions: readonly FabAction[] = [
  { id: 'scan', label: 'QR scan qilish', icon: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner' }, width: 246 },
  { id: 'daily', label: 'Kunlik ish', icon: { ios: 'calendar', android: 'today' }, width: 188 },
  { id: 'paddons', label: 'Paddonlar', icon: { ios: 'shippingbox', android: 'inventory_2' }, width: 164 },
];

type Props = { onSelect: (id: string) => void; onScan: () => void; showPaddons: boolean; bottomOffset?: number };

export function WorkerFab({ onSelect, onScan, showPaddons, bottomOffset }: Props) {
  const { t } = useWorkerOrderText();
  const visibleActions = actions.filter(action => action.id !== 'paddons' || showPaddons)
    .map(action => ({ ...action, label: t(action.label) }));
  return <Fab actions={visibleActions} openLabel={t('Amallar')} closeLabel={t('Amallarni yopish')} bottomOffset={bottomOffset} testIDPrefix="worker-fab"
    onSelect={id => { if (id === 'scan') onScan(); else if (id !== 'paddons' || showPaddons) onSelect(id); }} />;
}
