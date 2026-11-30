import { useEffect, useLayoutEffect, useRef } from 'react';
import { Host, Text, useMaterialColors } from '@expo/ui/jetpack-compose';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { RoleHeader } from '../shared/navigation/RoleHeader.android';
import { WorkerOrderButton } from './WorkerOrderControls';
import { WorkerPaddonDialog } from './WorkerPaddonDialog';
import { WorkerPaddonTransferPanes } from './WorkerPaddonTransferPanes';
import { useWorkerPaddonTransfer, type WorkerPaddonTransferProps } from './useWorkerPaddonTransfer';

// @v2 AparatchiPaddonTransferScreen
export function WorkerPaddonTransfer(props: WorkerPaddonTransferProps) {
  const { onBack } = props;
  const h = useWorkerPaddonTransfer(props), { state, p } = h, colors = useMaterialColors();
  const requestBack = useRef(() => {});
  useLayoutEffect(() => { requestBack.current = () => { if (!h.blocked && !h.presentation.isOpen()) onBack(); }; }, [h.blocked, h.presentation, onBack]);
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { requestBack.current(); return true; }); return () => sub.remove(); }, []);
  if (!h.current()) return null;
  return <View style={{ flex: 1, backgroundColor: colors.background }}>
    <RoleHeader title={h.title} navigation={{ icon: 'back', label: h.t('Orqaga'), onPress: () => { if (!h.blocked && !h.presentation.isOpen()) onBack(); } }} />
    {state.phase === 'loading' ? <ActivityIndicator style={{ flex: 1 }} /> : state.phase === 'error' ? <View style={{ flex: 1, padding: 20, gap: 16 }}>
      <Host matchContents><Text>{h.loadFailed}</Text></Host><WorkerOrderButton label={h.t('Qayta urinish')} onPress={() => { void h.controller.load(); }} />
    </View> : <>
      <View style={{ paddingHorizontal: 12, gap: 8 }}><Host matchContents><Text>{p('worker.paddon.transfer.hint')}</Text></Host><WorkerOrderButton label={p('worker.paddon.transfer.refresh')} disabled={h.blocked} variant="text" onPress={() => { void h.controller.load(); }} /></View>
      {state.selected.length ? <View style={{ padding: 12 }}><WorkerOrderButton label={p('worker.paddon.transfer.move', { count: state.selected.length })} variant="filled" disabled={!h.canMove} onPress={() => { void h.move(); }} /></View> : null}
      <View style={{ flex: 1, padding: 12 }}><WorkerPaddonTransferPanes h={h} /></View>
    </>}
    {state.busy ? <ActivityIndicator style={{ position: 'absolute', top: 12, alignSelf: 'center' }} /> : null}
    <WorkerPaddonDialog data={h.presentation.data} visible={h.presentation.visible} close={h.presentation.close} dismissed={h.presentation.dismissed} />
  </View>;
}
