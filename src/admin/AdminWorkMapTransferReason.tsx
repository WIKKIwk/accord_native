import { TextInput, useNativeState } from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BaseHost } from '../components/BaseHost';
import { useBaseTheme } from '../components/useBaseTheme';
import { WorkerSheetButton } from '../components/WorkerSheetButton';

export type AdminWorkMapTransferReasonText = { title: string; message: string; reason: string; hint: string; required: string; move: string; cancel: string };

/** @v2 _ApparatusTransferReasonDialog: a required breakdown reason for paused orders, up to 500 characters. */
export function AdminWorkMapTransferReason({ text, onSubmit, onCancel }: { text: AdminWorkMapTransferReasonText; onSubmit(reason: string): void; onCancel(): void }) {
  const { colors } = useBaseTheme(), input = useNativeState(''), [value, setValue] = useState(''), [invalid, setInvalid] = useState(false);
  const submit = () => { const reason = value.trim(); if (!reason) { setInvalid(true); return; } onSubmit(reason); };
  return <View style={styles.content} testID="apparatus-transfer-reason-sheet">
    <Text accessibilityRole="header" style={[styles.title, { color: colors.onSurface }]}>{text.title}</Text>
    <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>{text.message}</Text>
    <Text style={[styles.label, { color: invalid ? colors.error : colors.onSurfaceVariant }]}>{text.reason}</Text>
    <BaseHost matchContents={{ vertical: true }} style={styles.field}>
      <TextInput testID="apparatus-transfer-reason" value={input} onChangeText={next => { setValue(next); if (invalid && next.trim()) setInvalid(false); }}
        placeholder={text.hint} accessibilityLabel={text.reason} autoFocus multiline numberOfLines={3} maxLength={500}
        style={{ width: '100%', borderWidth: 1, borderColor: invalid ? colors.error : colors.onSurfaceVariant, borderRadius: 4, padding: 12 }} />
    </BaseHost>
    {invalid && <Text accessibilityLiveRegion="polite" style={[styles.label, { color: colors.error }]}>{text.required}</Text>}
    <WorkerSheetButton label={text.move} variant="filled" onPress={submit} />
    <WorkerSheetButton label={text.cancel} variant="outlined" onPress={onCancel} />
  </View>;
}
const styles = StyleSheet.create({ content: { gap: 10 }, title: { fontSize: 20, fontWeight: '700' }, message: { fontSize: 15 },
  label: { fontSize: 13 }, field: { width: '100%' } });
