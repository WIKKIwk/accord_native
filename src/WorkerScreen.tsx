import { workerPaddonListRoute } from './workerPaddonNavigation';
import { ListItem, Spacer } from '@expo/ui';
import { useFonts } from 'expo-font';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { router, type Href } from 'expo-router';
import { Modal, Platform, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeSessionToken, captureSessionWitness, isSessionWitnessCurrent, updateSessionAssignments, type Session, type SessionWitness } from './auth';
import { prepareWorkerFabQr, workerFabErrorText } from './workerFabQr';
import { workerFabQrReads } from './workerFabQrReads';
import { sessionReadScope } from './sessionReadScope';
import { canWorkOnApparatus, loadWorkerQueue, queueFromSnapshot, workerOrderIsFrozen, type CompletedOrder, type QueueOrder, type WorkerQueue } from './workerApi';
import { useNativeSheet } from './nativeSheet';
import { OrderScreen } from './OrderScreen';
import { workerOrderBusyTitle } from './workerOrderBlocking';
import { subscribeWorkerLive } from './workerLive';
import { readWorkerActionControl, runWorkerMenuAction, workerLongPressMenu } from './workerLongPress';
import { WorkerHeader } from './components/WorkerHeader';
import { Drawer } from './components/Drawer';
import { getWorkerTabs } from './components/workerTabModel';
import { WorkerBottomBar } from './components/WorkerBottomBar';
import { WorkerFab } from './components/WorkerFab';
import { WorkerQrScanner } from './components/WorkerQrScanner';
import { WorkerWorkInstructions } from './components/WorkerWorkInstructions';
import { ProfileScreen } from './shared/profile/ProfileScreen';
import { DailyWorkScreen } from './components/DailyWorkScreen';
import { WorkerOrderListItem } from './components/WorkerOrderListItem';
import { useWorkerColors } from './components/useWorkerColors';
import { workerQueueLimitFilter } from './components/workerQueueFilterProps';
import { WorkerOrderSheet } from './components/WorkerOrderSheet';
import { WorkerSheetCloseContext } from './components/workerSheetContext';
import { WorkerOrderDetails, WorkerOrderFreezeDetails } from './components/WorkerOrderDetails';
import { WorkerWipHistory, WorkerWipHistorySheet, type WorkerWipHistorySheetHandle } from './components/WorkerWipHistory';
import { WorkerLongPressActions, type WorkerActionChoice } from './components/WorkerLongPressActions';
import { WorkerAlert } from './components/WorkerAlert';
import type { WorkerAlertData } from './components/workerDialogTypes';
import { DEFAULT_QUEUE_LIMIT, loadQueueLimit, saveQueueLimit, type QueueLimit } from './workerQueueLimit';
import { workerQueueSearch } from './workerQueueWindow';
import { useWorkerOrderText } from './components/useWorkerOrderText';
import { workerPaddonApparatus } from './workerActivePaddon';
import { useWorkerActivePaddon } from './components/useWorkerActivePaddon';
import { WorkerActivePaddonButton, WorkerActivePaddonPicker } from './components/WorkerActivePaddon';
import { WorkerPaddonFeedback } from './components/WorkerPaddonFeedback';
import { WorkerPaddons } from './components/WorkerPaddons';
import { FilteredList, type FilteredListProps } from './shared/lists/FilteredList';
import { OrdersHeader } from './shared/orders/OrdersHeader';
import { WorkerPeremotkaButton, WorkerPeremotkaSheet } from './components/WorkerPeremotka';
import { useWorkerPeremotka } from './components/useWorkerPeremotka';
import { WorkerCutToolbar } from './components/WorkerCutToolbar';
import { openWorkerCutPanel } from './workerPeremotka';
import { useRoleDrawerState } from './shared/navigation/roleDrawerContext';

type Props = { session: Session; onLogout: () => void; nativeNavigation?: boolean; onNavigate?: (id: 'profile' | 'chat' | 'daily') => void; onOpenDrawer?: () => void };
type ActiveOrder = { apparatusId: string; orderId: string; preview?: QueueOrder; readOnly?: boolean; initialAction?: 'complete' | 'astatka' | 'resume' | 'detach_roll'; initialScanQr?: string; initialSwitchQr?: string };
type QueueLocation = { machine: string; window: string };
type InlineOrderPresentation = { id: number; target: ActiveOrder };
type InlineOrderState = {
  id: number;
  phase: 'idle' | 'open' | 'closing';
  next: { target: ActiveOrder; location: QueueLocation; witness: SessionWitness | null } | null;
};
type ActionScope = { window: string; scope: string };
type ActionOrder = { apparatusId: string; order: QueueOrder; completed: boolean };
const statusLabel: Record<string, string> = {
  pending: 'Kutilmoqda', waiting: 'Kutilmoqda', in_progress: 'Ish jarayonida',
  paused: 'To‘xtatilgan', completed: 'Yakunlangan', frozen: 'Muzlatilgan',
  print_preflight: 'Rang moslash', print_preflight_passed: 'Rang chiqarildi',
  waiting_next_stage: 'Keyingi bosqich kutilmoqda', issue: 'Muammoli',
};

function InlineOrderContent({ children, onCloseRequest }: { children: (close: () => void) => ReactNode; onCloseRequest: () => void }) {
  const dismiss = useContext(WorkerSheetCloseContext);
  const close = () => {
    onCloseRequest();
    dismiss?.();
  };
  return <WorkerSheetCloseContext.Provider value={close}>{children(close)}</WorkerSheetCloseContext.Provider>;
}

export function WorkerScreen({ session, onLogout, nativeNavigation = false, onNavigate, onOpenDrawer }: Props) {
  const colors = useWorkerColors();
  const { p } = useWorkerOrderText();
  const [orderFontLoaded] = useFonts({
    'GoogleSans-Regular': require('../assets/fonts/GoogleSans-Regular.ttf'),
    'GoogleSans-Medium': require('../assets/fonts/GoogleSans-Medium.ttf'),
  });
  const orderFontFamily = Platform.OS !== 'ios' && orderFontLoaded ? 'GoogleSans-Regular' : undefined;
  const orderHeadlineFontFamily = Platform.OS !== 'ios' && orderFontLoaded ? 'GoogleSans-Medium' : undefined;
  const [queue, setQueue] = useState<WorkerQueue | null>(null);
  const [orderNotice, setOrderNotice] = useState('');
  useEffect(() => {
    if (!orderNotice) return;
    const timer = setTimeout(() => setOrderNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [orderNotice]);
  const [machineId, setMachineId] = useState('');
  const [activeOrder, setActiveOrder] = useState<InlineOrderPresentation | null>(null);
  // Native close events and list taps can arrive before React commits either update.
  const inlineOrder = useRef<InlineOrderState>({ id: 0, phase: 'idle', next: null });
  const [nativeOverlayOpen, setNativeOverlayOpen] = useState(false);
  const historySheet = useRef<WorkerWipHistorySheetHandle>(null);
  const [actionOrder, setActionOrder] = useState<ActionOrder | null>(null);
  const orderRoute = useNativeSheet();
  const historyRoute = useNativeSheet();
  const actionsRoute = useNativeSheet();
  const nativeOrder = useRef<ActiveOrder | null>(null);
  const nativeActions = useRef<ActionOrder | null>(null);
  const [section, setSection] = useState<'home' | 'profile' | 'daily' | 'instructions' | 'paddons'>('home');
  const [paddonApparatus, setPaddonApparatus] = useState('');
  const drawer = useRoleDrawerState();
  const [scannerOpen, setScannerOpen] = useState(false);
  const pendingScannedOrder = useRef<{ target: ActiveOrder; scope: string; witness: SessionWitness | null; window: string } | null>(null);
  const pendingQrSwitch = useRef<{ target: ActiveOrder; qr: string; scope: string; window: string; witness: SessionWitness | null; committed: boolean } | null>(null);
  const qrLocation = useRef<QueueLocation>({ machine: '', window: '' });
  const [navBarHeight, setNavBarHeight] = useState(80);
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [queueLimit, setQueueLimit] = useState<QueueLimit>(DEFAULT_QUEUE_LIMIT);
  const [limitReady, setLimitReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [alert, setAlert] = useState<WorkerAlertData | null>(null);
  const requestGeneration = useRef(0);
  const screenMounted = useRef(true);
  const queueRef = useRef<WorkerQueue | null>(null);
  const pendingAction = useRef<WorkerActionChoice | null>(null);
  const actionWrites = useRef(new Set<string>());
  const actionScope = useRef<ActionScope | null>(null);
  const preflightCheck = useRef(0);
  const preflightReopenBusy = useRef(false);
  const queueScopeRef = useRef<string | null>(null);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  const searchScope = workerQueueSearch(search);
  const windowScope = JSON.stringify([searchScope, queueLimit]);
  const currentWindow = useRef(windowScope);
  useEffect(() => { currentWindow.current = windowScope; }, [windowScope]);
  useEffect(() => { preflightCheck.current++; }, [session, windowScope, machineId, activeOrder, actionOrder, section, scannerOpen, alert]);
  useEffect(() => {
    let mounted = true;
    void loadQueueLimit(session).then(limit => { if (mounted) { setQueueLimit(limit); setLimitReady(true); } });
    return () => { mounted = false; };
  }, [session]);
  const reload = useCallback(async (showLoading = false) => {
    if (!limitReady) return;
    const generation = ++requestGeneration.current;
    if (showLoading) setLoading(true);
    try {
      const result = await loadWorkerQueue(session, searchScope, queueLimit);
      if (generation !== requestGeneration.current) return;
      const current = queueRef.current;
      const old = current?.snapshot;
      const next = result.snapshot;
      if (old && queueScopeRef.current === windowScope && old.epoch === next.epoch && old.scope === next.scope && typeof old.rev === 'number' && typeof next.rev === 'number' && old.rev > next.rev) return;
      if (!updateSessionAssignments(session, result.assignedIds, result.assignedLabels)) return;
      queueRef.current = result;
      queueScopeRef.current = windowScope;
      setQueue(result);
      setLoadedScope(windowScope);
      setMachineId(current => current === 'completed' || result.machines.some(machine => machine.id === current) ? current : (result.machines[0]?.id ?? ''));
      setError('');
    } catch (e) {
      if (generation !== requestGeneration.current) return;
      setError(e instanceof Error ? e.message : 'Navbatni yuklab bo‘lmadi.');
    } finally { if (generation === requestGeneration.current) setLoading(false); }
  }, [session, searchScope, queueLimit, windowScope, limitReady]);
  const latestReload = useRef(reload);
  useEffect(() => { latestReload.current = reload; }, [reload]);
  useEffect(() => { screenMounted.current = true; return () => { screenMounted.current = false; }; }, []);
  useLayoutEffect(() => { qrLocation.current = { machine: machineId, window: windowScope }; }, [machineId, windowScope]);
  const renderOrderRoute = useCallback((target: ActiveOrder, onClose = orderRoute.close) => {
    if (target.readOnly && target.preview) return <WorkerOrderDetails session={session}
      apparatusId={target.apparatusId}
      order={target.preview} queueCursor={queueRef.current?.snapshot ?? null} onClose={onClose} />;
    return <OrderScreen key={`${target.apparatusId}:${target.orderId}`} session={session} apparatusId={target.apparatusId} orderId={target.orderId} preview={target.preview}
      initialScanQr={target.initialScanQr} initialSwitchQr={target.initialSwitchQr}
      onSwitchCommitted={() => { const pending = pendingQrSwitch.current; if (pending?.target === target && isSessionWitnessCurrent(pending.witness)) pending.committed = true; }}
      queueCursor={queueRef.current?.snapshot ?? null} busyOrderTitle={workerOrderBusyTitle(queueRef.current, target.apparatusId, target.orderId)}
      apparatusCatalog={queueRef.current?.catalog} apparatus={queueRef.current?.machines.find(machine => machine.id === target.apparatusId)} initialAction={target.initialAction}
      onNotice={setOrderNotice} onClose={onClose} onChanged={() => { void latestReload.current(); }} />;
  }, [session, orderRoute]);
  useEffect(() => {
    if (nativeOrder.current) orderRoute.update(renderOrderRoute(nativeOrder.current));
  }, [queue, orderRoute, renderOrderRoute]);
  function trackQrSwitch(target: ActiveOrder) {
    const qr = target.initialSwitchQr;
    pendingQrSwitch.current = qr ? { target, qr, scope: sessionReadScope(session), window: windowScope, witness: captureSessionWitness(session), committed: false } : null;
  }
  function openOrder(target: ActiveOrder) {
    if (Platform.OS !== 'android') {
      const sheet = inlineOrder.current;
      if (sheet.phase === 'closing') {
        sheet.next = { target, location: qrLocation.current, witness: captureSessionWitness(session) };
        return;
      }
      if (sheet.phase === 'open') return;
      trackQrSwitch(target);
      sheet.phase = 'open';
      setActiveOrder({ id: ++sheet.id, target });
      return;
    }
    if (workerOrderIsFrozen(queueRef.current?.snapshot, target.orderId)) {
      ToastAndroid.show('Buyurtma muzlatilgan. Adminga xabar bering.', ToastAndroid.LONG);
      return;
    }
    if (orderRoute.isOpen()) return;
    trackQrSwitch(target);
    preflightCheck.current++;
    nativeOrder.current = target;
    setNativeOverlayOpen(true);
    orderRoute.open(renderOrderRoute(target), { onDismiss: () => {
      nativeOrder.current = null;
      setNativeOverlayOpen(false);
      preflightCheck.current++;
      finishQrOrderDismissal();
    } });
  }
  function startInlineOrderDismissal(id: number) {
    const sheet = inlineOrder.current;
    if (sheet.id === id && sheet.phase === 'open') sheet.phase = 'closing';
  }
  function dismissInlineOrder(id: number) {
    const sheet = inlineOrder.current;
    if (!screenMounted.current || sheet.id !== id || sheet.phase === 'idle') return;
    const next = sheet.next;
    sheet.phase = 'idle';
    sheet.next = null;
    if (next && next.location === qrLocation.current && isSessionWitnessCurrent(next.witness)) {
      openOrder(next.target);
      return;
    }
    setActiveOrder(null);
    finishQrOrderDismissal(() => sheet.id === id);
  }
  function openHistory(order: CompletedOrder) {
    preflightCheck.current++;
    if (Platform.OS !== 'android') { setNativeOverlayOpen(true); historySheet.current?.open(order); return; }
    if (workerOrderIsFrozen(queueRef.current?.snapshot, order.id)) return;
    setNativeOverlayOpen(true);
    const apparatusNames = Object.fromEntries(queueRef.current?.machines.map(machine => [machine.id, machine.name]) ?? []);
    if (order.issueNote) {
      historyRoute.open(<WorkerOrderFreezeDetails order={order} apparatusName={apparatusNames[order.apparatusId] ?? ''} onClose={historyRoute.close} />,
        { dismissible: true, compact: true, onDismiss: () => { setNativeOverlayOpen(false); preflightCheck.current++; } });
      return;
    }
    historyRoute.open(<WorkerWipHistory session={session} order={order} apparatusNames={apparatusNames} onClose={historyRoute.close} />,
      { dismissible: true, onDismiss: () => { setNativeOverlayOpen(false); preflightCheck.current++; } });
  }
  const scopedCursor = useCallback((expected: ActionScope | null) => {
    const snapshot = queueRef.current?.snapshot;
    return expected && currentWindow.current === expected.window && queueScopeRef.current === expected.window && snapshot?.scope === expected.scope ? snapshot : null;
  }, []);
  const getActionCursor = useCallback(() => scopedCursor(actionScope.current), [scopedCursor]);
  const chooseOrderAction = useCallback((action: WorkerActionChoice) => { pendingAction.current = action; }, []);
  useEffect(() => {
    if (!limitReady) return;
    const timer = setTimeout(() => { void reload(true); }, searchScope ? 350 : 0);
    return () => clearTimeout(timer);
  }, [reload, searchScope, limitReady]);
  useEffect(() => {
    if (loadedScope !== windowScope || !queueRef.current) return;
    return subscribeWorkerLive(session, searchScope, () => { void reload(); }, undefined,
      () => queueRef.current?.snapshot ?? null,
      snapshot => {
        const current = queueRef.current;
        if (!current) return;
        const updated = queueFromSnapshot(current.machines, snapshot, current.assignedIds, current.assignedLabels, current.catalog);
        requestGeneration.current++;
        queueRef.current = updated;
        setQueue(updated);
        setLoading(false);
      }, queueLimit);
  }, [session, searchScope, windowScope, queueLimit, reload, loadedScope]);

  const selectedMachine = queue?.machines.find(machine => machine.id === machineId);
  const completedMatches = (queue?.completed ?? []).filter(order => !searchScope || [order.code, order.title, order.customer].some(value => value.toLocaleLowerCase().includes(searchScope.toLocaleLowerCase())));
  const completed = queueLimit === 0 ? completedMatches : completedMatches.slice(0, queueLimit);
  const canWorkMachine = (id: string) => canWorkOnApparatus(queue?.machines.find(machine => machine.id === id), session.assigned_apparatus);
  const scannerMachineId = selectedMachine && canWorkMachine(selectedMachine.id) ? selectedMachine.id : '';
  const paddonMachine = workerPaddonApparatus(queue?.machines ?? [], machineId, session.assigned_apparatus);
  const cutVisible = section === 'home' && loadedScope === windowScope && !drawer.visible && !scannerOpen && !activeOrder && !actionOrder && !nativeOverlayOpen;
  const peremotka = useWorkerPeremotka(session, paddonMachine?.id ?? '', cutVisible);
  const activePaddon = useWorkerActivePaddon(session, paddonMachine?.id ?? '',
    cutVisible && peremotka.state.phase === 'closed',
    JSON.stringify([queue?.snapshot.epoch, queue?.snapshot.rev, queue?.snapshot.scope]));
  useEffect(() => { preflightCheck.current++; }, [activePaddon.state.busy]);
  function finishQrScan(apparatusId: string, orderId: string, qr: string, switching = false, cameraDismissed = false) {
    const target: ActiveOrder = { apparatusId, orderId, ...(switching ? { initialSwitchQr: qr } : { initialScanQr: qr }) };
    setMachineId(apparatusId);
    if (!cameraDismissed && nativeNavigation && Platform.OS === 'ios') pendingScannedOrder.current = { target, scope: sessionReadScope(session), witness: captureSessionWitness(session), window: windowScope };
    else openOrder(target);
    setScannerOpen(false);
  }
  function scannerDismissed() {
    const pending = pendingScannedOrder.current;
    pendingScannedOrder.current = null;
    if (pending && screenMounted.current && activeSessionToken(session) && pending.scope === sessionReadScope(session) && isSessionWitnessCurrent(pending.witness) &&
        pending.window === qrLocation.current.window && pending.target.apparatusId === qrLocation.current.machine) openOrder(pending.target);
  }
  function finishQrOrderDismissal(canReplay = () => true) {
    const pending = pendingQrSwitch.current;
    pendingQrSwitch.current = null;
    if (!pending?.committed) return;
    const { apparatusId } = pending.target;
    const current = () => canReplay() && screenMounted.current && isSessionWitnessCurrent(pending.witness) &&
      pending.scope === sessionReadScope(session) && qrLocation.current.machine === apparatusId && qrLocation.current.window === pending.window;
    if (!current()) return;
    const apparatus = queueRef.current?.machines.find(machine => machine.id === apparatusId);
    if (!apparatus) return;
    const reads = workerFabQrReads(session, apparatus.id, () => queueRef.current?.snapshot ?? null, current);
    void prepareWorkerFabQr(session, apparatus, pending.qr, reads, p, id => (queueRef.current?.catalog ?? queueRef.current?.machines)?.find(machine => machine.id === id)?.name ?? id)
      .then(target => { if (reads.current()) finishQrScan(apparatus.id, target.orderId, pending.qr, target.switching, true); })
      .catch(error => { if (reads.current()) setAlert({ title: p('worker.qr.guidance.title'), message: workerFabErrorText(error, p), confirmLabel: p('worker.action.close') }); });
  }
  const scanner = scannerOpen ? <WorkerQrScanner key={scannerMachineId} session={session} apparatusId={scannerMachineId} apparatus={selectedMachine} getSnapshot={() => queueRef.current?.snapshot ?? null} apparatusLabel={id => (queueRef.current?.catalog ?? queueRef.current?.machines)?.find(machine => machine.id === id)?.name ?? id} onClose={() => setScannerOpen(false)} onOrder={finishQrScan} /> : null;
  if (scannerOpen && !nativeNavigation) return scanner;
  function selectDestination(id: string) {
    if (id === 'home' || id === 'queue') { setSection('home'); return; }
    if (id === 'profile') { if (nativeNavigation) onNavigate?.('profile'); else setSection('profile'); return; }
    if (id === 'daily') { if (nativeNavigation) onNavigate?.('daily'); else setSection('daily'); return; }
    if (id === 'chat') {
      if (nativeNavigation) onNavigate?.('chat');
      else router.push((Platform.OS === 'ios' ? '/ios-chat' : '/android-chat') as Href);
      return;
    }
    if (id === 'logout') { onLogout(); return; }
    if (id === 'instructions') {
      if (nativeNavigation) router.push('/ios-worker/instructions' as Href); else setSection('instructions');
      return;
    }
    if (id === 'paddons' || id.startsWith('paddons:')) {
      const apparatus = id.startsWith('paddons:') ? id.slice(8) : '';
      if (nativeNavigation) router.push(workerPaddonListRoute(apparatus));
      else { setPaddonApparatus(apparatus); setSection('paddons'); }
      return;
    }
    const labels: Record<string, string> = { chat: 'Chat', paddons: 'Paddonlar', instructions: 'App yo‘riqnomasi', transfer: 'Joylashtirish va transfer' };
    setAlert({ title: labels[id] ?? 'Bo‘lim', message: 'Bu bo‘lim hozircha tayyor emas.' });
  }
  function openScanner() {
    if (!scannerMachineId) { setAlert({ title: 'QR skanerlash', message: p('worker.qr.select_apparatus') }); return; }
    setScannerOpen(true);
  }
  async function openPreflightConfirmation(apparatusId: string, orderId: string, scope: string) {
    if (preflightReopenBusy.current) return;
    const generation = ++preflightCheck.current;
    const expectedWindow = windowScope;
    const getCursor = () => {
      const snapshot = queueRef.current?.snapshot;
      return currentWindow.current === expectedWindow && queueScopeRef.current === expectedWindow && snapshot?.scope === scope ? snapshot : null;
    };
    try {
      const data = await readWorkerActionControl(session, apparatusId, orderId, getCursor);
      if (!screenMounted.current || generation !== preflightCheck.current) return;
      const menu = workerLongPressMenu(data, session, apparatusId, orderId, getCursor());
      if (menu.kind !== 'reopen') { void latestReload.current(); return; }
      setAlert({ title: 'Rang chiqarilyapti holatiga qaytarish', message: 'Rostdan ham rang chiqarilyapti holatiga qaytarmoqchimisiz?', confirmLabel: 'Ruxsat', onConfirm: () => {
        if (preflightReopenBusy.current) return;
        preflightReopenBusy.current = true;
        void (async () => {
          let message = '';
          try {
            await runWorkerMenuAction(session, apparatusId, orderId, 'reopen', menu, getCursor);
          } catch { message = 'Amal tasdiqlanmadi. Buyurtmaning joriy holati yangilanmoqda.'; }
          finally { preflightReopenBusy.current = false; }
          if (screenMounted.current) {
            void latestReload.current();
            if (message) setAlert(current => current ?? { title: 'Buyurtma', message });
          }
        })();
      } });
    } catch (e) {
      if (screenMounted.current && generation === preflightCheck.current) {
        void latestReload.current();
        setAlert({ title: 'Buyurtma', message: e instanceof Error ? e.message : 'Buyurtmani yuklab bo‘lmadi.' });
      }
    }
  }
  function openOrderActions(apparatusId: string, order: QueueOrder, isCompleted: boolean) {
    if (!canWorkMachine(apparatusId) || actionWrites.current.has(JSON.stringify([apparatusId, order.id]))) return;
    if (Platform.OS === 'android' && actionsRoute.isOpen()) return;
    preflightCheck.current++;
    const scope = queueRef.current?.snapshot.scope;
    if (loadedScope !== windowScope || typeof scope !== 'string' || !scope) { setAlert({ title: 'Navbat yangilanmoqda', message: 'Buyurtmani ochishdan avval yangilanishini kuting.' }); return; }
    if (!isCompleted && order.state === 'print_preflight_passed') { void openPreflightConfirmation(apparatusId, order.id, scope); return; }
    actionScope.current = { window: windowScope, scope };
    pendingAction.current = null;
    const target = { apparatusId, order, completed: isCompleted };
    if (Platform.OS === 'android') {
      nativeActions.current = target;
      setNativeOverlayOpen(true);
      actionsRoute.open(<WorkerLongPressActions session={session} apparatusId={apparatusId}
        operation={queue?.machines.find(machine => machine.id === apparatusId)?.operation ?? ''}
        apparatusName={queue?.machines.find(machine => machine.id === apparatusId)?.name ?? apparatusId}
        order={order} completed={isCompleted} getCursor={getActionCursor}
        onChoose={chooseOrderAction} />,
      { dismissible: true, compact: true, onDismiss: closeOrderActions });
    } else setActionOrder(target);
  }
  function closeOrderActions() {
    const target = Platform.OS === 'android' ? nativeActions.current : actionOrder;
    const action = pendingAction.current;
    const expected = actionScope.current;
    nativeActions.current = null;
    setNativeOverlayOpen(false);
    actionScope.current = null;
    pendingAction.current = null;
    if (!screenMounted.current) return;
    if (Platform.OS !== 'android') setActionOrder(null);
    preflightCheck.current++;
    if (!target || !action) return;
    if (typeof action === 'string') {
      openOrder({ apparatusId: target.apparatusId, orderId: target.order.id, preview: target.order, initialAction: action });
      return;
    }
    const key = JSON.stringify([target.apparatusId, target.order.id]);
    const readCursor = () => screenMounted.current ? scopedCursor(expected) : null;
    const run = async () => {
      if (actionWrites.current.has(key) || !screenMounted.current) return;
      if (!readCursor()) {
        void latestReload.current();
        setAlert({ title: 'Buyurtma', message: 'Buyurtma holati o‘zgardi. Qayta urining.' });
        return;
      }
      actionWrites.current.add(key);
      let message: string;
      try { message = await action.run(readCursor); }
      catch { message = 'Amal tasdiqlanmadi. Buyurtmaning joriy holati yangilanmoqda.'; }
      finally { actionWrites.current.delete(key); }
      if (screenMounted.current) {
        void latestReload.current();
        if (message && Platform.OS === 'android') ToastAndroid.show(message, ToastAndroid.LONG);
        else if (message) setAlert(current => current ?? { title: 'Buyurtma', message });
      }
    };
    if (action.confirmation) setAlert({ ...action.confirmation, onConfirm: () => { void run(); } });
    else void run();
  }
  const openDrawer = onOpenDrawer ?? drawer.onOpen;
  const cutActions = paddonMachine && section === 'home' ? <WorkerCutToolbar>
    <WorkerPeremotkaButton {...peremotka} disabled={activePaddon.state.busy} onOpen={() => openWorkerCutPanel('peremotka', activePaddon.controller, peremotka.controller)} />
    <WorkerActivePaddonButton {...activePaddon} onOpen={() => openWorkerCutPanel('paddon', activePaddon.controller, peremotka.controller)} />
  </WorkerCutToolbar> : undefined;
  const openProfile = () => selectDestination('profile');

  function changeQueueLimit(limit: QueueLimit) {
    if (limit === queueLimit) return;
    requestGeneration.current++;
    queueRef.current = null;
    queueScopeRef.current = null;
    setLoadedScope(null);
    setLoading(true);
    setQueueLimit(limit);
    void saveQueueLimit(session, limit).catch(() => {});
  }

  const renderQueueRows: FilteredListProps['renderRows'] = ({ tabId, active }) => {
    const pageMachine = queue?.machines.find(machine => machine.id === tabId);
    const canWork = canWorkMachine(tabId);
    const pageOrders = queue?.orders[tabId] ?? [];
    return [
      error ? <ListItem key="queue-error" supportingText={error} onPress={() => { void reload(true); }}>Qayta urinish</ListItem> : null,
      queue && !queue.machines.length ? <ListItem key="queue-no-apparatus" supportingText="Administrator aparatni hisobingizga biriktirishi kerak.">Bosma aparati topilmadi</ListItem> : null,
      tabId === 'completed' && !completed.length && !loading ? <ListItem key="queue-no-completed">Tugallangan buyurtmalar yo‘q</ListItem> : null,
      tabId === 'completed' ? completed.map((order, index) => (
        <WorkerOrderListItem key={`${order.apparatusId}:${order.id}`} last={index === completed.length - 1} fontFamily={orderFontFamily} headlineFontFamily={orderHeadlineFontFamily}
          session={session} orderId={order.id} imageId={order.imageId} imageActive={active} cardTone={order.cardTone}
          headline={[order.code, order.title].filter(Boolean).join(' · ')}
          supportingText={[order.customer, order.completedAt ? new Date(order.completedAt * 1000).toLocaleString() : ''].filter(Boolean).join(' · ')}
          onPress={() => openHistory(order)}
          onLongPress={!order.issueNote.trim() && canWorkMachine(order.apparatusId) ? () => openOrderActions(order.apparatusId, order, true) : undefined} />
      )) : null,
      pageMachine && !pageOrders.length && !loading ? <ListItem key="queue-empty">Buyurtmalar topilmadi</ListItem> : null,
      tabId !== 'completed' ? pageOrders.map((order, index) => (
        <WorkerOrderListItem key={order.id} last={index === pageOrders.length - 1} fontFamily={orderFontFamily} headlineFontFamily={orderHeadlineFontFamily}
          session={session} orderId={order.id} imageId={order.imageId} imageActive={active} cardTone={order.cardTone}
          headline={[order.code, order.title].filter(Boolean).join(' · ')}
          supportingText={[order.customer, statusLabel[order.state] ?? order.state].filter(Boolean).join(' · ')}
          statusText={statusLabel[order.state] ?? order.state} statusDetail={order.customer}
          onLongPress={canWork ? () => openOrderActions(tabId, order, false) : undefined}
          onPress={() => {
            if (loadedScope !== windowScope) { setAlert({ title: 'Navbat yangilanmoqda', message: 'Buyurtmani ochishdan avval yangilanishini kuting.' }); return; }
            openOrder({ apparatusId: tabId, orderId: order.id, preview: order, readOnly: !canWork });
          }} />
      )) : null,
      Platform.OS !== 'ios' ? <Spacer key="queue-footer" size={88} /> : null,
    ];
  };

  const content = (
    <SafeAreaView edges={nativeNavigation ? [] : Platform.OS === 'android' || Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined} style={[styles.safe, { backgroundColor: colors.background }]}>
      {!nativeNavigation && section === 'profile' ? (Platform.OS === 'android'
        ? <OrdersHeader search={search} onSearchChange={setSearch} onMenu={openDrawer} onProfile={openProfile} />
        : <WorkerHeader search={search} onSearchChange={setSearch} onMenu={openDrawer} onProfile={openProfile} />) : null}
      {section === 'paddons' ? <WorkerPaddons key={paddonApparatus} session={session} apparatus={paddonApparatus} onBack={() => setSection('home')} /> : section === 'instructions' ? <WorkerWorkInstructions session={session} onBack={() => setSection('home')} /> : section === 'profile' ? <ProfileScreen session={session} onLogout={onLogout} onDailyWork={() => setSection('daily')} /> : section === 'daily'
        ? <DailyWorkScreen session={session} onOpenDrawer={openDrawer} onBack={() => setSection('home')} />
        : <FilteredList session={session} title={Platform.OS === 'ios' ? 'Buyurtmalar' : undefined}
          search={search} searchPlaceholder="Buyurtmani izlash" onSearchChange={setSearch}
          onMenu={openDrawer} onProfile={openProfile} toolbarActions={cutActions}
          tabs={{ items: getWorkerTabs(queue?.machines ?? []), selectedId: machineId || 'completed', onSelect: setMachineId, label: 'Apparat' }}
          filters={[workerQueueLimitFilter({ value: queueLimit, enabled: limitReady,
            loading: !!queue && loading && loadedScope !== windowScope, onChange: changeQueueLimit })]}
          fontFamily={orderHeadlineFontFamily} loading={loading && !queue} onRefresh={() => reload()} renderRows={renderQueueRows} />}
      {!nativeNavigation && section !== 'paddons' && <View onLayout={event => setNavBarHeight(event.nativeEvent.layout.height)}>
        <WorkerBottomBar active={section} onSelect={selectDestination} onScan={openScanner} />
      </View>}
      {section !== 'daily' && section !== 'instructions' && section !== 'paddons' ? <WorkerFab onSelect={selectDestination} onScan={openScanner} bottomOffset={nativeNavigation ? 88 : navBarHeight + insets.bottom + 16} /> : null}
      {activeOrder ? <WorkerOrderSheet key={activeOrder.id} onClose={() => dismissInlineOrder(activeOrder.id)}>
        <InlineOrderContent onCloseRequest={() => startInlineOrderDismissal(activeOrder.id)}>
          {close => renderOrderRoute(activeOrder.target, close)}
        </InlineOrderContent>
      </WorkerOrderSheet> : null}
      {Platform.OS !== 'android' && <WorkerWipHistorySheet ref={historySheet} session={session} onDismiss={() => { setNativeOverlayOpen(false); preflightCheck.current++; }} />}
      {actionOrder ? <WorkerOrderSheet dismissible compact onClose={closeOrderActions}>
        <WorkerLongPressActions session={session} apparatusId={actionOrder.apparatusId} operation={queue?.machines.find(machine => machine.id === actionOrder.apparatusId)?.operation ?? ''} apparatusName={queue?.machines.find(machine => machine.id === actionOrder.apparatusId)?.name ?? actionOrder.apparatusId} order={actionOrder.order} completed={actionOrder.completed} getCursor={getActionCursor} onChoose={chooseOrderAction} />
      </WorkerOrderSheet> : null}
      <WorkerAlert alert={alert} onDismiss={() => setAlert(null)} />
      <WorkerActivePaddonPicker {...activePaddon} />
      <WorkerPeremotkaSheet {...peremotka} />
      <WorkerPaddonFeedback message={orderNotice || activePaddon.notice} />
      {nativeNavigation && <Modal visible={scannerOpen} presentationStyle="fullScreen" animationType="slide" onDismiss={scannerDismissed} onRequestClose={() => setScannerOpen(false)}>{scanner}</Modal>}
    </SafeAreaView>
  );
  if (nativeNavigation) return content;
  return <Drawer {...drawer} onSelect={selectDestination} displayName={String(session.profile.display_name ?? '')}
    canTransfer={session.capabilities.includes('inventory.movement.manage')} active={section === 'home' ? 'queue' : section}>
    {content}
  </Drawer>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
});
