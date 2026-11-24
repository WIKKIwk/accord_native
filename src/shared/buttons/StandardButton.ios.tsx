import { Button, HStack, Image, Text } from '@expo/ui/swift-ui';
import { accessibilityIdentifier, buttonBorderShape, buttonStyle, controlSize, disabled, fixedSize, font, foregroundStyle, frame, multilineTextAlignment, tint } from '@expo/ui/swift-ui/modifiers';
import { Platform, PlatformColor } from 'react-native';
import { BaseHost as Host } from '../../components/BaseHost';
import { WORKER_ORDER_LAYOUT as layout } from '../../components/workerOrderLayout';
import { FORM_SUBMIT_HEIGHT, type StandardButtonProps } from './buttonTypes';

const actionColors = { complete: 'systemRed', pause: 'systemOrange', resume: 'systemBlue', start: 'systemGreen', report: 'systemBlue' } as const;

export function StandardButton({ label, onPress, disabled: inactive = false, variant = 'outlined', icon, largeLabel, orderAction, neutralLabel,
  height, testID, inNativeHost }: StandardButtonProps) {
  const symbol = typeof icon === 'string' ? icon : icon?.ios;
  const glass = parseInt(String(Platform.Version), 10) >= 26;
  const prominent = variant === 'filled' || variant === 'submit' || !!orderAction;
  const minHeight = variant === 'submit' ? height ?? FORM_SUBMIT_HEIGHT : layout.controlMinHeight;
  const button = <Button onPress={onPress} modifiers={[buttonStyle(prominent ? (glass ? 'glassProminent' : 'borderedProminent') : variant === 'text' ? 'plain' : (glass ? 'glass' : 'bordered')),
      buttonBorderShape('capsule'), controlSize('large'), frame({ maxWidth: Infinity, minHeight }),
      fixedSize({ horizontal: false, vertical: true }), ...(orderAction ? [tint(PlatformColor(actionColors[orderAction]))] : []),
      disabled(inactive), ...(testID ? [accessibilityIdentifier(testID)] : [])]}>
      <HStack spacing={layout.rowGap} modifiers={[frame({ maxWidth: Infinity })]}>
        {symbol ? <Image systemName={symbol} size={18} /> : null}
        <Text modifiers={[font({ textStyle: largeLabel ? 'title3' : 'headline', weight: 'semibold' }),
          ...(neutralLabel ? [foregroundStyle(PlatformColor('label'))] : []), multilineTextAlignment('center'), fixedSize({ horizontal: false, vertical: true })]}>{label}</Text>
      </HStack>
    </Button>;
  return inNativeHost ? button : <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>{button}</Host>;
}
