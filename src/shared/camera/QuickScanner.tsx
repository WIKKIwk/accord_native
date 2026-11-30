import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { CameraSurface, type CameraSurfaceProps } from './CameraSurface';

export const QUICK_SCANNER_SIZE = 218;

export type QuickScannerCamera = Pick<CameraSurfaceProps, 'active' | 'permission' | 'checking' | 'isCurrent' | 'sessionKey' | 'cameraRef' | 'onMountError' | 'onReady'> & {
  ready: boolean; failed: boolean; torch?: boolean;
};

export type QuickScannerProps = {
  camera: QuickScannerCamera;
  onDetect(raw: string, display: string): void;
  /** Shown inside the camera, at its bottom. */
  status: string;
  busy?: boolean;
  /** Shown instead of the camera when it cannot start. */
  failedText: string;
  /** Small controls at the card's bottom-right corner, such as the torch or manual entry toggle. */
  accessory?: ReactNode;
  /** Content under the card, such as a manual entry row. */
  children?: ReactNode;
  testID?: string;
};

/** Worker order-sheet quick scanner: a small square camera with a 3×3 guide, corner marks and live status. */
export function QuickScanner({ camera, onDetect, status, busy = false, failedText, accessory, children, testID }: QuickScannerProps) {
  return <View testID={testID} style={styles.panel}>
    <View style={styles.slot}>
      <View style={styles.card}>
        <CameraSurface active={camera.active} permission={camera.permission} checking={camera.checking} isCurrent={camera.isCurrent}
          sessionKey={camera.sessionKey} cameraRef={camera.cameraRef} onMountError={camera.onMountError} onReady={camera.onReady}
          facing="back" torch={camera.torch ?? false} barcodeTypes={['qr', 'datamatrix']} clipped style={StyleSheet.absoluteFill}
          onDetection={event => onDetect(event.raw || event.data, event.data)} />
        {camera.failed ? <View style={styles.center}><Text style={styles.failed}>{failedText}</Text></View>
          : !camera.ready ? <View pointerEvents="none" style={styles.center}>
            <SymbolView name={{ ios: 'qrcode.viewfinder', android: 'qr_code_scanner' }} size={44} tintColor="#ffffff8c" />
          </View> : <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox="0 0 218 218">
              {[1 / 3, 2 / 3].map(point => <Line key={`v${point}`} x1={218 * point} x2={218 * point} y1={0} y2={218} stroke="#ffffff70" strokeWidth={1.2} />)}
              {[1 / 3, 2 / 3].map(point => <Line key={`h${point}`} y1={218 * point} y2={218 * point} x1={0} x2={218} stroke="#ffffff70" strokeWidth={1.2} />)}
              <Path d="M2.5 52V26.5A24 24 0 0 1 26.5 2.5H52 M166 2.5H191.5A24 24 0 0 1 215.5 26.5V52 M215.5 166V191.5A24 24 0 0 1 191.5 215.5H166 M52 215.5H26.5A24 24 0 0 1 2.5 191.5V166"
                stroke="#ffffff" strokeWidth={5} strokeLinecap="round" fill="none" />
            </Svg>
          </View>}
        {!camera.failed && <View pointerEvents="none" style={styles.status}>
          {busy && <ActivityIndicator size="small" color="#ffffff" />}
          <Text numberOfLines={2} style={styles.statusText}>{status}</Text>
        </View>}
      </View>
      {accessory != null && <View style={styles.accessory}>{accessory}</View>}
    </View>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  panel: { width: '100%', alignItems: 'center', gap: 10 },
  slot: { width: '100%', alignItems: 'center' },
  card: { width: '100%', maxWidth: QUICK_SCANNER_SIZE, aspectRatio: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: '#000000' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 20 },
  failed: { color: '#ffffff', textAlign: 'center' },
  status: { position: 'absolute', left: 8, right: 8, bottom: 10, borderRadius: 14, backgroundColor: '#00000099', paddingHorizontal: 10, paddingVertical: 7,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  statusText: { color: '#ffffff', fontSize: 12, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  accessory: { position: 'absolute', right: 0, bottom: 0, flexDirection: 'row', gap: 8 },
});
