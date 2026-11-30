import { Button, Host, HStack, Text } from '@expo/ui/swift-ui';
import { buttonStyle, disabled, font, frame, labelStyle } from '@expo/ui/swift-ui/modifiers';
import type { QolipTransferControlsProps } from './qolipProductTransferNativeTypes';
export function QolipProductTransferControls(props: QolipTransferControlsProps) {
  return <Host matchContents={{ vertical: true }}><HStack spacing={8}><Text modifiers={[font({ textStyle: 'caption' }), frame({ maxWidth: Infinity, alignment: 'leading' })]}>{props.hint}</Text>
    <Button label={props.scanLabel} systemImage="qrcode.viewfinder" onPress={props.scan} modifiers={[buttonStyle('bordered'), labelStyle('iconOnly'), disabled(props.disabled), frame({ minHeight: 44 })]} />
    <Button label={props.refreshLabel} systemImage="arrow.clockwise" onPress={props.refresh} modifiers={[buttonStyle('bordered'), labelStyle('iconOnly'), disabled(props.disabled), frame({ minHeight: 44 })]} />
  </HStack></Host>;
}
