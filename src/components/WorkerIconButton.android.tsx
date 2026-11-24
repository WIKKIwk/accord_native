import { FilledTonalIconButton, Host, IconButton, RNHostView, useMaterialColors } from '@expo/ui/jetpack-compose';
import { semantics, size } from '@expo/ui/jetpack-compose/modifiers';
import { SymbolView } from 'expo-symbols';
import { StandardX } from '../shared/buttons/StandardX';
import type { WorkerIconButtonProps } from './workerDialogTypes';

export function WorkerIconButton({ icon, label, onPress, tonal }: WorkerIconButtonProps) {
  const colors = useMaterialColors();
  if (icon === 'close') return <StandardX label={label} onPress={onPress} tonal={tonal ?? false} />;
  const Component = tonal ? FilledTonalIconButton : IconButton;
  return <Host matchContents style={{ width: 40, height: 40 }}>
    <Component onClick={onPress} modifiers={[size(40, 40), semantics({ contentDescription: label })]}>
      <RNHostView matchContents><SymbolView name={{ android: icon === 'back' ? 'arrow_back' : icon === 'photo' ? 'add_photo_alternate' : icon === 'scannedWips' ? 'qr_code_scanner' : icon }} size={20} tintColor={colors.onSurfaceVariant} /></RNHostView>
    </Component>
  </Host>;
}
