/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const jsx = { Fragment: 'Fragment', jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
function load(file, mocks = {}) {
  const filename = path.resolve(__dirname, '../src', file), mod = new Module(filename, module);
  mod.filename = filename; mod.paths = module.paths;
  mod.require = id => id === 'react/jsx-runtime' ? jsx : Object.hasOwn(mocks, id) ? mocks[id] : id === './adminWorkMapCurrent' ? load('admin/adminWorkMapCurrent.ts') : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
  return mod.exports;
}
const dart = load('admin/dartJsonString.ts');
const audit = load('admin/adminWorkMapAuditModel.ts', { './dartJsonString': dart }), closed = load('admin/adminWorkMapClosedModel.ts', { './dartJsonString': dart });
const window = load('admin/adminWorkMapController.ts', { './dartJsonString': dart, './adminWorkMapAuditModel': audit, './adminWorkMapClosedModel': closed });
const model = load('admin/adminWorkMapMoveModel.ts', { './dartJsonString': dart });
const pechat = load('admin/productionMapPechatRules.ts'), rules = load('admin/adminWorkMapMoveRules.ts', { './adminWorkMapMoveModel': model, './productionMapPechatRules': pechat });
const Move = load('admin/adminWorkMapMoveController.ts', { './adminWorkMapController': window, './adminWorkMapMoveModel': model, './adminWorkMapMoveRules': rules }).AdminWorkMapMoveController;
const a = { id: 'apparatus:default:asset-005', name: 'Pechat A', operation: 'print' }, b = { id: 'apparatus:default:asset-010', name: 'Pechat B', operation: 'print' },
  c = { id: 'apparatus:default:asset-011', name: 'Rezka', operation: 'cut' };
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
function page(id = 'o', changes = {}) {
  return { projection: '', version: 'move-v', epoch: 'e', revision: 4, scope: 's', offset: 0, length: 1, total: 1, next_cursor: null,
    order_ids: [id], pending_ids: [], pending_orders: [], closed_orders: [], workflow_audit: null, order_rows: {}, pending_rows: {},
    snapshot: { maps: [{ map: { id, code: '1', title: '', product_code: 'P', customer_name: '', nodes: [{ kind: 'end', title: 'Film' }] } }] }, ...changes };
}
test('Move defaults follow exact print-first, fallback and retained-choice source branches', () => {
  assert.deepEqual(model.adminWorkMapMoveDefaults([]), { top: null, bottom: null });
  assert.deepEqual(model.adminWorkMapMoveDefaults([a]), { top: a, bottom: null });
  assert.deepEqual(model.adminWorkMapMoveDefaults([c, a, b]), { top: a, bottom: b });
  assert.deepEqual(model.adminWorkMapMoveDefaults([c, a]), { top: a, bottom: c });
  assert.deepEqual(model.adminWorkMapMoveDefaults([c, { ...a, operation: 'Print' }]).top, c);
  // Source retains currentTop before choosing candidates[1], even when that makes an unusual same-ID pair.
  assert.deepEqual(model.adminWorkMapMoveDefaults([a, b], b), { top: b, bottom: b });
});
test('Move picker options exclude the opposite apparatus and place unassigned first when allowed', () => {
  const unassigned = model.adminWorkMapMoveUnassigned;
  assert.deepEqual(model.adminWorkMapMovePickerOptions([a, b, c], b), [unassigned, a, c]);
  assert.deepEqual(model.adminWorkMapMovePickerOptions([a, b, c], unassigned), [a, b, c]);
  assert.deepEqual(model.adminWorkMapMovePickerOptions([a, b], null), [a, b]);
  assert.equal(model.adminWorkMapMoveScope(unassigned), 'unassigned');
  assert.equal(model.adminWorkMapMoveScope({ ...a, id: '\u0085apparatus:default:asset-005\u0085' }), a.id);
});
test('picker changes the two opposite read scopes and immediately retires the old pair', async () => {
  const requests = [], pending = [], move = new Move({ isCurrent: () => true, read: request => {
    requests.push(request); const result = deferred(); pending.push(result); return result.promise;
  } });
  move.start(); move.setCatalog([a, b, c]); move.setActive(true);
  const picker = move.picker('top'); assert.deepEqual(picker.options, [model.adminWorkMapMoveUnassigned, a, c]);
  assert.equal(move.choose(picker, model.adminWorkMapMoveUnassigned), true);
  assert.deepEqual(requests.map(({ apparatus, target }) => [apparatus, target]), [[a.id, b.id], [b.id, a.id], ['unassigned', b.id], [b.id, 'unassigned']]);
  pending[0].resolve(page('old-top')); pending[1].resolve(page('old-bottom')); await tick();
  assert.equal(move.getSnapshot().topWindow.rows.length, 0); assert.equal(move.getSnapshot().bottomWindow.rows.length, 0);
  pending[2].resolve(page('new-top')); pending[3].resolve(page('new-bottom')); await tick();
  assert.equal(move.getSnapshot().topWindow.rows[0].id, 'new-top'); assert.equal(move.getSnapshot().bottomWindow.rows[0].id, 'new-bottom');
  assert.deepEqual(move.picker('bottom').options, [a, b, c]); move.dispose();
});
test('a stale picker, wrong option, inactive module or lost session cannot change scopes or send', async () => {
  let current = true; const requests = [], move = new Move({ isCurrent: () => current, read: async request => { requests.push(request); return page(); } });
  move.start(); move.setCatalog([a, b, c]); move.setActive(true); await tick();
  const old = move.picker('top'); assert.equal(move.choose(old, b), false); assert.equal(move.choose(old, { ...c, id: 'unknown' }), false);
  assert.equal(requests.length, 2); assert.equal(move.choose(old, c), true); await tick(); assert.equal(requests.length, 4);
  assert.equal(move.choose(old, a), false); const second = move.picker('bottom'); move.setActive(false);
  assert.equal(move.choose(second, a), false); move.setActive(true); await tick();
  const third = move.picker('top'), count = requests.length; current = false; assert.equal(move.choose(third, a), false); assert.equal(requests.length, count);
  move.invalidate(); move.dispose();
});
test('catalog refresh invalidates an open picker before an option can be used', async () => {
  const requests = [], move = new Move({ isCurrent: () => true, read: async request => { requests.push(request); return page(); } });
  move.start(); move.setCatalog([a, b, c]); move.setActive(true); await tick(); const picker = move.picker('top'), before = requests.length;
  move.setCatalog([a, b]); assert.equal(move.choose(picker, c), false); assert.equal(requests.length, before); move.dispose();
});
test('reselecting a current Move apparatus refreshes both scopes without changing the pair', async () => {
  const requests = [], move = new Move({ isCurrent: () => true, read: async request => { requests.push(request); return page(); } });
  move.start(); move.setCatalog([a, b]); move.setActive(true); await tick(); const picker = move.picker('top');
  assert.equal(move.choose(picker, a), true); await tick(); assert.equal(requests.length, 4);
  assert.equal(move.getSnapshot().top, a); assert.equal(move.getSnapshot().bottom, b); move.dispose();
});
test('Move summaries retain source display-code, end-product and subtitle precedence in server order', () => {
  const maps = [
    { id: 'z', code: ' 8 ', order_number: '9', title: ' Film ', customer_name: ' Buyer ', product_code: 'P',
      nodes: [{ kind: 'end', title: 'Film' }, { kind: 'end', title: ' Roll ' }] },
    { id: 'zakaz- 42 ', code: '', order_number: '', title: '\u0085', customer_name: '', product_code: ' P ',
      nodes: [{ kind: 'apparatus', title: 'Ignore' }, { kind: 'end', title: ' ' }, { kind: 'end', title: ' Roll ' }] },
    { id: 'x', order_number: ' 10 ', title: '', product_code: '', nodes: [{ kind: 'end', title: ' End ' }] },
    { id: 'plain', title: '', nodes: [] },
  ];
  const result = window.adminWorkMapRows([page('z', { order_ids: ['plain', 'x', 'zakaz- 42 ', 'z'],
    snapshot: { maps: maps.map(map => ({ map })) } })], 'move');
  assert.deepEqual(result.map(({ id, code, title, customer, position }) => ({ id, code, title, customer, position })), [
    { id: 'plain', code: '', title: '', customer: '', position: 1 },
    { id: 'x', code: '10', title: 'End', customer: 'End', position: 2 },
    { id: 'zakaz- 42 ', code: '42', title: 'Roll', customer: 'P', position: 3 },
    { id: 'z', code: '8', title: 'Film', customer: 'Buyer', position: 4 },
  ]);
});
test('Move row projection keeps source code/title parts, one-based rank and localized fallback', () => {
  const row = { id: 'o', code: '\u0085 17 \u0085', title: '\u0085 Film \u0085', customer: '\u0085 Ana \u0085' };
  assert.deepEqual(model.adminWorkMapMoveRow(row, 2, 'Order'), { id: 'o', position: '3', code: '17', title: 'Film', supporting: 'Ana' });
  assert.deepEqual(model.adminWorkMapMoveRow({ ...row, code: '', title: '', customer: '' }, 0, 'Buyurtma'),
    { id: 'o', position: '1', code: '', title: 'Buyurtma', supporting: '' });
});
test('Move makes no reads offscreen or without both real apparatus, then reads exact opposite scopes', async () => {
  const requests = [], move = new Move({ isCurrent: () => true, read: async request => { requests.push(request); return page(); } });
  move.start(); move.setCatalog([a, b]); await tick(); assert.equal(requests.length, 0);
  move.setActive(true); await tick();
  assert.deepEqual(requests, [{ view: 'move', apparatus: a.id, target: b.id, search: '' }, { view: 'move', apparatus: b.id, target: a.id, search: '' }]);
  assert.equal(move.getSnapshot().topWindow.rows[0].title, 'Film'); assert.equal(move.getSnapshot().topWindow.rows[0].customer, 'P');
  assert.equal(move.topWindow.detailTicket(move.getSnapshot().topWindow.rows[0]), null); move.dispose();
  const missing = new Move({ isCurrent: () => true, read: async () => { throw new Error('unexpected read'); } });
  missing.start(); missing.setCatalog([a]); missing.setActive(true); await tick(); assert.equal(missing.getSnapshot().bottom, null); missing.dispose();
});
test('deactivation/account loss retires both windows and late reads without transfer/detail authority', async () => {
  for (const invalidate of [false, true]) {
    let current = true; const pending = [], move = new Move({ isCurrent: () => current, read: () => { const result = deferred(); pending.push(result); return result.promise; } });
    move.start(); move.setCatalog([a, b]); move.setActive(true);
    if (invalidate) { current = false; move.invalidate(); } else move.setActive(false);
    pending.forEach(result => result.resolve(page())); await tick();
    assert.equal(move.getSnapshot().topWindow.rows.length, 0); assert.equal(move.getSnapshot().bottomWindow.rows.length, 0);
    assert.equal(Object.hasOwn(move, 'onMove'), false); move.dispose();
  }
});
test('opposite windows retain independent paging/errors and search, with no mixed action certification', async () => {
  const requests = []; let topCalls = 0;
  const move = new Move({ isCurrent: () => true, read: async request => {
    requests.push(request);
    if (request.apparatus === a.id && ++topCalls === 1) return page('one', { total: 2, next_cursor: 'next' });
    if (request.apparatus === a.id && topCalls === 2) return page('two', { offset: 1, total: 2 });
    if (request.apparatus === a.id) throw new Error('top failed');
    return page('bottom');
  } });
  move.start(); move.setCatalog([a, b]); move.setActive(true); await tick();
  await move.topWindow.next(); assert.equal(move.getSnapshot().topWindow.rows.length, 2); assert.equal(move.getSnapshot().bottomWindow.rows.length, 1);
  assert.equal(requests.at(-1).cursor, 'next'); await move.reload();
  assert.equal(move.getSnapshot().topWindow.error, 'top failed'); assert.equal(move.getSnapshot().topWindow.loaded, true); assert.equal(move.getSnapshot().topWindow.rows.length, 2);
  assert.equal(move.getSnapshot().bottomWindow.error, null);
  move.setQuery(' Film '); await Promise.all([move.topWindow.reload(), move.bottomWindow.reload()]); assert.equal(requests.at(-1).search, 'Film'); move.dispose();
});
test('changing only Move target invalidates old membership rather than reusing the old request', async () => {
  const requests = [], pending = [], controller = new window.AdminWorkMapController({ isCurrent: () => true, request: { view: 'move', apparatus: a.id, target: b.id },
    read: request => { requests.push(request); const result = deferred(); pending.push(result); return result.promise; } });
  controller.start(); controller.configure({ view: 'move', apparatus: a.id, target: c.id });
  pending[0].resolve(page('old')); await tick(); assert.equal(controller.getSnapshot().rows.length, 0);
  pending[1].resolve(page('new')); await tick(); assert.equal(controller.getSnapshot().rows[0].id, 'new'); assert.equal(requests[1].target, c.id); controller.dispose();
});
const nodes = tree => tree && typeof tree === 'object' ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];
test('Move picker headers reuse the shared transfer header with the apparatus icon and pane callback', () => {
  const component = load('admin/AdminWorkMapMove.ios.tsx', { '@expo/ui': { ListItem: 'ListItem' }, '@expo/ui/swift-ui': {}, '@expo/ui/swift-ui/modifiers': {},
    'react-native': { ActivityIndicator: 'ActivityIndicator', View: 'View' }, 'react-native-reanimated': { useSharedValue: value => ({ value }) },
    '../components/BaseHost': { BaseHost: 'BaseHost' }, './adminWorkMapMoveModel': model,
    '../shared/transfer': { TwoPaneTransfer: 'Split', TransferPickerHeader: 'Header', TransferMessage: 'MoveEmpty', TransferDropZone: 'DropZone' } }).AdminWorkMapMove;
  let picked = 0; const pane = id => ({ id, name: `Pechat ${id}`, rows: [], loaded: true, onPick: () => picked++ });
  const split = nodes(component({ panes: [pane('top'), pane('bottom')] })).find(row => row.type === 'Split'), header = split.props.bottomHeader;
  assert.equal(header.type, 'Header'); assert.equal(header.props.testID, 'admin-move-bottom-picker'); assert.equal(header.props.title, 'Pechat bottom');
  assert.deepEqual(header.props.icon, { ios: 'gearshape.2', android: 'precision_manufacturing' }); header.props.onPress(); assert.equal(picked, 1);
});
for (const platform of ['ios', 'android']) test(`${platform} Move panes bind the shared drop zone to selection, drag, move, refresh and pagination`, async () => {
  const calls = [], native = { Button: 'Button', HStack: 'HStack', Spacer: 'Spacer', Text: 'NativeText', IconButton: 'IconButton', RNHostView: 'RNHostView' },
    modifiers = new Proxy({}, { get: (_target, key) => value => ({ key, value }) });
  const component = load(`admin/AdminWorkMapMove.${platform}.tsx`, { '@expo/ui': { ListItem: 'ListItem' },
    [`@expo/ui/${platform === 'ios' ? 'swift-ui' : 'jetpack-compose'}`]: native,
    [`@expo/ui/${platform === 'ios' ? 'swift-ui' : 'jetpack-compose'}/modifiers`]: modifiers, 'expo-symbols': { SymbolView: 'SymbolView' },
    react: { isValidElement: value => !!value && typeof value === 'object' && !!value.type }, 'react-native': { ActivityIndicator: 'ActivityIndicator', View: 'View', Text: 'NativeText', StyleSheet: { create: value => value } },
    'react-native-reanimated': { useSharedValue: value => ({ value }) }, '../components/BaseHost': { BaseHost: 'BaseHost' },
    '../components/useBaseTheme': { useBaseTheme: () => ({ colors: {} }) },
    '../components/WorkerIconButton': { WorkerIconButton: 'WorkerIconButton' },
    '../components/WorkerQueueConnectionProgress': { WorkerQueueConnectionProgress: 'WorkerProgress' },
    '../components/WorkerSheetButton': { WorkerSheetButton: 'WorkerSheetButton' }, './adminWorkMapMoveModel': model,
    '../shared/transfer': { TwoPaneTransfer: 'Split', TransferPickerHeader: 'Header', TransferMessage: 'MoveEmpty', TransferDropZone: 'DropZone' } }).AdminWorkMapMove;
  const selected = new Set(['o']), row = { id: 'o', position: '1', code: '17', title: 'Film', supporting: 'Ana' };
  const pane = { id: 'top', name: 'Pechat A', rows: [row], zone: a, selectedIds: selected,
    loading: false, loaded: true, error: null, hasMore: true, empty: 'empty', retryLabel: 'retry', moreLabel: 'more',
    onRefresh: async () => calls.push('refresh'), onMore: async () => calls.push('more'), onPick: () => calls.push('pick'),
    isItemDisabled: item => item.id === 'locked', canMoveTo: (item, target, source) => target !== source, dragItems: item => [item],
    onToggleSelect: id => calls.push(['toggle', id]), onMove: (rows, from, to) => calls.push(['move', rows.map(item => item.id), from.name, to.name]),
    batchLabel: count => `${count} ta buyurtma` };
  const bottom = { ...pane, id: 'bottom', name: 'Pechat B', zone: b }, tree = component({ loading: false, error: null, empty: '', retryLabel: 'retry', onRetry() {}, panes: [pane, bottom] });
  const split = nodes(tree).find(item => item.type === 'Split'); assert.equal(split.props.topHeader.props.title, pane.name); assert.equal(split.props.bottomHeader.props.title, bottom.name);
  const wrapped = split.props.topBody, body = props => nodes(wrapped.type(props)), zone = body(wrapped.props).find(item => item.type === 'DropZone');
  assert.equal(zone.props.zone, a); assert.equal(zone.props.items, pane.rows); assert.equal(zone.props.itemId(row), 'o'); assert.equal(zone.props.selectedIds, selected);
  assert.deepEqual(zone.props.row(row), { code: '17', title: 'Film', subtitle: 'Ana' }); assert.equal(zone.props.empty, 'empty');
  assert.equal(zone.props.sameZone(a, { ...a }), true); assert.equal(zone.props.sameZone(a, b), false);
  assert.equal(zone.props.isItemDisabled({ id: 'locked' }, a), true); assert.equal(zone.props.canMoveTo(row, b, a), true); assert.equal(zone.props.batchLabel(2), '2 ta buyurtma');
  zone.props.onToggleSelect('o', a); zone.props.onMove([row], a, b);
  await zone.props.onRefresh(); zone.props.onEndReached(); split.props.topHeader.props.onPress(); await tick();
  assert.deepEqual(calls, [['toggle', 'o'], ['move', ['o'], 'Pechat A', 'Pechat B'], 'refresh', 'more', 'pick']);
  const failed = body({ pane: { ...pane, rows: [], loading: true, error: 'failed', hasMore: false } });
  assert.equal(failed.find(item => item.type === 'DropZone').props.onEndReached, undefined);
  const error = failed.find(item => platform === 'ios' ? item.type === 'HStack' : item.props.testID === 'admin-move-top-retry');
  assert.ok(error.props.children.some(value => value?.type === 'NativeText' && value.props.children === 'failed'));
  error.props.children.find(value => value?.type === (platform === 'ios' ? 'Button' : 'WorkerIconButton')).props.onPress(); await tick();
  assert.equal(calls.at(-1), 'refresh');
  assert.equal(body({ pane: { ...pane, rows: [], loaded: false, loading: true } }).some(item => item.type === 'DropZone'), false, 'an unloaded pane stays blank');
});

test('iOS Move picker retains source order, selected state and exact choice callbacks', () => {
  const native = { Text: 'NativeText', VStack: 'VStack' }, calls = [];
  const View = load('admin/AdminWorkMapMovePicker.ios.tsx', { '@expo/ui': { ListItem: 'ListItem' },
    '@expo/ui/swift-ui': native,
    '@expo/ui/swift-ui/modifiers': { font: x => x, background: x => ({ background: x }), accessibilityAddTraits: x => ({ traits: x }) },
    '../components/BaseHost': { BaseHost: 'BaseHost' }, '../components/useBaseTheme': { useBaseTheme: () => ({ colors: { primaryContainer: 'selected' } }) },
  }).AdminWorkMapMovePicker;
  const rows = [{ selection: model.adminWorkMapMoveUnassigned, key: 'unassigned', name: 'Tanlanmagan', selected: false },
    { selection: a, key: 'apparatus:a', name: 'Pechat A', selected: true }];
  const tree = nodes(View({ title: 'Select', rows, onChoose: value => calls.push(value) }));
  assert.deepEqual(tree.filter(node => node.type === 'ListItem').map(node => node.props.children), ['Tanlanmagan', 'Pechat A']);
  const selected = tree.find(node => node.props.testID === 'admin-move-picker-apparatus:a'); selected.props.onPress();
  assert.deepEqual(calls, [a]); assert.ok(selected.props.modifiers.some(x => x.background === 'selected'));
});
test('disposing active Move cannot trigger another window read through a subscriber', async () => {
  let sends = 0, attempted = false; const move = new Move({ isCurrent: () => true, read: async () => { sends++; return page(); } });
  move.start(); move.setCatalog([a, b]); move.setActive(true); await tick(); const before = sends;
  move.subscribe(() => { if (!attempted) { attempted = true; void move.reload(); } }); move.dispose(); await tick();
  assert.equal(attempted, true); assert.equal(sends, before);
});

const print = (id, name, stations = 8) => ({ id, name, operation: 'print', technology: 'rotogravure', lifecycle_state: 'active', color_stations: stations,
  min_web_width_mm: null, max_web_width_mm: null });
const pa = print(a.id, 'Pechat A'), pb = print(b.id, 'Pechat B'), pc = { ...print(c.id, 'Rezka'), operation: 'cut', technology: 'cutting' };
const node = (apparatus, group = '', assigned = '') => ({ kind: 'apparatus', apparatus_id: apparatus, alternative_group_id: group,
  alternative_assigned_apparatus_id: assigned, alternative_assigned_title: assigned ? 'Assigned' : '' });
const order = (id, nodesList, extra = {}) => ({ map: { id, roll_count: null, width_mm: null, print_val_size_mm: null, nodes: nodesList, ...extra } });

test('Move certifies only settled windows on one revision, re-reads the older window, and keeps one selection', async () => {
  let topReads = 0; const reads = [];
  const snapshot = id => ({ maps: [order(id, [node(a.id)])], queue_states: { [a.id]: { [id]: 'paused' } },
    queue_action_controls: { [b.id]: { [id]: { interaction: { mode: 'requeued_ready' } } } } });
  const move = new Move({ isCurrent: () => true, read: async request => {
    reads.push(request.apparatus);
    if (request.apparatus === a.id) { topReads++; return page('top-order', { revision: topReads === 1 ? 4 : 5, snapshot: snapshot('top-order') }); }
    return page('bottom-order', { revision: 5, snapshot: snapshot('bottom-order') });
  } });
  move.start(); move.setCatalog([pa, pb]); move.setActive(true); await tick(); await tick(); await tick();
  assert.equal(topReads, 2, 'only the older top window is re-read'); assert.equal(reads.filter(id => id === b.id).length, 1);
  const authority = move.authority(); assert.ok(authority);
  assert.deepEqual([...authority.orders.keys()].sort(), ['bottom-order', 'top-order']);
  assert.equal(authority.queueState('top-order', a.id), 'paused'); assert.equal(authority.queueState('top-order', b.id), 'pending');
  assert.equal(authority.interactionMode('bottom-order', b.id), 'requeued_ready');
  move.toggle('x'); move.toggle('y'); move.toggle('x'); assert.deepEqual([...move.getSnapshot().selected], ['y']);
  move.forget(['y']); assert.equal(move.getSnapshot().selected.size, 0);
  const release = move.begin(); assert.equal(typeof release, 'function'); assert.equal(move.begin(), null); release(); release();
  const again = move.begin(); assert.equal(typeof again, 'function'); again();
  move.toggle('z'); assert.equal(move.choose(move.picker('top'), model.adminWorkMapMoveUnassigned), true);
  assert.equal(move.getSnapshot().selected.size, 0, 'a new pair clears the selection'); move.dispose();
});

test('Move never certifies a mixed revision and stops re-reading after three tries', async () => {
  let topReads = 0;
  const move = new Move({ isCurrent: () => true, read: async request => request.apparatus === a.id
    ? (topReads++, page('t', { revision: 3 })) : page('u', { revision: 9 }) });
  move.start(); move.setCatalog([pa, pb]); move.setActive(true);
  for (let index = 0; index < 10; index++) await tick();
  assert.equal(topReads, 4); assert.equal(move.authority(), null); move.dispose();
});

test('Move compatibility follows V2 print limits, operations and alternative groups', () => {
  const plain = order('o', [node(a.id)], { roll_count: 6, width_mm: 300 });
  assert.equal(rules.adminWorkMapMoveCanMove(plain, pb, pa), true);
  assert.equal(rules.adminWorkMapMoveCanMove(plain, pa, pa), false, 'the same apparatus is no move');
  assert.equal(rules.adminWorkMapMoveCanMove(plain, pc, pa), false, 'operations must match');
  assert.equal(rules.adminWorkMapMoveCanMove(order('o', [node(b.id)]), pb, pa), false, 'the order must sit on the source');
  assert.equal(rules.adminWorkMapMoveCanMove(order('o', [node(a.id)], { roll_count: 8, width_mm: 300 }), print(b.id, 'B7', 7), pa), false, 'eight rolls need eight stations');
  assert.equal(rules.adminWorkMapMoveCanMove(plain, print(b.id, 'B7', 7), pa), true, 'a smaller press still fits six rolls of 300 mm');
  assert.equal(rules.adminWorkMapMoveCanMove(plain, { ...pb, lifecycle_state: 'retired' }, pa), false);
  const grouped = order('g', [node(a.id, 'g1', a.id), node(b.id, 'g1', a.id)]);
  assert.equal(rules.adminWorkMapMoveCanMove(grouped, pb, pa), true);
  assert.equal(rules.adminWorkMapMoveCanMove(order('g', [node(a.id, 'g1', a.id)]), pb, pa), false, 'the group must offer the target');
  const unassigned = model.adminWorkMapMoveUnassigned, offered = order('u', [node(a.id, 'g2'), node(b.id, 'g2')]);
  assert.equal(rules.adminWorkMapMoveCanMove(offered, pb, unassigned), true); assert.equal(rules.adminWorkMapMoveCanMove(offered, unassigned, pa), false);
  assert.equal(rules.adminWorkMapMoveCanMove(grouped, unassigned, pa), true); assert.equal(rules.adminWorkMapMoveUnassignedCandidate(offered, pa), true);
  assert.equal(rules.adminWorkMapMoveUnassignedCandidate(grouped, pa), false); assert.equal(rules.adminWorkMapMoveUnassignedCandidate(offered, unassigned), false);
  const assigned = rules.adminWorkMapMoveAssignMap(offered.map, pb);
  assert.deepEqual(assigned.nodes.map(item => [item.alternative_assigned_apparatus_id, item.alternative_assigned_title]), [[b.id, 'Pechat B'], [b.id, 'Pechat B']]);
  assert.deepEqual(rules.adminWorkMapMoveReturnMap(grouped.map, pa).nodes.map(item => item.alternative_assigned_apparatus_id), ['', '']);
  assert.equal(rules.adminWorkMapMoveReturnMap(plain.map, pa), null);
  assert.deepEqual(rules.adminWorkMapMoveDragIds('c', ['a', 'b', 'c'], new Set()), ['c']);
  assert.deepEqual(rules.adminWorkMapMoveDragIds('c', ['a', 'b', 'c'], new Set(['b', 'a'])), ['a', 'b', 'c']);
  assert.deepEqual(rules.adminWorkMapMoveDragIds('b', ['a', 'b', 'c'], new Set(['b', 'a'])), ['a', 'b']);
  assert.equal(rules.adminWorkMapMoveRequiresTransfer('paused', ''), true); assert.equal(rules.adminWorkMapMoveRequiresTransfer('pending', 'requeued_waiting'), true);
  assert.equal(rules.adminWorkMapMoveRequiresTransfer('pending', 'fresh_start'), false); assert.equal(rules.adminWorkMapMoveQueueState(' In_Progress '), 'in_progress');
});

const commands = load('admin/adminWorkMapMoveCommands.ts', { './adminWorkMapMoveModel': model, './adminWorkMapMoveRules': rules });
function moveHarness(orders, states = {}, modes = {}, overrides = {}) {
  const events = [], byId = new Map(orders.map(item => [item.map.id, item])); let busy = false;
  const writer = { transfer: async input => { events.push(['transfer', input]); return order(input.order_id, []); },
    moveBatch: async input => { events.push(['batch', input.map_ids, input.from_apparatus, input.to_apparatus]); return input.map_ids.map(id => order(id, [])); },
    saveMap: async map => { events.push(['save', map]); return { map }; }, ...overrides.writer };
  const deps = { begin: () => busy ? null : (busy = true, () => { busy = false; }), isCurrent: () => true, allowed: true,
    authority: () => ({ orders: byId, queueState: id => rules.adminWorkMapMoveQueueState(states[id]), interactionMode: id => modes[id] ?? '' }),
    askReason: async input => { events.push(['reason', input.count, input.from.name, input.to.name]); return 'reason' in overrides ? overrides.reason : 'Aparat buzildi'; },
    notify: (message, tone) => events.push(['notice', tone, message]), text: (key, values) => values ? `${key} ${JSON.stringify(values)}` : key,
    writer: () => writer, settled: ids => events.push(['settled', [...ids]]), refresh: async () => { events.push(['refresh']); }, now: () => 77, ...overrides.deps };
  return { deps, events, run: (ids, from, to) => commands.adminWorkMapMoveOrders(deps, ids, from, to) };
}

test('a move asks a reason for paused orders, transfers them one by one, batches pending ones and settles the selection', async () => {
  const h = moveHarness([order('o1', [node(a.id)]), order('o2', [node(a.id)]), order('o3', [node(a.id)])], { o2: 'paused', o3: 'pending' }, { o3: 'requeued_ready' });
  await h.run(['o1', 'o2', 'o3'], pa, pb);
  assert.deepEqual(h.events, [['reason', 2, 'Pechat A', 'Pechat B'],
    ['transfer', { order_id: 'o2', from_apparatus: a.id, to_apparatus: b.id, reason: 'Aparat buzildi', idempotency_key: 'app-transfer-o2-77-0' }],
    ['transfer', { order_id: 'o3', from_apparatus: a.id, to_apparatus: b.id, reason: 'Aparat buzildi', idempotency_key: 'app-transfer-o3-77-1' }],
    ['batch', ['o1'], a.id, b.id], ['settled', ['o2', 'o3', 'o1']], ['refresh'], ['notice', 'success', 'production.move.success {"count":3}']]);
});

test('a move refuses running orders, incompatible targets, a cancelled reason and a missing authority without writing', async () => {
  let h = moveHarness([order('o1', [node(a.id)])], { o1: 'in_progress' }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.in_progress']]);
  h = moveHarness([order('o1', [node(a.id)])]); await h.run(['o1'], pa, pc);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.invalid_target']]);
  h = moveHarness([order('o1', [node(a.id)])], { o1: 'paused' }, {}, { reason: null }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events, [['reason', 1, 'Pechat A', 'Pechat B']]);
  h = moveHarness([order('o1', [node(a.id)])], {}, {}, { deps: { authority: () => null } }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events, []);
  h = moveHarness([order('o1', [node(a.id)])], {}, {}, { deps: { allowed: false } }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events, []);
  h = moveHarness([order('o1', [node(a.id)])]); await h.run(['gone'], pa, pb);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.invalid_target']], 'an order no longer in the certified panes is refused');
});

test('only one move runs at a time and a changed account drops the result', async () => {
  const gate = deferred(), h = moveHarness([order('o1', [node(a.id)])], {}, {}, { writer: { moveBatch: async input => { await gate.promise; return input.map_ids.map(id => order(id, [])); } } });
  const first = h.run(['o1'], pa, pb); await h.run(['o1'], pa, pb); gate.resolve(); await first;
  assert.deepEqual(h.events.filter(event => event[0] === 'notice').length, 1, 'the second drop was ignored while the first ran');
  let current = true; const late = deferred(), lost = moveHarness([order('o1', [node(a.id)])], {}, {},
    { deps: { isCurrent: () => current }, writer: { moveBatch: async input => { await late.promise; return input.map_ids.map(id => order(id, [])); } } });
  const pending = lost.run(['o1'], pa, pb); current = false; late.resolve(); await pending;
  assert.deepEqual(lost.events, []);
});

test('a failed or incomplete move reports partial progress, the server message or the fallback, then re-reads', async () => {
  let h = moveHarness([order('o1', [node(a.id)]), order('o2', [node(a.id)])], { o2: 'paused' }, {}, { writer: { moveBatch: async () => [] } });
  await h.run(['o1', 'o2'], pa, pb);
  assert.deepEqual(h.events.slice(-3), [['settled', ['o2']], ['notice', 'error', 'production.move.partial {"moved":1,"total":2}'], ['refresh']]);
  const coded = Object.assign(new Error('Server: band'), { code: 'conflict' });
  h = moveHarness([order('o1', [node(a.id)])], {}, {}, { writer: { moveBatch: async () => { throw coded; } } }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events.slice(-2), [['notice', 'error', 'Server: band'], ['refresh']]);
  h = moveHarness([order('o1', [node(a.id)])], {}, {}, { writer: { moveBatch: async () => { throw new TypeError('x'); } } }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events.slice(-2), [['notice', 'error', 'production.move.failed'], ['refresh']]);
  h = moveHarness([order('o1', [node(a.id)])], { o1: 'frozen' }); await h.run(['o1'], pa, pb);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.incomplete'], ['refresh']], 'an order that is neither pending nor paused is never silently skipped');
});

test('Tanlanmagan assigns or returns the alternative group by saving the map', async () => {
  const unassigned = model.adminWorkMapMoveUnassigned;
  let h = moveHarness([order('u', [node(a.id, 'g'), node(b.id, 'g')])]); await h.run(['u'], unassigned, pb);
  assert.deepEqual(h.events[0][1].nodes.map(item => item.alternative_assigned_apparatus_id), [b.id, b.id]);
  assert.deepEqual(h.events.slice(1), [['settled', ['u']], ['notice', 'success', 'production.move.assign_success {"count":1}'], ['refresh']]);
  h = moveHarness([order('u', [node(a.id)])]); await h.run(['u'], unassigned, pb);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.invalid_target']]);
  h = moveHarness([order('r', [node(a.id, 'g', a.id), node(b.id, 'g', a.id)])]); await h.run(['r'], pa, unassigned);
  assert.deepEqual(h.events[0][1].nodes.map(item => item.alternative_assigned_apparatus_id), ['', '']);
  assert.equal(h.events.at(-2)[2], 'production.move.return_success {"count":1}');
  h = moveHarness([order('r', [node(a.id)])]); await h.run(['r'], pa, unassigned);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.not_unassigned']]);
  h = moveHarness([order('r', [node(a.id, 'g', a.id)])], {}, {}, { writer: { saveMap: async () => { throw new TypeError('x'); } } }); await h.run(['r'], pa, unassigned);
  assert.deepEqual(h.events, [['notice', 'error', 'production.move.return_failed'], ['refresh']]);
});
