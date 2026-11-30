import { Host, IconButton, RNHostView, Row, Text, useMaterialColors } from '@expo/ui/jetpack-compose';
import { semantics } from '@expo/ui/jetpack-compose/modifiers';
import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';
import type { QolipTransferControlsProps } from './qolipProductTransferNativeTypes';
export function QolipProductTransferControls(props: QolipTransferControlsProps) {
  const colors = useMaterialColors();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Host style={{ flex: 1 }} matchContents={{ vertical: true }}><Text style={{ typography: 'bodySmall' }}>{props.hint}</Text></Host>
    <Host matchContents><Row><IconButton enabled={!props.disabled} onClick={props.scan} modifiers={[semantics({ contentDescription: props.scanLabel })]}><RNHostView matchContents><SymbolView name={{ android: 'qr_code_scanner' }} size={24} tintColor={colors.onSurfaceVariant} /></RNHostView></IconButton>
      <IconButton enabled={!props.disabled} onClick={props.refresh} modifiers={[semantics({ contentDescription: props.refreshLabel })]}><RNHostView matchContents><SymbolView name={{ android: 'refresh' }} size={24} tintColor={colors.onSurfaceVariant} /></RNHostView></IconButton></Row></Host></View>;
}
