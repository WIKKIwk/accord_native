const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const { act, createElement, useContext, useLayoutEffect, useState } = require('react');
const { createRoot } = require('react-dom/client');
const ts = require('typescript');

function load(file, mocks, fallback) {
  const filename = path.resolve(__dirname, '../src', file);
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = module.paths;
  mod.require = id => mocks[id] ?? (id.startsWith('.') && fallback ? fallback : require(id));
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, filename);
  return mod.exports;
}

async function workerQueue(t) {
  const live = {}, reads = [];
  const noop = () => {};
  const empty = () => null;
  const childrenOnly = ({ children }) => children;
  const observe = name => function Observed(props) {
    useLayoutEffect(() => {
      live[name] = props;
      return () => { delete live[name]; };
    }, [props]);
    return childrenOnly(props) ?? null;
  };
  const apparatus = { id: 'press', name: 'Press' };
  const orders = ['A', 'B', 'C'].map(id => ({ id, title: id }));
  const queue = { machines: [apparatus], orders: { press: orders }, snapshot: { scope: 'queue' } };
  const controller = { setWritePending: noop, refreshAll: noop };
  const input = { change: noop, getDraftQuery: () => '' };
  const nativeSheet = { isOpen: () => false, update: noop, close: noop };
  const rn = {
    Platform: { OS: 'ios' }, View: childrenOnly, ScrollView: childrenOnly, VirtualizedList: empty,
    Modal: observe('camera'), StyleSheet: { create: value => value }, PlatformColor: name => name,
    useWindowDimensions: () => ({ width: 390, height: 800 }),
  };
  const safe = { SafeAreaView: childrenOnly, useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) };
  const context = load('shared/sheets/contentSheetContext.ts', {});
  const Sheet = observe('sheet'), Detail = observe('order');
  const native = load('shared/sheets/ContentSheet.ios.tsx', {
    'react-native': rn, 'react-native-safe-area-context': safe,
    '@expo/ui/swift-ui': {
      Host: childrenOnly, Group: childrenOnly, RNHostView: childrenOnly,
      BottomSheet(props) {
        const [instance] = useState(() => ({}));
        return createElement(Sheet, { ...props, instance });
      },
    },
    '@expo/ui/swift-ui/modifiers': new Proxy({}, { get: () => noop }),
    '../../components/useBaseTheme': { useBaseTheme: () => ({ mode: 'light', colors: {} }) },
    './contentSheetContext': context,
  });
  const { WorkerScreen } = load('WorkerScreen.tsx', {
    'react-native': rn, 'react-native-safe-area-context': safe,
    'expo-router': { useIsFocused: () => true, useFocusEffect: noop }, '@expo/ui': { ListItem: empty, Spacer: empty },
    'expo-font': { useFonts: () => [false] },
    './auth': { captureSessionWitness: () => ({}), isSessionWitnessCurrent: () => true, activeSessionToken: () => 'token', updateSessionAssignments: () => true },
    './sessionReadScope': { sessionReadScope: () => 'account' },
    './workerApi': { canWorkOnApparatus: () => true, workerOrderIsFrozen: () => false },
    './components/useWorkerQueue': { useWorkerQueue: () => ({ queue, synchronized: true, loadedWindow: '["",20]', controller, reload: noop }) },
    './components/useWorkerPaddonNavigation': { useWorkerPaddonNavigation: () => [] },
    './components/useWorkerSearchInput': { useWorkerSearchInput: () => ({ input, query: '' }) },
    './components/workerTabModel': load('components/workerTabModel.ts', {}),
    './workerSheetPresentation': load('workerSheetPresentation.ts', {}),
    './workerQueuePresentation': { workerQueueLimitLabels: () => ({ title: 'Limit', all: 'All', counts: {} }) },
    './components/workerQueueFilterProps': load('components/workerQueueFilterProps.ts', { '../workerQueueLimit': { QUEUE_LIMITS: [20] } }),
    './components/WorkerCutControls': { WorkerCutControls: childrenOnly, WorkerCutSheets: empty, WorkerCutToolbarActions: empty },
    './components/WorkerOrderListItem': { WorkerOrderListItem: empty },
    './nativeSheet': { useNativeSheet: () => nativeSheet },
    './workerOrderBlocking': { workerOrderBusyTitle: noop },
    './workerQueueLimit': { DEFAULT_QUEUE_LIMIT: 20, loadQueueLimit: async () => 20 },
    './workerQueueWindow': { workerQueueSearch: value => value },
    './workerActivePaddon': { workerPaddonApparatus: noop },
    './workerFabQrReads': { workerFabQrReads: (_session, _apparatus, _snapshot, current) => ({ current }) },
    './workerFabQr': { prepareWorkerFabQr: (_session, _apparatus, qr) => new Promise(resolve => { reads.push({ qr, resolve }); }) },
    './OrderScreen': { OrderScreen(props) {
      const close = useContext(context.ContentSheetCloseContext) ?? props.onClose;
      return createElement(Detail, { ...props, close });
    } },
    './shared/sheets/ContentSheet': native, './shared/sheets/contentSheetContext': context,
    './components/WorkerFab': { WorkerFab: observe('fab') },
    './components/WorkerQrScanner': { WorkerQrScanner: observe('scanner') },
    './components/useWorkerColors': { useWorkerColors: () => ({}) },
    './components/useWorkerOrderText': { useWorkerOrderText: () => ({ p: key => key, t: key => key, locale: 'uz' }) },
    './shared/navigation/roleDrawerContext': { useRoleDrawerState: () => ({ visible: false }) },
    './shared/lists/FilteredList': { FilteredList: observe('list') },
  }, new Proxy({}, { get: () => empty }));

  // The React tree renders only components. This container supplies the root event APIs.
  const document = { nodeType: 9, addEventListener: noop };
  globalThis.window = { document, HTMLIFrameElement: class {} };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot({ nodeType: 1, tagName: 'DIV', ownerDocument: document, addEventListener: noop });
  t.after(async () => {
    await act(() => root.unmount());
    delete globalThis.window;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  await act(async () => { root.render(createElement(WorkerScreen, { session: { profile: {}, assigned_apparatus: ['press'] }, onLogout: noop, nativeNavigation: true })); });
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
  return { live, reads, press(id) {
    const page = live.list.renderList({ tabId: apparatus.id, layout: { active: true }, filters: null });
    const index = page.props.rows.findIndex(row => row.id === id);
    page.props.renderRow(page.props.rows[index], index, page.props.rows.length, false).props.onPress();
  } };
}

test('iOS Worker waits for native dismissal and reopens a fresh sheet on rapid row taps', async t => {
  const { live, press } = await workerQueue(t);
  await act(() => press('A'));
  assert.equal(live.order.orderId, 'A');
  assert.equal(live.sheet.isPresented, true);

  for (let i = 0; i < 20; i++) {
    const previous = live.sheet;
    const current = live.order.orderId;
    const target = i % 4 < 2 ? current : current === 'A' ? 'B' : 'A';
    await act(() => {
      live.order.close();
      if (i % 2 === 0) { press('C'); press(target); }
    });
    assert.equal(live.sheet.isPresented, false);
    assert.equal(live.sheet.instance, previous.instance);
    assert.equal(live.order.orderId, current);

    await act(() => {
      previous.onDismiss();
      if (i % 2 !== 0) press(target);
    });
    assert.equal(live.sheet?.isPresented, true, 'the next order opens after native dismissal');
    assert.notEqual(live.sheet.instance, previous.instance);
    assert.equal(live.order.orderId, target);
    await act(() => previous.onDismiss());
    assert.equal(live.order.orderId, target);
  }

  const current = live.order.orderId;
  await act(() => press('C'));
  assert.equal(live.order.orderId, current);
  await act(() => live.order.close());
  await act(() => live.sheet.onDismiss());
  assert.equal(live.sheet, undefined);
});

test('iOS Worker QR handoff runs after native dismissal and a newer tap takes precedence', async t => {
  const { live, reads, press } = await workerQueue(t);
  async function startSwitch() {
    await act(() => live.fab.onScan());
    await act(() => live.scanner.onOrder('press', 'A', '00001', true));
    assert.equal(live.order.initialSwitchQr, '00001');
    await act(() => { live.order.onSwitchCommitted(); live.order.close(); });
  }

  await startSwitch();
  assert.equal(reads.length, 0);
  await act(() => live.sheet.onDismiss());
  assert.equal(reads[0].qr, '00001');
  await act(async () => reads[0].resolve({ orderId: 'B', switching: false }));
  assert.equal(live.order.orderId, 'B');
  assert.equal(live.order.initialScanQr, '00001');
  await act(() => live.order.close());
  await act(() => live.sheet.onDismiss());

  await startSwitch();
  await act(() => live.sheet.onDismiss());
  await act(() => press('C'));
  await act(async () => reads[1].resolve({ orderId: 'B', switching: false }));
  assert.equal(live.order.orderId, 'C');
  await act(() => live.order.close());
  await act(() => live.sheet.onDismiss());

  await startSwitch();
  await act(() => live.sheet.onDismiss());
  await act(() => press('C'));
  await act(() => live.order.close());
  await act(() => live.sheet.onDismiss());
  await act(async () => reads[2].resolve({ orderId: 'B', switching: false }));
  assert.equal(live.sheet, undefined, 'a retired QR read cannot reopen after the newer detail has also closed');
});
