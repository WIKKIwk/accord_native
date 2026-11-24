const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const { loadNativePressability, touch } = require('./support/nativePressability.cjs');

function fixture() {
  const background = function Background() {};
  background.Content = 'Background.Content';
  const overlay = Object.assign(function Overlay() {}, { Content: 'Overlay.Content' });
  const ui = { Overlay: overlay, RNHostView: 'RNHostView', Spacer: 'Spacer', ListItem: 'ListItem', Text: 'Text', Background: background, HStack: 'HStack', Rectangle: 'Rectangle', VStack: 'VStack' };
  const modifiers = new Proxy({}, { get: (_, name) => (...args) => ({ name, args }) });
  const mocks = {
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    '@expo/ui': ui,
    '@expo/ui/swift-ui': ui,
    '@expo/ui/swift-ui/modifiers': modifiers,
    'react-native': { PlatformColor: (...semantic) => ({ semantic }), View: 'View', Pressable: 'Pressable', StyleSheet: { absoluteFill: { position: 'absolute' } } },
    '../../components/useWorkerColors': { useWorkerColors: () => ({ field: 'field', muted: 'muted' }) },
    '../../components/useWorkerOrderText': { useWorkerOrderText: () => ({ p: key => key === 'worker.actions' ? 'Amallar' : key }) },
    '../../components/WorkerOrderThumbnail': { WorkerOrderThumbnail: 'Thumbnail' },
  };
  const filename = path.resolve(__dirname, '../src/shared/orders/OrderListItem.ios.tsx');
  const module = new Module(filename);
  module.filename = filename;
  module.paths = require.main.paths;
  module.require = id => Object.hasOwn(mocks, id) ? mocks[id] : require(id);
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, filename);
  const props = { session: {}, orderId: '1', imageId: '', imageActive: true, headline: 'Buyurtma', supportingText: 'Mijoz', onPress() {} };
  return { ui, render: overrides => module.exports.OrderListItem({ ...props, ...overrides }) };
}

function find(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) { const match = find(item, predicate); if (match) return match; }
    return null;
  }
  if (predicate(node)) return node;
  return find(node.props?.children, predicate) || find(node.props?.supportingText, predicate);
}

test('iOS status rows keep their labels and native colors without a background override', () => {
  const { ui, render } = fixture();
  const neutral = render({});
  assert.equal(neutral.type, ui.ListItem);
  assert.equal(find(neutral, node => node.props?.children === 'Mijoz').type, ui.Text);

  const queue = render({ cardTone: 'paused', statusText: 'To‘xtatilgan', statusDetail: 'Mijoz' });
  assert.equal(queue.type, ui.ListItem);
  assert.ok(find(queue, node => node.props?.children === 'To‘xtatilgan'));
  const dot = find(queue, node => node.props?.children === '●');
  assert.deepEqual(dot.props.modifiers.find(modifier => modifier.name === 'foregroundStyle').args[0], { semantic: ['systemOrange'] });

  assert.ok(find(render({ cardTone: 'history_partial' }), node => node.props?.children === 'Qisman'));
  assert.ok(find(render({ cardTone: 'history_completed' }), node => node.props?.children === 'Tugallangan'));
  assert.equal(render({ cardTone: 'paused', statusText: '' }).type, ui.ListItem);
});

test('iOS unlabeled status rows use translucent native colors and keep their actions', () => {
  const { ui, render } = fixture();
  const tones = {
    in_progress: 'systemGreen', completed: 'systemGreen', waiting_next_stage: 'systemBlue',
    paused: 'systemOrange', frozen: 'systemRed', issue: 'systemRed',
  };
  for (const [cardTone, color] of Object.entries(tones)) {
    const onPress = () => {}, onLongPress = () => {};
    const tree = render({ cardTone, onPress, onLongPress });
    assert.equal(tree.type, ui.Background);
    assert.ok(tree.props.modifiers.some(modifier => modifier.name === 'listRowInsets'));
    const target = find(tree, node => node.type === 'Pressable');
    assert.ok(target, 'the interactive row needs a press target');
    assert.equal(target.props.onPress, onPress);
    assert.equal(target.props.onLongPress, onLongPress);
    const rectangle = find(tree, node => node.type === ui.Rectangle);
    assert.deepEqual(rectangle.props.modifiers.find(modifier => modifier.name === 'foregroundStyle').args[0], { semantic: [color] });
    assert.ok(rectangle.props.modifiers.some(modifier => modifier.name === 'opacity' && modifier.args[0] < 1));
  }

  for (const cardTone of ['print_preflight', 'print_preflight_passed']) {
    const tree = render({ cardTone });
    const rectangle = find(tree, node => node.type === ui.Rectangle);
    const gradient = rectangle.props.modifiers.find(modifier => modifier.name === 'foregroundStyle').args[0];
    assert.equal(gradient.type, 'linearGradient');
    assert.ok(gradient.colors.every(color => Array.isArray(color.semantic)));
  }
});

test('iOS order row dispatches only actions on hold, only details on tap, and neither while scrolling', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { ui, render } = fixture();
  const calls = [];
  const props = {
    headline: 'Order 12', cardTone: 'in_progress', statusText: 'Ish jarayonida', statusDetail: 'Mijoz',
    onPress: () => calls.push('detail'), onLongPress: () => calls.push('actions'),
  };
  const tree = render(props);
  assert.equal(find(tree, node => node.type === ui.ListItem || node.type === 'Button'), null);
  const overlay = find(tree, node => node.type === ui.Overlay.Content);
  assert.ok(overlay);
  assert.equal(find(tree, node => node.type === 'View').props.pointerEvents, 'none');
  assert.equal(overlay.props.children.type, ui.RNHostView);
  assert.ok(!overlay.props.children.props.matchContents, 'the touch host must fill the row');
  const target = overlay.props.children.props.children;
  assert.equal(target.type, 'Pressable');
  assert.equal(target.props.accessibilityRole, 'button');
  assert.equal(target.props.accessibilityLabel, 'Order 12, Mijoz, Ish jarayonida');
  assert.deepEqual(target.props.accessibilityActions, [{ name: 'longpress', label: 'Amallar' }]);

  const Pressability = loadNativePressability();
  const press = new Pressability(target.props);
  t.after(() => press.reset());
  const events = press.getEventHandlers();
  events.onResponderGrant(touch());
  t.mock.timers.tick(499);
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1);
  assert.deepEqual(calls, ['actions']);
  t.mock.timers.tick(700);
  events.onResponderRelease(touch());
  assert.deepEqual(calls, ['actions']);

  events.onResponderGrant(touch());
  t.mock.timers.tick(100);
  events.onResponderRelease(touch());
  assert.deepEqual(calls, ['actions', 'detail']);
  events.onResponderGrant(touch());
  t.mock.timers.tick(100);
  events.onResponderMove(touch(22, 130));
  events.onResponderTerminate(touch());
  t.mock.timers.tick(600);
  assert.deepEqual(calls, ['actions', 'detail']);

  target.props.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } });
  target.props.onAccessibilityTap();
  assert.deepEqual(calls, ['actions', 'detail', 'actions', 'detail']);
  const tapOnly = render({ ...props, onLongPress: undefined });
  assert.equal(tapOnly.type, ui.ListItem);
  assert.equal(tapOnly.props.onPress, props.onPress);
  assert.equal(find(tapOnly, node => node.type === 'Pressable'), null);
});

test('explicit worker labels keep every queue tone neutral with a small native status dot and original gestures', () => {
  const { ui, render } = fixture();
  for (const [cardTone, color] of Object.entries({ neutral: 'secondaryLabel', in_progress: 'systemGreen', paused: 'systemOrange', frozen: 'systemRed',
    print_preflight: 'systemPurple', print_preflight_passed: 'systemGreen', waiting_next_stage: 'systemBlue', history_partial: 'systemOrange', history_completed: 'systemGreen' })) {
    const onPress = () => {}, onLongPress = () => {}, label = `localized:${cardTone}`;
    const tree = render({ cardTone, statusText: label, statusDetail: 'Mijoz', onPress, onLongPress });
    assert.equal(tree.type, ui.Overlay); assert.equal(find(tree, node => node.type === ui.Rectangle), null);
    assert.ok(find(tree, node => node.props?.children === label)); assert.ok(find(tree, node => node.props?.children === 'Mijoz'));
    const dot = find(tree, node => node.props?.children === '●');
    assert.deepEqual(dot.props.modifiers.find(modifier => modifier.name === 'foregroundStyle').args[0], { semantic: [color] });
    assert.equal(find(tree, node => node.type === 'Pressable').props.onPress, onPress);
    assert.equal(find(tree, node => node.type === 'Pressable').props.onLongPress, onLongPress);
  }
});
