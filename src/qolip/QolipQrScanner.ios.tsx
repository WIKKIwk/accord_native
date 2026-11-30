import { Button, Host, HStack, Image, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import { accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, disabled, font, foregroundStyle, labelStyle, multilineTextAlignment } from '@expo/ui/swift-ui/modifiers';
import { GlassView } from 'expo-glass-effect';
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text as Label, View } from 'react-native';
import { PreparationNotice } from '../preparation/PreparationNotice';
import { StandardX } from '../shared/buttons';
import { QolipQrScannerPreview } from './QolipQrScannerPreview';
import { useQolipQrScanner, type QolipQrScannerProps } from './useQolipQrScanner';

type Props = Omit<QolipQrScannerProps, 'mode'>;
/** @v2 QolipCellQrScanScreen */
export function QolipCellQrScanScreen(props: Props) { return <QolipQrScannerScreen {...props} mode="cell" />; }
/** @v2 QolipRawQrScanScreen */
export function QolipRawQrScanScreen(props: Props) { return <QolipQrScannerScreen {...props} mode="raw" />; }
/** @v2 QolipUniversalQrScanScreen */
export function QolipUniversalQrScanScreen(props: Props) { return <QolipQrScannerScreen {...props} mode="universal" />; }

const glass = parseInt(String(Platform.Version), 10) >= 26;

/** Liquid Glass on iOS 26, a dark translucent capsule before it; always light-on-dark over the camera. */
function Capsule({ children, style }: { children: ReactNode; style: object }) {
  return glass ? <GlassView glassEffectStyle="regular" colorScheme="dark" style={[styles.capsule, style]}>{children}</GlassView>
    : <View style={[styles.capsule, styles.fallback, style]}>{children}</View>;
}

/** Full-screen camera page: the camera fills the screen and every control floats over it. */
/** @v2 _QolipQrScanScreen */
export function QolipQrScannerScreen(props: QolipQrScannerProps) {
  const scan = useQolipQrScanner(props), { text } = scan;
  if (!scan.valid) return null;
  const white = [foregroundStyle('#ffffff')];
  const flashLabel = text(scan.camera.torch ? 'scanner.flash_off' : 'scanner.flash_on');
  const torchReady = scan.camera.ready && !scan.camera.failure && scan.camera.requested;
  const round = [buttonStyle(glass ? 'glass' : 'bordered'), buttonBorderShape('circle'), controlSize('large')];
  return <View style={styles.page}>
    <Stack.Screen options={{ title: scan.title, headerShown: false }} />
    <QolipQrScannerPreview scan={scan} viewfinder torch={null}
      header={<View style={styles.header}>
        <Host matchContents colorScheme="dark"><StandardX inNativeHost label={text('action.back')} onPress={() => { scan.close(); }} /></Host>
        <Capsule style={styles.title}><Label accessibilityRole="header" numberOfLines={1} style={styles.titleText}>{scan.title}</Label></Capsule>
        <Host matchContents colorScheme="dark"><Button label={flashLabel} systemImage={scan.camera.torch ? 'bolt.fill' : 'bolt.slash'}
          onPress={scan.camera.toggleTorch} modifiers={[...round, labelStyle('iconOnly'), accessibilityLabel(flashLabel), disabled(!torchReady)]} /></Host>
      </View>}
      error={<Host matchContents colorScheme="dark"><VStack spacing={14}><Image systemName="video.slash" size={42} color="#ffffff" />
        <Text modifiers={[...white, font({ textStyle: 'headline' })]}>{text('scanner.failed')}</Text>
        <Text modifiers={[...white, multilineTextAlignment('center')]}>{text('scanner.camera_retry')}</Text>
        <Button label={text('action.retry')} systemImage="arrow.clockwise" modifiers={[buttonStyle(glass ? 'glassProminent' : 'borderedProminent')]} onPress={scan.retry} />
      </VStack></Host>}
      status={<Capsule style={styles.status}><Host matchContents colorScheme="dark"><HStack spacing={10}>{scan.state.processing ? <ProgressView />
        : <Image systemName="qrcode.viewfinder" size={18} color="#ffffff" />}<Text modifiers={[...white, font({ textStyle: 'subheadline', weight: 'medium' })]}>{scan.status}</Text></HStack></Host></Capsule>} />
    <PreparationNotice message={scan.notice} />
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  capsule: { borderRadius: 999, overflow: 'hidden' },
  fallback: { backgroundColor: 'rgba(28,28,30,0.72)' },
  title: { flex: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  titleText: { color: '#ffffff', fontSize: 17, fontWeight: '600', textAlign: 'center' },
  status: { paddingHorizontal: 18, paddingVertical: 12 },
});
