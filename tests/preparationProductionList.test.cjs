const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const jsx = { Fragment: 'Fragment', jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
function nodes(node, pred) {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(child => nodes(child, pred));
  return [...(pred(node) ? [node] : []), ...nodes(node.props?.children, pred)];
}
function load(file, mocks) {
  const filename = path.resolve(__dirname, '../src', file), mod = new Module(filename, module);
  mod.filename = filename; mod.paths = module.paths;
  mod.require = id => id === 'react/jsx-runtime' ? jsx : Object.hasOwn(mocks, id) ? mocks[id] : id.startsWith('.') ? {} : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, filename);
  return mod.exports;
}

for (const platform of ['android', 'ios']) test(`${platform} production composes search, tabs, status and paged journal rows through FilteredList`, async () => {
  const calls = [], slots = [], session = {}, android = platform === 'android';
  let index = 0, request;
  const state = { items: [{ kind: 'order', order: { order_id: 'one' } }], loading: false, error: null, has_more: true, summary: null };
  const journal = { state, load: async options => calls.push(['load', options]) };
  const notes = { selected: new Set(), clearSelection: () => calls.push(['clear']) };
  const t = text => text;
  const mocks = {
    react: { isValidElement: node => !!node?.type, useState(initial) {
      const i = index++; if (!(i in slots)) slots[i] = initial;
      return [slots[i], next => { slots[i] = next; }];
    }, useRef: value => ({ current: value }), useCallback: fn => fn, useMemo: fn => fn(), useEffect() {} },
    '@expo/ui': { Row: 'Row' }, '@expo/ui/jetpack-compose': { useMaterialColors: () => ({}) }, '@expo/ui/jetpack-compose/modifiers': {},
    '@expo/ui/swift-ui': { Section: 'Section', Menu: 'Menu', Button: 'Button' },
    '@expo/ui/swift-ui/modifiers': { disabled: value => ({ disabled: value }), buttonStyle: value => value },
    'expo-image': { Image: 'Image' }, 'expo-symbols': { SymbolView: 'SymbolView' },
    'expo-router': { router: { canGoBack: () => true, back: () => calls.push(['back']), navigate: value => calls.push(['navigate', value]),
      push: value => calls.push(['push', value]) }, useFocusEffect() {}, useLocalSearchParams: () => ({ id: 'one' }) },
    'react-native': { View: 'View', Text: 'Text', ActivityIndicator: 'ActivityIndicator', StyleSheet: { create: v => v } },
    'react-native-reanimated': { useSharedValue: value => ({ value }) }, 'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0 }) },
    '../components/WorkerQueueCard.android': { WorkerQueueCard: 'WorkerQueueCard' }, '../nativeSheet': { useNativeSheet: () => ({}) },
    '../filters/DropdownFilter.android': { DropdownFilter: 'DropdownFilter' }, '../orders/OrdersHeader': { OrdersHeader: 'OrdersHeader' },
    '../orders/OrdersWorkspace': { OrdersWorkspace: 'OrdersWorkspace' }, '../shared/orders/OrdersList': { OrdersList: 'OrdersList' },
    '../orders/ordersWorkspaceTypes': load('shared/orders/ordersWorkspaceTypes.ts', {}),
    './filteredListTypes': load('shared/lists/filteredListTypes.ts', {}),
    [android ? './PreparationContext.android' : './PreparationContext']: { usePreparationContext: () => ({ session }) },
    [android ? './PreparationUI.android' : './PreparationUI']: { usePreparationText: () => t, PreparationPage: 'PreparationPage',
      PreparationText: 'PreparationText', PreparationButton: 'PreparationButton', PreparationRow: 'PreparationRow' },
    './PreparationRoutes': { openPreparationRoute: (name, params) => calls.push(['open', name, params]) },
    './usePreparationOutputNotes': { usePreparationOutputNotes: () => notes },
    './preparationJournalFactory': { ...load('preparation/preparationJournalFactory.ts', {}),
      createPreparationProductionOrderJournal: () => journal,
      createPreparationProductionWorkspaceJournal: (account, view, filters) => { assert.equal(account, session); request = { view, ...filters() }; return journal; } },
    './preparationProductionPresentation': { preparationProductionOrderCard: () => ({ title: 'Order', subtitle: 'Customer', metrics: '2 kg' }),
      preparationProductionBatchCard: batch => ({ title: batch.name, subtitle: 'Davom etmoqda', metrics: '12 kg' }), preparationProductionMetrics: () => '12 kg' },
  };
  mocks['./usePreparationProductionWorkspace'] = load('preparation/usePreparationProductionWorkspace.ts', mocks);
  const shared = load(`shared/lists/FilteredList.${platform}.tsx`, mocks);
  mocks['../shared/lists/FilteredList'] = shared;
  const screen = load(android ? 'preparation/PreparationProduction.android.tsx' : 'preparation/PreparationProductionScreens.ios.tsx', mocks);
  const render = () => {
    index = 0;
    const tree = android ? screen.PreparationProductionScreen() : screen.PreparationProduction();
    const frame = nodes(tree, n => n.type === shared.FilteredList)[0];
    const workspace = frame.type(frame.props);
    assert.equal(workspace.type, 'OrdersWorkspace');
    const header = android ? nodes(workspace.props.header, n => n.type === 'OrdersHeader')[0] : workspace;
    const list = workspace.props.children(workspace.props.selected, undefined, { type: 'ModePicker', props: {} });
    return { workspace, header, list, filter: nodes(list, n => n.type === (android ? 'DropdownFilter' : 'Menu'))[0] };
  };
  let { workspace, header, list, filter } = render();
  assert.deepEqual(workspace.props.tabs.map(tab => tab.name), ['Buyurtmalar', 'Batchlar', 'Rulonlar']);
  assert.equal(workspace.props.selected, 'batches');
  assert.equal(android ? workspace.props.distributeTabs : workspace.props.tabPickerStyle, android ? true : 'segmented');
  assert.equal(header.props.searchPlaceholder, 'Xomashyo, buyurtma raqami yoki QR');
  header.props.onSearchChange(' BOPP ');
  ({ workspace, header } = render());
  assert.equal(header.props.search, ' BOPP ');
  workspace.props.onSelect('orders');
  ({ workspace, header, list, filter } = render());
  assert.deepEqual(request, { view: 'orders', query: 'BOPP', status: 'all' });
  assert.equal(list.type, 'OrdersList');
  assert.equal(list.props.rowKey(list.props.rows[0]), 'one');
  if (android) {
    const inactive = workspace.props.children('rolls');
    assert.deepEqual(inactive.props.rows, []); assert.equal(inactive.props.onEndReached, undefined);
    assert.equal(nodes(inactive, n => n.type === 'DropdownFilter').length, 0);
    assert.deepEqual(filter.props.options.map(option => option.value), ['all', 'active', 'completed']);
    filter.props.onChange('active');
  } else {
    assert.equal(workspace.props.tabPickerLabel, 'Ko‘rinish'); assert.equal(workspace.props.syncSearch, false);
    assert.equal(nodes(list, n => n.type === 'ModePicker').length, 1);
    assert.equal(filter.props.label, 'Holat: Barchasi');
    nodes(filter, n => n.props.label === 'Davom etmoqda')[0].props.onPress();
  }
  ({ list, filter } = render());
  assert.deepEqual(request, { view: 'orders', query: 'BOPP', status: 'active' });
  assert.equal(calls.filter(call => call[0] === 'clear').length, 3);
  await list.props.onRefresh(); assert.deepEqual(calls.at(-1), ['load', undefined]);
  if (android) list.props.onEndReached();
  else {
    const footer = list.props.footer;
    nodes(footer.type(footer.props), n => n.props.label === 'Yana yuklash')[0].props.onPress();
  }
  assert.deepEqual(calls.at(-1), ['load', { append: true }]);
  const row = list.props.renderRow(list.props.rows[0], 0);
  if (android) { const card = row.type(row.props); assert.equal(card.type, 'WorkerQueueCard'); card.props.onPress();
    assert.deepEqual(calls.at(-1), ['push', { pathname: '/android-preparation/production-order', params: { id: 'one' } }]);
  } else { row.props.onPress(); assert.deepEqual(calls.at(-1), ['open', 'production-order', { id: 'one' }]); }
  header.props.onBack(); assert.deepEqual(calls.at(-1), ['back']);
  header.props.onProfile(); assert.deepEqual(calls.at(-1), ['navigate', `/${platform}-preparation/profile`]);

  state.error = 'Akkaunt o‘zgargan. Sahifani qayta oching';
  ({ workspace, header, filter } = render());
  assert.equal(android ? filter.props.enabled : filter.props.modifiers[0].disabled, !android);
  header.props.onSearchChange('new'); workspace.props.onSelect('rolls');
  if (android) filter.props.onChange('completed'); else nodes(filter, n => n.props.label === 'Yakunlangan')[0].props.onPress();
  assert.equal(render().header.props.search, ' BOPP ');
  assert.deepEqual(request, { view: 'orders', query: 'BOPP', status: 'active' });

  if (android) {
    slots.length = index = 0; state.error = null;
    state.items = [{ batch_id: 'batch-1', name: 'PE PR' }, { batch_id: 'batch-2', name: 'BOPP' }];
    state.summary = { order_id: 'one', order_code: '0317', order_title: 'Order', customer_name: 'Customer', preparation_note: { text: '' } };
    const detail = screen.PreparationProductionOrderScreen();
    const rows = nodes(detail, n => n.type?.name === 'ProductionBatchRow');
    assert.equal(rows.length, 2); assert.equal(rows[0].props.first, true); assert.equal(rows[1].props.last, true);
    const batchCard = rows[1].type(rows[1].props);
    assert.equal(batchCard.type, 'WorkerQueueCard');
    assert.deepEqual(nodes(batchCard, n => n.type === 'Text').map(n => n.props.children), ['BOPP', 'Davom etmoqda\n12 kg']);
    batchCard.props.onPress();
    assert.deepEqual(calls.at(-1), ['push', { pathname: '/android-preparation/production-batch', params: { id: 'batch-2' } }]);
  }
});
