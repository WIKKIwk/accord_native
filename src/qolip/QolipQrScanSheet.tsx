import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useWorkerColors } from '../components/useWorkerColors';
import { PreparationNotice } from '../preparation/PreparationNotice';
import { StandardX } from '../shared/buttons';
import { QuickScanner } from '../shared/camera/QuickScanner';
import { useQolipQrScanner, type QolipQrScannerProps } from './useQolipQrScanner';

/** Qolip scanner in a compact sheet over the current page, built on the shared quick scanner. */
export function QolipQrScanSheet(props: QolipQrScannerProps) {
  const scan = useQolipQrScanner(props), { text, camera } = scan, colors = useWorkerColors();
  if (!scan.valid) return null;
  const flashLabel = text(camera.torch ? 'scanner.flash_off' : 'scanner.flash_on');
  const torchReady = camera.ready && !camera.failure && camera.requested;
  return <View style={styles.content}>
    <View style={styles.header}>
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>{scan.title}</Text>
      <StandardX label={text('action.back')} onPress={() => { scan.close(); }} />
    </View>
    <QuickScanner testID="qolip-quick-scanner" status={scan.status} busy={scan.state.processing} failedText={text('scanner.failed')}
      camera={{ active: scan.active && camera.requested && !scan.state.finished, permission: camera.permission, checking: camera.checking,
        isCurrent: camera.canUseCamera, sessionKey: `qolip:${camera.generation}`, cameraRef: camera.cameraRef, torch: camera.torch,
        ready: camera.ready, failed: camera.failure, onReady: () => camera.onReady(camera.generation), onMountError: () => camera.onMountError(camera.generation) }}
      onDetect={(raw, display) => scan.detect(raw, display, scan.state.generation)}
      accessory={torchReady ? <Pressable accessibilityRole="button" accessibilityLabel={flashLabel} onPress={camera.toggleTorch}
        style={({ pressed }) => [styles.round, { backgroundColor: colors.field, opacity: pressed ? 0.6 : 1 }]}>
        <SymbolView name={camera.torch ? { ios: 'bolt.fill', android: 'flash_on' } : { ios: 'bolt.slash', android: 'flash_off' }} size={20} tintColor={colors.icon} />
      </Pressable> : null}>
      {camera.failure && <Pressable accessibilityRole="button" onPress={scan.retry} style={({ pressed }) => [styles.retry, { backgroundColor: colors.field, opacity: pressed ? 0.6 : 1 }]}>
        <SymbolView name={{ ios: 'arrow.clockwise', android: 'refresh' }} size={18} tintColor={colors.icon} />
        <Text style={[styles.retryText, { color: colors.text }]}>{text('action.retry')}</Text>
      </Pressable>}
    </QuickScanner>
    <PreparationNotice message={scan.notice} />
  </View>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  title: { flex: 1, fontSize: 20, fontWeight: '700' },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 22, paddingHorizontal: 18, minHeight: 44 },
  retryText: { fontSize: 15, fontWeight: '600' },
});
