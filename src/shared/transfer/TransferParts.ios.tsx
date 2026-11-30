import { Text as NativeText, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, lineLimit, truncationMode } from '@expo/ui/swift-ui/modifiers';
import { BlurView } from 'expo-blur';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { PlatformColor, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';
import { BaseHost } from '../../components/BaseHost';
import type { TransferPickerHeaderProps, TransferRowProps } from './transferTypes';

const corner = 12;

/** The iOS 26 header and tab bar float over the screen; the native safe area keeps both panes between them. */
export function TransferPage({ children }: { children: ReactNode }) {
  return <SafeAreaView edges={{ top: true, bottom: true }}>{children}</SafeAreaView>;
}

/** Inset-grouped row: number badge, `code • title`, supporting text and the drag handle. */
export function TransferRow({ content, index, first, last, selected, disabled, lifted = false, onPress, handle, testID }: TransferRowProps) {
  const radius = lifted ? corner : undefined;
  return <Pressable testID={testID} disabled={!onPress} onPress={onPress} accessibilityRole="button"
    accessibilityState={{ selected, disabled }} accessibilityLabel={[content.code, content.title, content.subtitle].filter(Boolean).join(', ')}
    style={({ pressed }) => [styles.row, {
      borderTopLeftRadius: radius ?? (first ? corner : 0), borderTopRightRadius: radius ?? (first ? corner : 0),
      borderBottomLeftRadius: radius ?? (last ? corner : 0), borderBottomRightRadius: radius ?? (last ? corner : 0),
      backgroundColor: pressed ? PlatformColor('systemGray4') : PlatformColor('secondarySystemGroupedBackground'),
    }, lifted && styles.lifted]}>
    <View style={[styles.content, disabled && styles.disabled]}>
      <View style={[styles.badge, { backgroundColor: selected ? PlatformColor('systemBlue') : PlatformColor('tertiarySystemFill') }]}>
        <Text style={[styles.badgeText, { color: selected ? '#ffffff' : PlatformColor('label') }]}>{String(index + 1)}</Text>
      </View>
      <BaseHost style={styles.text} matchContents={{ vertical: true }}><VStack alignment="leading" spacing={3}>
        <NativeText modifiers={[lineLimit(1), truncationMode('tail')]}>
          {!!content.code && <NativeText modifiers={[font({ textStyle: 'subheadline', weight: 'semibold' }), foregroundStyle(PlatformColor('secondaryLabel'))]}>{`${content.code} • `}</NativeText>}
          <NativeText modifiers={[font({ textStyle: 'headline' })]}>{content.title}</NativeText>
        </NativeText>
        {!!content.subtitle && <NativeText modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(PlatformColor('secondaryLabel')),
          lineLimit(1), truncationMode('tail')]}>{content.subtitle}</NativeText>}
      </VStack></BaseHost>
    </View>
    {handle}
    {!last && !lifted && <View style={styles.separator} />}
  </Pressable>;
}

export function TransferDragHandle({ disabled }: { disabled: boolean }) {
  return <View style={[styles.handle, disabled && styles.disabled]} accessibilityElementsHidden importantForAccessibility="no">
    <SymbolView name="line.3.horizontal" size={20} tintColor={PlatformColor('tertiaryLabel')} />
  </View>;
}

/** Bordered capsule that opens the pane's picker. */
export function TransferPickerHeader({ title, icon, onPress, disabled = false, testID }: TransferPickerHeaderProps) {
  const enabled = !!onPress && !disabled;
  return <Pressable testID={testID} disabled={!enabled} onPress={onPress} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !enabled }}
    style={({ pressed }) => [styles.header, { opacity: !enabled ? 0.45 : pressed ? 0.6 : 1 }]}>
    <SymbolView name={icon.ios} size={15} tintColor={PlatformColor('systemBlue')} accessibilityElementsHidden importantForAccessibility="no" />
    <Text numberOfLines={1} ellipsizeMode="tail" style={styles.headerTitle}>{title}</Text>
    <SymbolView name="chevron.down" size={12} weight="semibold" tintColor={PlatformColor('systemBlue')} accessibilityElementsHidden importantForAccessibility="no" />
  </Pressable>;
}

export function TransferMessage({ text }: { text: string }) {
  return <View style={styles.message}><Text style={styles.messageText}>{text}</Text></View>;
}

export function TransferBatchLabel({ text }: { text: string }) {
  return <Text style={styles.batch}>{text}</Text>;
}

/** Covers a pane that cannot take the current drag. */
export function TransferVeil() {
  return <BlurView pointerEvents="none" intensity={18} tint="systemUltraThinMaterial" style={StyleSheet.absoluteFill} />;
}

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4, overflow: 'hidden' },
  lifted: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, overflow: 'visible' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  disabled: { opacity: 0.45 },
  badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
  separator: { position: 'absolute', left: 54, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: PlatformColor('separator') },
  handle: { width: 44, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', minHeight: 36, paddingHorizontal: 14, borderRadius: 18,
    backgroundColor: PlatformColor('tertiarySystemFill') },
  headerTitle: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: PlatformColor('label') },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  messageText: { fontSize: 15, textAlign: 'center', color: PlatformColor('secondaryLabel') },
  batch: { marginTop: 6, fontSize: 13, fontWeight: '600', color: PlatformColor('label') },
});
