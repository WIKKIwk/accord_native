import { Button, Host, RNHostView, Row, Text } from '@expo/ui';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, useColorScheme } from 'react-native';
import { useWorkerColors } from '../../components/useWorkerColors';
import type { StandardButtonProps } from './buttonTypes';

export function useSheetButtonLabel({ label, variant, icon, largeLabel }: StandardButtonProps) {
  const colors = useWorkerColors();
  const dark = useColorScheme() === 'dark';
  const iconColor = variant === 'filled' || variant === 'submit' ? (dark ? '#162b21' : '#fff') : colors.icon;
  return icon || largeLabel ? <Row spacing={8} alignment="center">
    {icon && <RNHostView matchContents><SymbolView name={icon} size={20} tintColor={iconColor} /></RNHostView>}
    <Text textStyle={largeLabel ? { fontSize: 22, fontWeight: '600' } : undefined}>{label}</Text>
  </Row> : undefined;
}

export function SheetButton(props: StandardButtonProps) {
  const { label, onPress, disabled, variant = 'outlined', height, testID } = props;
  const content = useSheetButtonLabel(props);
  const button = <Button label={label} onPress={onPress} disabled={disabled} variant={variant === 'submit' ? 'filled' : variant} testID={testID}
    style={height ? { height } : undefined}>{content}</Button>;
  return props.inNativeHost ? button : <Host matchContents={{ vertical: true }} style={styles.host}>{button}</Host>;
}

const styles = StyleSheet.create({ host: { width: '100%' } });
