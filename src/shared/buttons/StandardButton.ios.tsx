import { Button, HStack, Image, Text } from '@expo/ui/swift-ui';
import { buttonBorderShape, buttonStyle, controlSize, disabled, font, frame, multilineTextAlignment } from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';
import { BaseHost } from '../../components/BaseHost';
import type { StandardButtonProps } from './buttonTypes';

export function StandardButton({ label, onPress, disabled: inactive = false, variant = 'outlined', icon, largeLabel }: StandardButtonProps) {
  const symbol = typeof icon === 'string' ? icon : icon?.ios;
  const glass = parseInt(String(Platform.Version), 10) >= 26;
  const styles = { filled: glass ? 'glassProminent' : 'borderedProminent', outlined: glass ? 'glass' : 'bordered', text: 'plain' } as const;
  return <BaseHost matchContents={{ vertical: true }} style={{ width: '100%' }}>
    <Button onPress={onPress} modifiers={[buttonStyle(styles[variant]), buttonBorderShape('capsule'), controlSize('large'), disabled(inactive)]}>
      <HStack spacing={9} modifiers={[frame({ maxWidth: Infinity })]}>
        {symbol ? <Image systemName={symbol} size={19} /> : null}
        <Text modifiers={[font({ textStyle: largeLabel ? 'title3' : 'headline', weight: 'semibold' }), multilineTextAlignment('center')]}>{label}</Text>
      </HStack>
    </Button>
  </BaseHost>;
}
