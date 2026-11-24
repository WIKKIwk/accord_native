import { Button, Host, Image } from '@expo/ui/swift-ui';
import { accessibilityIdentifier, accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, frame, labelStyle } from '@expo/ui/swift-ui/modifiers';
import { Platform, PlatformColor } from 'react-native';
import type { StandardXProps } from './buttonTypes';

type Props = StandardXProps & { inSwiftUIHost?: boolean };

export function StandardX({ onPress, label = 'Yopish', testID, neutralIcon, size, inNativeHost, inSwiftUIHost = false }: Props) {
  const glass = parseInt(String(Platform.Version), 10) >= 26;
  const modifiers = [
    buttonStyle(glass ? 'glass' : 'bordered'), buttonBorderShape('circle'), controlSize('large'),
    ...(size ? [frame({ width: size, height: size })] : neutralIcon ? [frame({ minWidth: 44, minHeight: 44 })] : []),
    accessibilityLabel(label), ...(testID ? [accessibilityIdentifier(testID)] : []),
  ];
  const button = neutralIcon ? <Button {...(glass ? { role: 'close' as const } : {})} onPress={onPress} modifiers={modifiers}>
    <Image systemName="xmark" size={20} color={PlatformColor('label')} />
  </Button> : <Button {...(glass ? { role: 'close' as const } : { label, systemImage: 'xmark' as const })} onPress={onPress}
    modifiers={[...modifiers, labelStyle('iconOnly')]} />;
  return inNativeHost || inSwiftUIHost ? button : <Host matchContents>{button}</Host>;
}
