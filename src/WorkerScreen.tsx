import { useRoleDrawerState } from './shared/navigation/roleDrawerContext';
import { workerPaddonListRoute } from './workerPaddonNavigation';
import { ListItem, Spacer } from '@expo/ui';
import { useFonts } from 'expo-font';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { router, useFocusEffect, useIsFocused, type Href } from 'expo-router';
import { Platform, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { activeSessionToken, captureSessionWitness, isSessionWitnessCurrent, type Session, type SessionWitness } from './auth';
import { prepareWorkerFabQr, workerFabErrorText } from './workerFabQr';
import { workerFabQrReads } from './workerFabQrReads';
import { sessionReadScope } from './sessionReadScope';
import { canWorkOnApparatus, workerOrderIsFrozen, type CompletedOrder, type QueueOrder, type WorkerQueue } from './workerApi';
import { useNativeSheet } from './nativeSheet';
import { OrderScreen } from './OrderScreen';
import { workerOrderBusyTitle } from './workerOrderBlocking';
import { useWorkerQueue } from './components/useWorkerQueue';
import { useWorkerSearchInput } from './components/useWorkerSearchInput';
import { WorkerSearchHeader } from './components/WorkerSearchHeader';
import { workerQueueReadAuthorizationError, workerQueueReadCanRetry } from './workerQueueReadError';
import { WorkerQueueConnectionProgress } from './components/WorkerQueueConnectionProgress';
import { readWorkerActionControl, runWorkerMenuAction, workerLongPressMenu, type WorkerMenu } from './workerLongPress';
import { prepareWorkerLongPress, type WorkerPreparedActionSheet } from './workerLongPressPreparation';
import { workerLongPressFeedback } from './workerLongPressFeedback';
import { MobileApiException } from './shared/mobileApiException';
import { WorkerControlException } from './workerControlsApi';
import { Drawer } from './components/Drawer';
import { getWorkerTabs } from './components/workerTabModel';
import { FilteredList } from './shared/lists/FilteredList';
import { WorkerBottomBar } from './components/WorkerBottomBar';
import { WorkerFab } from './components/WorkerFab';
import { useWorkerPaddonNavigation } from './components/useWorkerPaddonNavigation';
import { WorkerQrScanner } from './components/WorkerQrScanner';
import { WorkerWorkInstructions } from './components/WorkerWorkInstructions';
import { ProfileScreen } from './shared/profile/ProfileScreen';
import { DailyWorkScreen } from './components/DailyWorkScreen';
import { WorkerDailyPage } from './components/WorkerDailyPage';
import { WorkerPaddonPage } from './components/WorkerPaddonPage';
import { WorkerOrderListItem } from './components/WorkerOrderListItem';
import { useWorkerColors } from './components/useWorkerColors';
import { WorkerSearchQueueList } from './components/WorkerSearchQueueList';
import { workerQueueLimitFilter } from './components/workerQueueFilterProps';
import { WorkerOrderSheet } from './components/WorkerOrderSheet';
import { WorkerOrderDetails, WorkerOrderFreezeDetails } from './components/WorkerOrderDetails';
import { WorkerWipHistory, WorkerWipHistorySheet, type WorkerWipHistorySheetHandle } from './components/WorkerWipHistory';
import { WorkerLongPressActions, type WorkerActionChoice } from './components/WorkerLongPressActions';
import { WorkerAlert } from './components/WorkerAlert';
import type { WorkerAlertData } from './components/workerDialogTypes';
import { DEFAULT_QUEUE_LIMIT, QUEUE_LIMITS, loadQueueLimit, saveQueueLimit, type QueueLimit } from './workerQueueLimit';
import { useWorkerOrderText } from './components/useWorkerOrderText';
import { workerPaddonApparatus } from './workerActivePaddon';
import { WorkerCutControls, WorkerCutSheets, WorkerCutToolbarActions } from './components/WorkerCutControls';
import { WorkerPaddons } from './components/WorkerPaddons';
import { WorkerSheetPresentation } from './workerSheetPresentation';
import { workerDailyWorkVisible, workerInventoryVisible } from './workerNavigation';
import { workerQueueLimitLabels } from './workerQueuePresentation';
import { WorkerInventoryScreen } from './components/WorkerInventoryScreen';

type Props = { renderPrimaryAction?: (onScan: () => void) => ReactNode; onSelectDestination?: (id:string) => boolean; initialQr?:string; session: Session; onLogout: () => void; nativeNavigation?: boolean; onNavigate?: (id: 'profile' | 'chat' | 'daily') => void; onOpenDrawer?: () => void };
type ActiveOrder = { apparatusId: string; orderId: string; preview?: QueueOrder; readOnly?: boolean; requireFreshDetail?: boolean; initialAction?: 'complete' | 'astatka' | 'resume' | 'detach_roll'; initialScanQr?: string; initialSwitchQr?: string; presentationId?: number; onClose?: () => void; onDismissStart?: () => void };
type QueuedOrder = { target: ActiveOrder; machine: string; window: string; readScope: string; witness: SessionWitness | null };
type ActionScope = { window: string; scope: string; readScope: string; witness: SessionWitness | null };
type ActionOrder = { apparatusId: string; order: QueueOrder; completed: boolean; prepared: WorkerPreparedActionSheet; presentationId?: number; onChoose: (action: WorkerActionChoice) => void };

export function WorkerScreen({ session, onLogout, nativeNavigation = false, onNavigate, onOpenDrawer,onSelectDestination,renderPrimaryAction,initialQr = '' }: Props) {
  const pageFocused = useIsFocused();
  const colors = useWorkerColors();
  const { p, t, locale } = useWorkerOrderText();
  const queueStateLabels: Record<string, string> = {
    pending: p('worker.queue.status.pending'), in_progress: p('worker.queue.status.in_progress'),
    paused: p('worker.queue.status.paused'), frozen: p('worker.queue.status.frozen'),
    print_preflight: p('worker.queue.status.print_preflight'), print_preflight_passed: p('worker.queue.status.print_preflight_passed'),
    waiting_next_stage: p('worker.qr.order_status.waiting_next_stage'), issue: p('worker.qr.order_status.completed_with_issue'),
    completed: p('worker.queue.status.completed'), history_completed: p('worker.queue.status.completed'),
    history_partial: p('worker.queue.status.completed_partial'),
  };
  const queueStatusLabel = (order: QueueOrder) => queueStateLabels[order.cardTone] ?? queueStateLabels[order.state] ?? queueStateLabels.pending;
  const synchronizationError = p('worker.error.sync');
  const [orderFontLoaded] = useFonts({
    'GoogleSans-Regular': require('../assets/fonts/GoogleSans-Regular.ttf'),
    'GoogleSans-Medium': require('../assets/fonts/GoogleSans-Medium.ttf'),
  });
  const orderFontFamily = Platform.OS !== 'ios' && orderFontLoaded ? 'GoogleSans-Regular' : undefined;
  const orderHeadlineFontFamily = Platform.OS !== 'ios' && orderFontLoaded ? 'GoogleSans-Medium' : undefined;
  const [orderNotice, setOrderNotice] = useState('');
  useEffect(() => {
    if (!orderNotice) return;
    const timer = setTimeout(() => setOrderNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [orderNotice]);
  const [machineSelection, setMachineId] = useState('');
  const [activeOrder, setActiveOrder] = useState<ActiveOrder | null>(null);
  const [nativeOverlayOpen, setNativeOverlayOpen] = useState(false);
  const historySheet = useRef<WorkerWipHistorySheetHandle>(null);
  const [actionOrder, setActionOrder] = useState<ActionOrder | null>(null);
  const sheetPresentation = useRef(new WorkerSheetPresentation());
  const closingDetail = useRef<{ next?: QueuedOrder } | null>(null);
  const [historyPresentation, setHistoryPresentation] = useState<number | null>(null);
  const orderRoute = useNativeSheet();
  const historyRoute = useNativeSheet();
  const actionsRoute = useNativeSheet();
  const dailyRoute = useNativeSheet();
  const paddonRoute = useNativeSheet();
  const dailyDestination = useRef<string | null>(null);
  const paddonDestination = useRef<string | null>(null);
  const pageNavigation = useRef<{ select: (id: string) => void; scan: () => void } | null>(null);
  const nativeOrder = useRef<ActiveOrder | null>(null);
  const nativeActions = useRef<ActionOrder | null>(null);
  const [section, setSection] = useState<'home' | 'profile' | 'daily' | 'instructions' | 'paddons' | 'inventory'>('home');
  const [paddonApparatus, setPaddonApparatus] = useState('');
  const drawer = useRoleDrawerState();
  const [scannerOpen, setScannerOpen] = useState(false);
  const pendingQrSwitch = useRef<{ target: ActiveOrder; qr: string; scope: string; window: string; witness: SessionWitness | null; committed: boolean } | null>(null);
  const qrLocation = useRef({ machine: '', window: '' });
  const [navBarHeight, setNavBarHeight] = useState(80);
  const insets = useSafeAreaInsets();
  const { input: searchInput, query: searchScope } = useWorkerSearchInput(sessionReadScope(session));
  const [queueLimit, setQueueLimit] = useState<QueueLimit>(DEFAULT_QUEUE_LIMIT);
  const [limitReady, setLimitReady] = useState(false);
  const [alert, setAlert] = useState<WorkerAlertData | null>(null);
  const screenMounted = useRef(true);
  const queueRef = useRef<WorkerQueue | null>(null);
  const pendingAction = useRef<WorkerActionChoice | null>(null);
  const actionWrites = useRef(new Set<string>());
  const actionScope = useRef<ActionScope | null>(null);
  const actionOpening = useRef<{ controller: AbortController; presentationId?: number } | null>(null);
  const cancelActionOpening = useCallback(() => {
    const pending = actionOpening.current;
    actionOpening.current = null;
    if (!pending) return;
    pending.controller.abort();
    if (pending.presentationId !== undefined) sheetPresentation.current.dismiss(pending.presentationId);
  }, []);
  useFocusEffect(useCallback(() => cancelActionOpening, [cancelActionOpening]));
  const preflightCheck = useRef(0);
  const preflightReopenBusy = useRef(false);
  const queueScopeRef = useRef<string | null>(null);
  const windowScope = JSON.stringify([searchScope, queueLimit]);
  const currentWindow = useRef(windowScope);
  const queueState = useWorkerQueue(session, searchScope, queueLimit, limitReady);
  const { queue, loading, loadedWindow: loadedScope, reload } = queueState;
  const sourceQuery = useMemo(() => {
    try {
      const source = JSON.parse(loadedScope ?? 'null');
      return Array.isArray(source) && typeof source[0] === 'string' ? source[0] : null;
    } catch { return null; }
  }, [loadedScope]);
  const paddonDestinations = useWorkerPaddonNavigation(true, session, queue?.catalog);
  const showPaddons = paddonDestinations.length > 0;
  const machineId = machineSelection === 'completed' || queue?.machines.some(machine => machine.id === machineSelection) ? machineSelection : (queue?.machines[0]?.id ?? '');
  const retryingQueue = !!queueState.error && workerQueueReadCanRetry(queueState.error);
  const error = queueState.error && !retryingQueue ? (queueState.error instanceof Error ? queueState.error.message : p('worker.error.sync')) : '';
  const synchronizedQueue = useRef(false);
  useLayoutEffect(() => {
    currentWindow.current = windowScope;
    queueRef.current = queue;
    queueScopeRef.current = loadedScope;
    synchronizedQueue.current = queueState.synchronized;
  }, [windowScope, queue, loadedScope, queueState.synchronized]);
  useEffect(() => { preflightCheck.current++; }, [session, windowScope, machineId, activeOrder, actionOrder, section, scannerOpen, alert]);
  useEffect(() => {
    let mounted = true;
    void loadQueueLimit(session).then(limit => { if (mounted) setQueueLimit(limit); }).catch(() => {}).finally(() => { if (mounted) setLimitReady(true); });
    return () => { mounted = false; };
  }, [session]);
  const latestReload = useRef(reload);
  useEffect(() => { latestReload.current = reload; }, [reload]);
  useLayoutEffect(() => { pageNavigation.current = { select: selectDestination, scan: openScanner }; });
  const onWritePending = useCallback((pending: boolean) => queueState.controller.setWritePending(pending), [queueState.controller]);
  const readScope = sessionReadScope(session), previousReadScope = useRef(readScope);
  useLayoutEffect(() => () => cancelActionOpening(),
    [session, readScope, windowScope, machineId, section, scannerOpen, drawer.visible, cancelActionOpening]);
  useEffect(() => {
    if (previousReadScope.current === readScope) return;
    previousReadScope.current = readScope;
    setActiveOrder(null); setActionOrder(null); setScannerOpen(false);
    nativeOrder.current = null; nativeActions.current = null;
    closingDetail.current = null;
    sheetPresentation.current.reset(); setHistoryPresentation(null);
    orderRoute.close(); actionsRoute.close(); historyRoute.close();
    dailyDestination.current = null; dailyRoute.close();
    paddonDestination.current = null; paddonRoute.close();
    pendingQrSwitch.current = null;
  }, [readScope, orderRoute, actionsRoute, historyRoute, dailyRoute, paddonRoute]);
  useEffect(() => { screenMounted.current = true; return () => { screenMounted.current = false; }; }, []);
  useLayoutEffect(() => { qrLocation.current = { machine: machineId, window: windowScope }; }, [machineId, windowScope]);
  // Render from an explicit snapshot; queueRef is updated only after children render.
  const renderOrderRoute = useCallback((target: ActiveOrder, onClose: () => void, renderQueue: WorkerQueue | null) => {
    const cursor = queueState.synchronized && !target.requireFreshDetail &&
      JSON.stringify([searchInput.getDraftQuery(), queueLimit]) === windowScope ? renderQueue?.snapshot ?? null : null;
    if (target.readOnly && target.preview) return <WorkerOrderDetails session={session}
      apparatusId={target.apparatusId}
      order={target.preview} queueCursor={cursor} queueWindow={windowScope} onClose={onClose} />;
    return <OrderScreen key={`${target.apparatusId}:${target.orderId}`} session={session} apparatusId={target.apparatusId} orderId={target.orderId} preview={target.preview}
      initialScanQr={target.initialScanQr} initialSwitchQr={target.initialSwitchQr}
      onSwitchCommitted={() => { const pending = pendingQrSwitch.current; if (pending?.target === target && isSessionWitnessCurrent(pending.witness)) pending.committed = true; }}
      queueCursor={cursor} busyOrderTitle={workerOrderBusyTitle(renderQueue, target.apparatusId, target.orderId)}
      apparatusCatalog={renderQueue?.catalog} apparatus={renderQueue?.machines.find(machine => machine.id === target.apparatusId)} initialAction={target.initialAction} queueWindow={windowScope}
      onWritePending={onWritePending} onNotice={setOrderNotice} onClose={onClose} onChanged={() => { void latestReload.current(); }} />;
  }, [session, windowScope, queueState.synchronized, onWritePending, searchInput, queueLimit]);
  useEffect(() => {
    if (nativeOrder.current) orderRoute.update(renderOrderRoute(nativeOrder.current, orderRoute.close, queue));
  }, [queue, orderRoute, renderOrderRoute]);
  function trackQrSwitch(target: ActiveOrder) {
    const qr = target.initialSwitchQr;
    pendingQrSwitch.current = qr ? { target, qr, scope: sessionReadScope(session), window: windowScope,
      witness: captureSessionWitness(session), committed: false } : null;
  }
  function openOrder(target: ActiveOrder) {
    if (actionOpening.current) return;
    if (Platform.OS !== 'android' && sheetPresentation.current.isOpen()) {
      // A tap during the detail's closing animation belongs to the next presentation.
      if (closingDetail.current) closingDetail.current.next = {
        target, ...qrLocation.current, readScope: sessionReadScope(session), witness: captureSessionWitness(session),
      };
      return;
    }
    if (workerOrderIsFrozen(queueRef.current?.snapshot, target.orderId)) {
      setOrderNotice('Buyurtma muzlatilgan. Adminga xabar bering.');
      return;
    }
    if (Platform.OS !== 'android') {
      const presentationId = sheetPresentation.current.open();
      if (presentationId === null) return;
      const detail = { ...target, presentationId, onClose: () => closeOrder(presentationId), onDismissStart: () => {
        if (sheetPresentation.current.isCurrent(presentationId)) closingDetail.current ??= {};
      } };
      trackQrSwitch(detail);
      setActiveOrder(detail);
      return;
    }
    if (orderRoute.isOpen()) return;
    preflightCheck.current++;
    trackQrSwitch(target);
    nativeOrder.current = target;
    setNativeOverlayOpen(true);
    orderRoute.open(renderOrderRoute(target, orderRoute.close, queueRef.current), { onDismiss: () => {
      nativeOrder.current = null;
      setNativeOverlayOpen(false);
      preflightCheck.current++;
      finishQrOrderDismissal();
    } });
  }
  function closeOrder(presentationId: number) {
    if (!sheetPresentation.current.dismiss(presentationId)) return;
    const next = closingDetail.current?.next;
    closingDetail.current = null;
    setActiveOrder(current => current?.presentationId === presentationId ? null : current);
    if (next) {
      pendingQrSwitch.current = null;
      if (screenMounted.current && isSessionWitnessCurrent(next.witness) && next.readScope === previousReadScope.current &&
          next.machine === qrLocation.current.machine && next.window === qrLocation.current.window) openOrder(next.target);
    } else finishQrOrderDismissal(() => sheetPresentation.current.isLastDismissed(presentationId));
  }
  function openHistory(order: CompletedOrder) {
    if (actionOpening.current) return;
    if (Platform.OS !== 'android' && sheetPresentation.current.isOpen()) return;
    preflightCheck.current++;
    if (Platform.OS !== 'android') {
      if (!historySheet.current) return;
      const presentationId = sheetPresentation.current.open();
      if (presentationId === null) return;
      setHistoryPresentation(presentationId);
      setNativeOverlayOpen(true);
      const catalog = queueRef.current?.catalog ?? queueRef.current?.machines ?? [];
      historySheet.current.open(order, Object.fromEntries(catalog.map(machine => [machine.id, machine.name])),
        catalog.find(machine => machine.id === order.apparatusId), () => { void latestReload.current(); }, onWritePending);
      return;
    }
    if (workerOrderIsFrozen(queueRef.current?.snapshot, order.id)) return;
    setNativeOverlayOpen(true);
    const apparatusNames = Object.fromEntries(queueRef.current?.machines.map(machine => [machine.id, machine.name]) ?? []);
    if (order.issueNote) {
      historyRoute.open(<WorkerOrderFreezeDetails order={order} apparatusName={apparatusNames[order.apparatusId] ?? ''} onClose={historyRoute.close} />,
        { dismissible: true, compact: true, onDismiss: () => { setNativeOverlayOpen(false); preflightCheck.current++; } });
      return;
    }
    const operation = (queueRef.current?.catalog ?? queueRef.current?.machines)?.find(machine => machine.id === order.apparatusId)?.operation ?? '';
    historyRoute.open(<WorkerWipHistory session={session} order={order} apparatusNames={apparatusNames} operation={operation}
      allowReactivation={['laminate', 'glue', 'cut'].includes(operation)} onReactivationAttempted={() => { void latestReload.current(); }}
      onWritePending={onWritePending} onClose={historyRoute.close} />,
      { dismissible: true, onDismiss: () => { setNativeOverlayOpen(false); preflightCheck.current++; } });
  }
  const scopedCursor = useCallback((expected: ActionScope | null) => {
    const snapshot = queueRef.current?.snapshot;
    const draftWindow = JSON.stringify([searchInput.getDraftQuery(), queueLimit]);
    return synchronizedQueue.current && expected && draftWindow === currentWindow.current && currentWindow.current === expected.window && queueScopeRef.current === expected.window && snapshot?.scope === expected.scope ? snapshot : null;
  }, [searchInput, queueLimit]);
  const actionContextCurrent = useCallback((expected: ActionScope | null) => !!expected && screenMounted.current &&
    !!activeSessionToken(session) && isSessionWitnessCurrent(expected.witness) && expected.readScope === sessionReadScope(session) &&
    currentWindow.current === expected.window, [session]);
  const chooseOrderAction = useCallback((action: WorkerActionChoice) => { pendingAction.current = action; }, []);

  const selectedMachine = queue?.machines.find(machine => machine.id === machineId);
  const completed = queue?.completed ?? [];
  const canWorkMachine = (id: string) => canWorkOnApparatus(queue?.machines.find(machine => machine.id === id), session.assigned_apparatus);
  const scannerMachineId = selectedMachine && canWorkMachine(selectedMachine.id) ? selectedMachine.id : '';
  const paddonMachine = workerPaddonApparatus(queue?.machines ?? [], machineId, session.assigned_apparatus);
  const cutVisible = pageFocused && section === 'home' && queueState.synchronized && loadedScope === windowScope && !drawer.visible && !scannerOpen && !activeOrder && !actionOrder && !nativeOverlayOpen;
  const cutBusyChanged = useCallback(() => { preflightCheck.current++; }, []);
  function finishQrScan(apparatusId: string, orderId: string, qr: string, switching = false) {
    const target: ActiveOrder = { apparatusId, orderId, ...(switching ? { initialSwitchQr: qr } : { initialScanQr: qr }) };
    setMachineId(apparatusId);
    setScannerOpen(false);
    openOrder(target);
  }
  const initialHandled = useRef(false);
  const initialScan = useRef({ run:() => {} });
  useLayoutEffect(() => { initialScan.current = { run:() => {
    if (initialHandled.current || !initialQr.trim() || !pageFocused || !queueState.synchronized || !selectedMachine) return;
    initialHandled.current = true;
    const expectedWindow = windowScope;
    const reads = workerFabQrReads(session,selectedMachine.id,() => queueRef.current?.snapshot ?? null,() => screenMounted.current && currentWindow.current === expectedWindow && qrLocation.current.machine === selectedMachine.id && qrLocation.current.window === expectedWindow);
    void prepareWorkerFabQr(session,selectedMachine,initialQr.trim(),reads,p,id => (queueRef.current?.catalog ?? []).find(item => item.id === id)?.name ?? id).then(target => { if (reads.current()) finishQrScan(selectedMachine.id,target.orderId,initialQr.trim(),target.switching); }).catch(error => { if (reads.current()) setAlert({ title:p('worker.qr.guidance.title'),message:workerFabErrorText(error,p),confirmLabel:p('worker.action.close') }); });
  } }; });
  useEffect(() => { initialScan.current.run(); },[initialQr,pageFocused,queueState.synchronized,selectedMachine]);
  function finishQrOrderDismissal(canReplay = () => true) {
    const pending = pendingQrSwitch.current;
    pendingQrSwitch.current = null;
    if (!pending?.committed) return;
    const apparatusId = pending.target.apparatusId;
    const current = () => canReplay() && screenMounted.current && isSessionWitnessCurrent(pending.witness) &&
      pending.scope === sessionReadScope(session) && qrLocation.current.machine === apparatusId && qrLocation.current.window === pending.window;
    if (!current()) return;
    const apparatus = queueRef.current?.machines.find(machine => machine.id === apparatusId);
    if (!apparatus) return;
    const reads = workerFabQrReads(session, apparatus.id, () => queueRef.current?.snapshot ?? null, current);
    void prepareWorkerFabQr(session, apparatus, pending.qr, reads, p, id => (queueRef.current?.catalog ?? queueRef.current?.machines)?.find(machine => machine.id === id)?.name ?? id)
      .then(target => { if (reads.current()) finishQrScan(apparatus.id, target.orderId, pending.qr, target.switching); })
      .catch(error => { if (reads.current()) setAlert({ title: p('worker.qr.guidance.title'), message: workerFabErrorText(error, p), confirmLabel: p('worker.action.close') }); });
  }
  function selectDestination(id: string) {
    if (onSelectDestination?.(id)) return;
    if (id === 'transfer') {
      if (!workerInventoryVisible(session)) return;
      if (nativeNavigation) router.push('/ios-worker/inventory' as Href);
      else setSection('inventory');
      return;
    }
    if (id === 'home' || id === 'queue') { setSection('home'); return; }
    if (id === 'profile') { if (nativeNavigation) onNavigate?.('profile'); else setSection('profile'); return; }
    if (id === 'daily') {
      if (nativeNavigation) onNavigate?.('daily');
      else if (Platform.OS === 'android') {
        if (dailyRoute.isOpen() || !workerDailyWorkVisible(session)) return;
        const witness = captureSessionWitness(session);
        if (!witness) return;
        const scope = sessionReadScope(session);
        dailyDestination.current = null;
        dailyRoute.open(<WorkerDailyPage session={session} onBack={dailyRoute.close} onSelect={destination => {
          if (destination === 'daily') return;
          dailyDestination.current = destination; dailyRoute.close();
        }} />, { presentation: 'page', onDismiss: () => {
          const destination = dailyDestination.current;
          dailyDestination.current = null;
          if (!destination || !screenMounted.current || !activeSessionToken(session) || scope !== sessionReadScope(session)) return;
          if (destination === 'scan') pageNavigation.current?.scan();
          else pageNavigation.current?.select(destination);
        } });
      } else setSection('daily');
      return;
    }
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
      else if (Platform.OS === 'android') {
        if (paddonRoute.isOpen()) return;
        const witness = captureSessionWitness(session);
        if (!witness) return;
        const scope = sessionReadScope(session);
        preflightCheck.current++;
        cancelActionOpening();
        paddonDestination.current = null;
        paddonRoute.open(<WorkerPaddonPage session={session} apparatus={apparatus} onBack={paddonRoute.close} onSelect={destination => {
          paddonDestination.current = destination; paddonRoute.close();
        }} />, { presentation: 'page', onDismiss: () => {
          const destination = paddonDestination.current;
          paddonDestination.current = null;
          if (!destination || !screenMounted.current || !isSessionWitnessCurrent(witness) || scope !== sessionReadScope(session)) return;
          if (destination === 'scan') pageNavigation.current?.scan();
          else pageNavigation.current?.select(destination);
        } });
      }
      else { setPaddonApparatus(apparatus); setSection('paddons'); }
      return;
    }
  }
  function openScanner() {
    if (!scannerMachineId) { setAlert({ title: 'QR skanerlash', message: p('worker.qr.select_apparatus') }); return; }
    setScannerOpen(true);
  }
  async function openPreflightConfirmation(apparatusId: string, orderId: string, scope: string, prepared?: WorkerMenu) {
    if (preflightReopenBusy.current) return;
    const generation = ++preflightCheck.current;
    const expectedWindow = windowScope;
    const witness = captureSessionWitness(session), readScope = sessionReadScope(session);
    const getCursor = () => {
      if (!screenMounted.current || !activeSessionToken(session) || !isSessionWitnessCurrent(witness) ||
          readScope !== sessionReadScope(session) || currentWindow.current !== expectedWindow) throw new Error(p('worker.error.sync'));
      return scopedCursor({ window: expectedWindow, scope, readScope, witness });
    };
    try {
      const data = prepared ? null : await readWorkerActionControl(session, apparatusId, orderId, getCursor);
      if (!screenMounted.current || generation !== preflightCheck.current) return;
      const menu = prepared ?? workerLongPressMenu(data!, session, apparatusId, orderId, getCursor());
      if (menu.kind !== 'reopen') { void latestReload.current(); return; }
      setAlert({ title: 'Rang chiqarilyapti holatiga qaytarish', message: 'Rostdan ham rang chiqarilyapti holatiga qaytarmoqchimisiz?', confirmLabel: 'Ruxsat', onConfirm: () => {
        if (preflightReopenBusy.current) return;
        preflightReopenBusy.current = true;
        queueState.controller.setWritePending(true);
        void (async () => {
          let message = '';
          try {
            await runWorkerMenuAction(session, apparatusId, orderId, 'reopen', menu, getCursor);
          } catch { message = 'Amal tasdiqlanmadi. Buyurtmaning joriy holati yangilanmoqda.'; }
          finally { preflightReopenBusy.current = false; queueState.controller.setWritePending(false); }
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
  async function openOrderActions(apparatusId: string, order: QueueOrder, isCompleted: boolean) {
    workerLongPressFeedback();
    if (!canWorkMachine(apparatusId) || actionWrites.current.has(JSON.stringify([apparatusId, order.id]))) return;
    if (actionOpening.current) return;
    if (Platform.OS === 'android' && (actionsRoute.isOpen() || orderRoute.isOpen() || historyRoute.isOpen())) return;
    if (Platform.OS !== 'android' && sheetPresentation.current.isOpen()) return;
    preflightCheck.current++;
    const snapshotScope = queueRef.current?.snapshot.scope;
    const scope = typeof snapshotScope === 'string' ? snapshotScope : '';
    const presentationId = Platform.OS !== 'android' ? sheetPresentation.current.open() : undefined;
    if (presentationId === null) return;
    const expected: ActionScope = { window: windowScope, scope, readScope: sessionReadScope(session), witness: captureSessionWitness(session) };
    const opening = { controller: new AbortController(), presentationId };
    actionOpening.current = opening;
    const current = () => !opening.controller.signal.aborted && actionContextCurrent(expected);
    const getCursor = () => {
      if (!current()) throw new Error(synchronizationError);
      return scopedCursor(expected);
    };
    const apparatus = queueRef.current?.machines.find(machine => machine.id === apparatusId);
    let presented = false;
    try {
      if (!apparatus) return;
      const prepared = await prepareWorkerLongPress(session, apparatus, order, isCompleted, getCursor, current,
        opening.controller.signal, p, message => { if (current()) setOrderNotice(message); });
      if (!current() || prepared.kind === 'none') return;
      actionOpening.current = null;
      if (prepared.kind === 'astatka') {
        if (presentationId !== undefined) sheetPresentation.current.dismiss(presentationId);
        openOrder({ apparatusId, orderId: order.id, preview: order, initialAction: 'astatka' });
        return;
      }
      if (prepared.kind === 'menu' && prepared.menu.kind === 'reopen' && order.state === 'print_preflight_passed') {
        if (presentationId !== undefined) sheetPresentation.current.dismiss(presentationId);
        void openPreflightConfirmation(apparatusId, order.id, scope, prepared.menu);
        return;
      }
      actionScope.current = expected;
      pendingAction.current = null;
      const target: ActionOrder = { apparatusId, order, completed: isCompleted, prepared, presentationId,
        onChoose: presentationId === undefined ? chooseOrderAction : action => {
          if (sheetPresentation.current.isCurrent(presentationId)) chooseOrderAction(action);
        },
      };
      if (Platform.OS === 'android') {
        nativeActions.current = target;
        setNativeOverlayOpen(true);
        actionsRoute.open(<WorkerLongPressActions session={session} apparatusId={apparatusId} operation={apparatus.operation}
          order={order} prepared={prepared} onChoose={chooseOrderAction} />,
        { dismissible: true, compact: true, fitContent: true, heightFraction: 0.86, onDismiss: closeOrderActions });
      } else setActionOrder(target);
      presented = true;
    } catch (error) {
      if (current()) setOrderNotice(error instanceof MobileApiException || error instanceof WorkerControlException ? error.message : p('worker.error.sync'));
    } finally {
      if (actionOpening.current === opening) actionOpening.current = null;
      if (!presented) {
        opening.controller.abort();
        if (presentationId !== undefined) sheetPresentation.current.dismiss(presentationId);
      }
    }
  }
  function closeOrderActions(presentationId = actionOrder?.presentationId) {
    if (Platform.OS !== 'android' && (presentationId === undefined || !sheetPresentation.current.dismiss(presentationId))) return;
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
    const readCursor = () => {
      if (!actionContextCurrent(expected)) throw new Error(p('worker.error.sync'));
      return scopedCursor(expected);
    };
    const run = async () => {
      if (actionWrites.current.has(key) || !screenMounted.current) return;
      if (!actionContextCurrent(expected)) {
        void latestReload.current();
        setAlert({ title: 'Buyurtma', message: 'Buyurtma holati o‘zgardi. Qayta urining.' });
        return;
      }
      actionWrites.current.add(key);
      queueState.controller.setWritePending(true);
      let message: string;
      try { message = await action.run(readCursor); }
      catch { message = 'Amal tasdiqlanmadi. Buyurtmaning joriy holati yangilanmoqda.'; }
      finally { actionWrites.current.delete(key); queueState.controller.setWritePending(false); }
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
  const cutActions = paddonMachine && section === 'home' ? <WorkerCutToolbarActions /> : undefined;
  const header = <WorkerSearchHeader key={readScope} input={searchInput} onMenu={openDrawer} onProfile={() => selectDestination('profile')}
    actions={Platform.OS === 'android' ? cutActions : undefined} />;
  const limitFilter = workerQueueLimitFilter({ labels: workerQueueLimitLabels(locale, QUEUE_LIMITS), value: queueLimit, enabled: limitReady,
    loading: !!queue && loading && loadedScope !== windowScope, onChange: limit => {
      if (limit === queueLimit) return;
      setQueueLimit(limit);
      void saveQueueLimit(session, limit).catch(() => {});
    } });
  const content = (
    <WorkerCutControls session={session} apparatus={paddonMachine?.id ?? ''} visible={cutVisible}
      revision={JSON.stringify([queue?.snapshot.epoch, queue?.snapshot.rev, queue?.snapshot.scope])} onBusyChange={cutBusyChanged}>
    <SafeAreaView edges={nativeNavigation ? [] : Platform.OS === 'android' || Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined} style={[styles.safe, { backgroundColor: colors.background }]}>
      {!nativeNavigation && section === 'profile' ? header : null}
      {section === 'inventory' ? <WorkerInventoryScreen session={session} onBack={() => setSection('home')} /> : section === 'paddons' ? <WorkerPaddons key={paddonApparatus} session={session} apparatus={paddonApparatus} onBack={() => setSection('home')} onSelect={selectDestination} /> : section === 'instructions' ? <WorkerWorkInstructions session={session} onBack={() => setSection('home')} /> : section === 'profile' ? <ProfileScreen session={session} onLogout={onLogout} onDailyWork={() => selectDestination('daily')} /> : section === 'daily'
        ? <DailyWorkScreen session={session} onOpenDrawer={openDrawer} onBack={() => setSection('home')} /> :
      <FilteredList key={readScope} session={session} title={Platform.OS === 'ios' ? t('Buyurtmalar') : undefined}
        search={searchScope} syncSearch={false} searchPlaceholder={p('worker.queue.search.open')} onSearchChange={searchInput.change}
        onMenu={openDrawer} onProfile={() => selectDestination('profile')} toolbarActions={cutActions} headerContent={header}
        tabs={{ items: getWorkerTabs(queue?.machines ?? [], p('worker.queue.tab.completed')), selectedId: machineId, onSelect: setMachineId, label: 'Apparat' }}
        filters={[limitFilter]} screenActive={pageFocused} loading={loading && !queue} fontFamily={orderHeadlineFontFamily}
        onRefresh={queueState.controller.refreshAll} renderList={({ tabId, layout, filters }) => {
          const pageMachine = queue?.machines.find(machine => machine.id === tabId);
          const canWork = canWorkMachine(tabId);
          const pageOrders = queue?.orders[tabId] ?? [];
          const pageActive = layout.active;
          const rows: readonly QueueOrder[] = tabId === 'completed' ? completed : pageOrders;
          return <WorkerSearchQueueList key={tabId} {...layout}
            input={searchInput} sourceQuery={sourceQuery} serverQuery={searchScope} serverReady={queueState.synchronized && loadedScope === windowScope}
            limit={queueLimit} loading={loading} previewAllowed={!workerQueueReadAuthorizationError(queueState.error)} filterServerRows={tabId === 'completed'}
            searchText={order => [order.code, order.title, order.customer].join(' ')}
            emptyState={tabId === 'completed' ? <ListItem>{p('worker.queue.completed.empty')}</ListItem>
              : pageMachine ? <ListItem>{p('worker.queue.empty.orders', { apparatus: pageMachine.name.trim() })}</ListItem> : undefined}
            rows={rows} rowKey={order => tabId === 'completed' ? `${(order as CompletedOrder).apparatusId}:${order.id}` : order.id}
            footer={Platform.OS !== 'ios' ? <Spacer size={88} /> : undefined}
            renderRow={(row, index, visibleCount, preview) => {
              if (tabId === 'completed') {
                const order = row as CompletedOrder;
                return <WorkerOrderListItem first={Platform.OS !== 'android' && index === 0} last={index === visibleCount - 1} fontFamily={orderFontFamily} headlineFontFamily={orderHeadlineFontFamily}
                  session={session} orderId={order.id} imageId={order.imageId} imageActive={pageActive} cardTone={order.cardTone}
                  headline={[order.code, order.title].filter(Boolean).join(' · ')}
                  supportingText={[order.customer, order.completedAt ? new Date(order.completedAt * 1000).toLocaleString() : ''].filter(Boolean).join(' · ')}
                  {...(Platform.OS === 'ios' ? { statusText: queueStatusLabel(order),
                    statusDetail: [order.customer, order.completedAt ? new Date(order.completedAt * 1000).toLocaleString() : ''].filter(Boolean).join(' · ') } : {})}
                  onPress={() => openHistory(order)}
                  onLongPress={!order.issueNote.trim() && canWorkMachine(order.apparatusId) ? () => openOrderActions(order.apparatusId, order, true) : undefined} />;
              }
              return <WorkerOrderListItem first={Platform.OS !== 'android' && index === 0} last={index === visibleCount - 1} fontFamily={orderFontFamily} headlineFontFamily={orderHeadlineFontFamily}
                session={session} orderId={row.id} imageId={row.imageId} imageActive={pageActive} cardTone={row.cardTone}
                headline={[row.code, row.title].filter(Boolean).join(' · ')}
                supportingText={[row.temporarilyPaused ? p('worker.temporary_pause.status') : '', row.customer].filter(Boolean).join(' • ')}
                {...(Platform.OS === 'ios' ? { statusText: queueStatusLabel(row),
                  statusDetail: [row.temporarilyPaused ? p('worker.temporary_pause.status') : '', row.customer].filter(Boolean).join(' • ') } : {})}
                onLongPress={canWork ? () => openOrderActions(tabId, row, false) : undefined}
                onPress={() => openOrder({ apparatusId: tabId, orderId: row.id, preview: row, readOnly: !canWork, requireFreshDetail: preview })} />;
            }}>
          {filters}
          <WorkerQueueConnectionProgress active={loading || retryingQueue} />
          {error ? <ListItem supportingText={error} onPress={() => { void reload(true); }}>{p('worker.action.retry')}</ListItem> : null}
          {queue && !queue.machines.length ? <ListItem>{p('worker.queue.empty.apparatus')}</ListItem> : null}
          {Platform.OS !== 'android' && tabId !== 'completed' && canWork ? <ListItem>{p('worker.queue.your.apparatus')}</ListItem> : null}
          </WorkerSearchQueueList>;
        }} />}
      {!nativeNavigation && section !== 'paddons' && section !== 'inventory' && <View onLayout={event => setNavBarHeight(event.nativeEvent.layout.height)}>
        <WorkerBottomBar active={section} onSelect={selectDestination} onScan={openScanner} />
      </View>}
      {section !== 'daily' && section !== 'instructions' && section !== 'paddons' && section !== 'inventory' ? (renderPrimaryAction ? renderPrimaryAction(openScanner) : <WorkerFab onSelect={selectDestination} onScan={openScanner} showPaddons={showPaddons} bottomOffset={nativeNavigation ? 88 : navBarHeight + insets.bottom + 16} />) : null}
      {activeOrder ? <WorkerOrderSheet key={activeOrder.presentationId} onClose={activeOrder.onClose!} onDismissStart={activeOrder.onDismissStart}>
        {renderOrderRoute(activeOrder, activeOrder.onClose!, queue)}
      </WorkerOrderSheet> : null}
      {Platform.OS !== 'android' && <WorkerWipHistorySheet key={`history:${readScope}`} ref={historySheet} session={session} presentationId={historyPresentation ?? undefined} onDismiss={() => {
        const id = historyPresentation;
        if (id === null || !sheetPresentation.current.dismiss(id)) return;
        setHistoryPresentation(null);
        setNativeOverlayOpen(false); preflightCheck.current++;
      }} />}
      {actionOrder ? <WorkerOrderSheet key={actionOrder.presentationId} dismissible compact fitContent measureContent heightFraction={0.86} onClose={() => closeOrderActions(actionOrder.presentationId)}>
        <WorkerLongPressActions session={session} apparatusId={actionOrder.apparatusId} operation={queue?.machines.find(machine => machine.id === actionOrder.apparatusId)?.operation ?? ''} order={actionOrder.order} prepared={actionOrder.prepared} onChoose={actionOrder.onChoose} />
      </WorkerOrderSheet> : null}
      <WorkerAlert alert={alert} onDismiss={() => setAlert(null)} />
      <WorkerCutSheets notice={orderNotice} />
      {/* Keep the scanner alongside the mounted queue; opening it must not replace this page. */}
      {scannerOpen && <WorkerQrScanner key={scannerMachineId} session={session} apparatusId={scannerMachineId} apparatus={selectedMachine}
        current={() => qrLocation.current.machine === scannerMachineId && qrLocation.current.window === windowScope}
        getSnapshot={() => queueRef.current?.snapshot ?? null}
        apparatusLabel={id => (queueRef.current?.catalog ?? queueRef.current?.machines)?.find(machine => machine.id === id)?.name ?? id}
        onClose={() => setScannerOpen(false)} onOrder={finishQrScan} />}
    </SafeAreaView>
    </WorkerCutControls>
  );
  if (nativeNavigation) return content;
  return <Drawer {...drawer} onSelect={selectDestination} displayName={String(session.profile.display_name ?? '')} canTransfer={workerInventoryVisible(session)} showDailyWork={workerDailyWorkVisible(session)} paddons={paddonDestinations} active={section === 'home' ? 'queue' : section === 'inventory' ? 'transfer' : section}>{content}</Drawer>;
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
});
