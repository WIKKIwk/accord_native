import { StandardX } from '../shared/buttons/StandardX.ios';
import { Button, Host, Image } from '@expo/ui/swift-ui';
import { accessibilityLabel, buttonBorderShape, buttonStyle, frame } from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';
import type { WorkerIconButtonProps } from './workerDialogTypes';
import { useWorkerColors } from './useWorkerColors';

export function WorkerIconButton({ icon, label, onPress, tonal, neutralIcon }: WorkerIconButtonProps) {
  const colors = useWorkerColors();
  if (icon === 'close') return <StandardX label={label} onPress={onPress} neutralIcon={neutralIcon} />;
  const symbol = icon === 'edit' ? 'pencil' : icon === 'back' ? 'arrow.left' : icon === 'photo' ? 'photo.badge.plus' : icon === 'scannedWips' ? 'qrcode.viewfinder' : icon === 'refresh' ? 'arrow.clockwise' : 'checkmark';
  return <Host matchContents>
    <Button onPress={onPress} modifiers={[frame({ width: 44, height: 44 }), buttonStyle(tonal ? Number(Platform.Version) >= 26 ? 'glass' : 'bordered' : 'plain'), buttonBorderShape('circle'), accessibilityLabel(label)]}>
      <Image systemName={symbol} size={17} color={colors.icon} />
    </Button>
  </Host>;
}
