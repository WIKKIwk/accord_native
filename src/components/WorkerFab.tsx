import { Fab, type FabAction } from '../shared/buttons';

const actions: readonly FabAction[] = [
  { id: 'scan', label: 'QR kodni skanerlash', icon: { ios: 'qrcode.viewfinder', android: 'qr_code_scanner' }, width: 246 },
  { id: 'daily', label: 'Kunlik ishlar', icon: { ios: 'calendar', android: 'today' }, width: 188 },
  { id: 'paddons', label: 'Paddonlar', icon: { ios: 'shippingbox', android: 'inventory_2' }, width: 164 },
];

type Props = { onSelect: (id: string) => void; onScan: () => void; bottomOffset?: number };

export function WorkerFab({ onSelect, onScan, bottomOffset }: Props) {
  return <Fab actions={actions} bottomOffset={bottomOffset} testIDPrefix="worker-fab"
    onSelect={id => { if (id === 'scan') onScan(); else onSelect(id); }} />;
}
