import { SymbolView } from 'expo-symbols';
import { type ColorValue, Pressable, StyleSheet } from 'react-native';
import type { StandardXProps } from './buttonTypes';

type Props = StandardXProps & { iconColor: ColorValue; backgroundColor: ColorValue };

export function StandardXPressable({ onPress, label = 'Yopish', tonal = true, size = 40, testID, iconColor, backgroundColor }: Props) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} onPress={onPress}
    hitSlop={4} android_ripple={{ borderless: false }}
    style={[styles.close, size !== 40 && { width: size, height: size, borderRadius: size / 2 }, tonal && { backgroundColor }]}>
    <SymbolView name={{ android: 'close', web: 'close' }} size={size >= 48 ? 24 : 20} tintColor={iconColor} />
  </Pressable>;
}

const styles = StyleSheet.create({
  close: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
