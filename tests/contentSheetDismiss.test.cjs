/* global __dirname */
// A programmatic close plays the native dismissal before the owner removes the sheet.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const jsx = { Fragment: 'Fragment', jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
function load(file, mocks) {
  const filename = path.resolve(__dirname, '../src', file), mod = new Module(filename, module);
  mod.filename = filename; mod.paths = module.paths;
  mod.require = id => id === 'react/jsx-runtime' ? jsx : Object.hasOwn(mocks, id) ? mocks[id] : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
  return mod.exports;
}
const nodes = tree => tree && typeof tree === 'object' ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];
function hooks() {
  const refs = [], effects = [], states = [];
  return { refs, effects, states, react: {
    useRef: value => { const ref = { current: value }; refs.push(ref); return ref; }, useCallback: fn => fn,
    useEffect: effect => effects.push(effect), useImperativeHandle: () => {},
    useState: value => { const slot = [value, next => { slot[0] = next; }]; states.push(slot); return slot; },
  } };
}
const common = { './contentSheetContext': { ContentSheetCloseContext: { Provider: 'CloseProvider' } },
  'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) } };

test('Android hides the sheet natively before closing, once, for a request or the in-sheet close', async () => {
  const h = hooks(); let closed = 0;
  const { ContentSheet } = load('shared/sheets/ContentSheet.android.tsx', { ...common, react: h.react,
    '@expo/ui/jetpack-compose': { Host: 'Host', ModalBottomSheet: 'ModalBottomSheet', RNHostView: 'RNHostView' },
    'react-native': { ScrollView: 'ScrollView', View: 'View', useWindowDimensions: () => ({ width: 400, height: 800 }) },
    '../../components/useBaseTheme': { useBaseTheme: () => ({ colors: {} }) } });
  const tree = ContentSheet({ children: 'body', onClose: () => closed++, dismissible: true, dismissRequested: true });
  let release; h.refs[0].current = { hide: () => new Promise(resolve => { release = resolve; }) };
  h.effects.forEach(effect => effect());
  assert.equal(closed, 0, 'the sheet is still animating'); release(); await Promise.resolve(); await Promise.resolve();
  assert.equal(closed, 1);
  nodes(tree).find(node => node.type === 'CloseProvider').props.value(); await Promise.resolve();
  nodes(tree).find(node => node.type === 'ModalBottomSheet').props.onDismissRequest();
  assert.equal(closed, 1, 'later close paths cannot close twice');
});

test('iOS dismissal request un-presents the native sheet and closes after its dismiss callback', () => {
  const h = hooks(); let closed = 0, started = 0;
  const { ContentSheet } = load('shared/sheets/ContentSheet.ios.tsx', { ...common, react: h.react,
    '@expo/ui/swift-ui': { BottomSheet: 'BottomSheet', Group: 'Group', Host: 'Host', RNHostView: 'RNHostView' },
    '@expo/ui/swift-ui/modifiers': new Proxy({}, { get: () => () => ({}) }),
    'react-native': { PlatformColor: name => name, ScrollView: Object.assign(() => null, { Context: null }), View: 'View', VirtualizedList: {},
      useWindowDimensions: () => ({ width: 390, height: 844 }) },
    '../../components/useBaseTheme': { useBaseTheme: () => ({ mode: 'dark', direction: 'leftToRight', colors: {} }) } });
  const tree = ContentSheet({ children: 'body', onClose: () => closed++, onDismissStart: () => started++, dismissRequested: true });
  h.effects.forEach(effect => effect());
  assert.equal(h.states[0][0], false, 'presentation turns off and SwiftUI animates the dismissal'); assert.equal(started, 1); assert.equal(closed, 0);
  const sheet = nodes(tree).find(node => node.type === 'BottomSheet'); sheet.props.onDismiss(); sheet.props.onDismiss();
  assert.equal(closed, 1);
});
