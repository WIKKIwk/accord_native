import { Button, Host } from '@expo/ui/swift-ui';
import { accessibilityIdentifier, accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, labelStyle } from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';
import type { StandardXProps } from './buttonTypes';

type Props = StandardXProps & { inSwiftUIHost?: boolean };

export function StandardX({ onPress, label = 'Yopish', testID, inSwiftUIHost = false }: Props) {
  const glass = parseInt(String(Platform.Version), 10) >= 26;
  const button = <Button {...(glass ? { role: 'close' as const } : { label, systemImage: 'xmark' as const })} onPress={onPress}
    modifiers={[buttonStyle(glass ? 'glass' : 'bordered'), buttonBorderShape('circle'), controlSize('large'), labelStyle('iconOnly'),
      accessibilityLabel(label), ...(testID ? [accessibilityIdentifier(testID)] : [])]} />;
  return inSwiftUIHost ? button : <Host matchContents>{button}</Host>;
}
