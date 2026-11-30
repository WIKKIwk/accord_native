import { Button, Text } from '@expo/ui/swift-ui';
import { disabled } from '@expo/ui/swift-ui/modifiers';
import { Stack, usePreventRemove } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { BaseHost } from './BaseHost';
import { WorkerOrderButton } from './WorkerOrderControls';
import { WorkerPaddonDialog } from './WorkerPaddonDialog';
import { WorkerPaddonFeedback } from './WorkerPaddonFeedback';
import { useWorkerColors } from './useWorkerColors';
import { WorkerPaddonTransferPanes } from './WorkerPaddonTransferPanes';
import { useWorkerPaddonTransfer, type WorkerPaddonTransferProps } from './useWorkerPaddonTransfer';

// @v2 AparatchiPaddonTransferScreen
export function WorkerPaddonTransfer(props: WorkerPaddonTransferProps) {
  const h = useWorkerPaddonTransfer(props), { state, p } = h, colors = useWorkerColors();
  usePreventRemove(state.busy || h.confirmationOpen, () => {});
  if (!h.current()) return null;
  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <Stack.Screen options={{ title: h.title, headerRight: state.phase === 'ready' ? () => <BaseHost matchContents><Button systemImage="arrow.clockwise" label={p('worker.paddon.transfer.refresh')}
      onPress={() => { void h.controller.load(); }} modifiers={[disabled(h.blocked)]} /></BaseHost> : undefined }} />
    {state.phase === 'loading' ? <ActivityIndicator style={{ flex: 1 }} /> : state.phase === 'error' ? <View style={{ flex: 1, padding: 20, gap: 16 }}>
      <BaseHost matchContents><Text>{h.loadFailed}</Text></BaseHost><WorkerOrderButton label={h.t('Qayta urinish')} onPress={() => { void h.controller.load(); }} />
    </View> : <>
      <BaseHost matchContents={{ vertical: true }} style={{ width: '100%', padding: 12 }}><Text>{p('worker.paddon.transfer.hint')}</Text></BaseHost>
      {state.selected.length ? <View style={{ padding: 12 }}><WorkerOrderButton label={p('worker.paddon.transfer.move', { count: state.selected.length })} variant="filled" disabled={!h.canMove} onPress={() => { void h.move(); }} /></View> : null}
      <View style={{ flex: 1, padding: 12 }}><WorkerPaddonTransferPanes h={h} /></View>
    </>}
    {state.busy ? <ActivityIndicator style={{ position: 'absolute', top: 12, alignSelf: 'center' }} /> : null}
    <WorkerPaddonDialog data={h.presentation.data} visible={h.presentation.visible} close={h.presentation.close} dismissed={h.presentation.dismissed} />
    <WorkerPaddonFeedback message={h.presentation.notice} />
  </View>;
}
