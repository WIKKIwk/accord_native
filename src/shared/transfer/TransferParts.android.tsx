import { Row, Text as NativeText } from '@expo/ui/jetpack-compose';
import { weight } from '@expo/ui/jetpack-compose/modifiers';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BaseHost } from '../../components/BaseHost';
import { useBaseTheme } from '../../components/useBaseTheme';
import type { TransferPickerHeaderProps, TransferRowProps } from './transferTypes';

// V2 M3SegmentedListGeometry: 18 dp outer corners, 6 dp joins and middle rows, 2 dp gaps.
const large = 18, small = 6, gap = 2;

/** Android headers and bottom bars already sit outside the screen content. */
export function TransferPage({ children }: { children: ReactNode }) {
  return <View style={styles.page}>{children}</View>;
}

/** M3 segmented row: index badge, `code • title`, supporting text and the drag handle. */
export function TransferRow({ content, index, first, last, selected, disabled, lifted = false, onPress, handle, testID }: TransferRowProps) {
  const { colors } = useBaseTheme();
  const top = lifted || first ? large : small, bottom = lifted || last ? large : small;
  return <View style={{ paddingBottom: lifted || last ? 0 : gap }}>
    <Pressable testID={testID} disabled={!onPress} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected, disabled }}
      accessibilityLabel={[content.code, content.title, content.subtitle].filter(Boolean).join(', ')} android_ripple={{}}
      style={[styles.row, { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom,
        backgroundColor: disabled ? colors.surfaceContainerHighest : colors.surfaceContainerLowest }, lifted && styles.lifted]}>
      <View style={[styles.content, disabled && styles.disabled]}>
        <View style={[styles.badge, { backgroundColor: selected ? colors.primary : colors.primaryContainer }]}>
          <Text style={[styles.badgeText, { color: selected ? colors.onPrimary : colors.onPrimaryContainer }]}>{String(index + 1)}</Text>
        </View>
        <View style={styles.text}>
          <BaseHost matchContents={{ vertical: true }}><Row>
            {!!content.code && <NativeText color={colors.onSurfaceVariant} style={{ typography: 'labelMedium', fontWeight: '800' }}>{`${content.code} • `}</NativeText>}
            <NativeText maxLines={1} overflow="ellipsis" modifiers={[weight(1)]} style={{ typography: 'titleMedium', fontWeight: '700' }}>{content.title}</NativeText>
          </Row></BaseHost>
          {!!content.subtitle && <BaseHost matchContents={{ vertical: true }}>
            <NativeText maxLines={1} overflow="ellipsis" color={colors.onSurfaceVariant} style={{ typography: 'bodySmall' }}>{content.subtitle}</NativeText>
          </BaseHost>}
        </View>
      </View>
      {handle}
    </Pressable>
  </View>;
}

export function TransferDragHandle({ disabled }: { disabled: boolean }) {
  const { colors } = useBaseTheme();
  return <View style={[styles.handle, disabled && styles.disabled]} importantForAccessibility="no-hide-descendants">
    <SymbolView name={{ android: 'drag_handle' }} size={24} tintColor={colors.onSurfaceVariant} />
  </View>;
}

/** V2 TransferPickerHeader: primary-container pill with icon, title and expand arrow. */
export function TransferPickerHeader({ title, icon, onPress, disabled = false, testID }: TransferPickerHeaderProps) {
  const { colors } = useBaseTheme(), enabled = !!onPress && !disabled;
  return <View style={styles.headerClip}>
    <Pressable testID={testID} disabled={!enabled} onPress={onPress} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !enabled }}
      android_ripple={{}} style={[styles.header, { backgroundColor: colors.primaryContainer, opacity: enabled ? 1 : 0.38 }]}>
      <SymbolView name={{ android: icon.android }} size={16} tintColor={colors.onPrimaryContainer} />
      <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.headerTitle, { color: colors.onPrimaryContainer }]}>{title}</Text>
      <SymbolView name={{ android: 'expand_more' }} size={18} tintColor={colors.onPrimaryContainer} />
    </Pressable>
  </View>;
}

export function TransferMessage({ text }: { text: string }) {
  const { colors } = useBaseTheme();
  return <View style={styles.message}><Text style={[styles.messageText, { color: colors.onSurfaceVariant }]}>{text}</Text></View>;
}

export function TransferBatchLabel({ text }: { text: string }) {
  const { colors } = useBaseTheme();
  return <Text style={[styles.batch, { color: colors.onSurface }]}>{text}</Text>;
}

/** Android has no backdrop blur here; the pane's 42% opacity carries the blocked state. */
export function TransferVeil() {
  return null;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 8, overflow: 'hidden' },
  lifted: { elevation: 6 },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  disabled: { opacity: 0.48 },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '800' },
  text: { flex: 1, gap: 4 },
  handle: { width: 40, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  headerClip: { borderRadius: 999, overflow: 'hidden', maxWidth: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  headerTitle: { flexShrink: 1, fontSize: 14, fontWeight: '800' },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  messageText: { fontSize: 14, textAlign: 'center' },
  batch: { marginTop: 6, fontSize: 12, fontWeight: '700' },
});
