const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

function loadComponent(relativePath, mocks) {
  const filename = path.resolve(__dirname, '..', relativePath);
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = module.paths;
  loaded.require = id => id in mocks ? mocks[id] : require(id);
  loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, filename);
  return loaded.exports;
}

function fixture() {
  const hooks = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = initial;
      return [hooks[index], value => { hooks[index] = value; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = { current: initial };
      return hooks[index];
    },
    useEffect() {},
  };
  const alerts = [];
  const security = {
    hasPin: true, biometric: false, canUseBiometric: false, attempts: [],
    async removePin() {
      this.attempts.push('remove');
      this.hasPin = false;
    },
    async setBiometric(enabled) { this.biometric = enabled; },
  };
  const { usePinSetupCore } = loadComponent('src/components/usePinSetupCore.ts', {
    react,
    'react-native': { Alert: { alert: (...args) => alerts.push(args) } },
    './WorkerSecurity': { useWorkerSecurity: () => security },
  });
  const field = { set() {} };
  const ui = {};
  for (const name of ['Button', 'Group', 'HStack', 'Image', 'List', 'NavigationStack', 'Picker', 'SecureField', 'Section', 'Spacer', 'Text', 'Toggle', 'Toolbar', 'ToolbarItem']) {
    ui[name] = function () {};
    ui[name].displayName = name;
  }
  ui.Toolbar.Content = function () {};
  ui.Toolbar.Content.displayName = 'Toolbar.Content';
  const jsxRuntime = {
    Fragment: Symbol('Fragment'),
    jsx: (type, props) => ({ type, props }),
    jsxs: (type, props) => ({ type, props }),
  };
  const modifiers = new Proxy({}, { get: (_, name) => value => ({ name, value }) });
  const sheetModule = loadComponent('src/shared/sheets/ToolbarSheet.ios.tsx', {
    'react/jsx-runtime': jsxRuntime, '@expo/ui/swift-ui': ui, '@expo/ui/swift-ui/modifiers': modifiers,
  });
  let closed = 0;
  const { ProfileSettings } = loadComponent('src/components/ProfileSettings.ios.tsx', {
    '../shared/sheets/ToolbarSheet': sheetModule,
    react,
    'react/jsx-runtime': jsxRuntime,
    'react-native': { Alert: { alert: (...args) => alerts.push(args) } },
    '@expo/ui/swift-ui': ui,
    '@expo/ui/swift-ui/modifiers': modifiers,
    'expo-constants': { __esModule: true, default: { expoConfig: { version: '1' } } },
    '../appAppearance': { isAppearancePreference: () => true },
    './AppSettings': { useAppSettings: () => ({ appearance: 'system', setAppearance: async () => {} }) },
    './AppUpdateProvider': { useAppUpdate: () => () => {} },
    './usePinSetup.ios': { usePinSetup: () => usePinSetupCore(field, field, field) },
  });
  const render = (props = {}) => {
    cursor = 0;
    const content = ProfileSettings({ onClose: () => { closed++; }, onLogout: () => {}, ...props });
    assert.equal(content.type, sheetModule.ToolbarSheet.Content);
    return content.type(content.props);
  };
  return { render, security, alerts, closed: () => closed };
}

function find(node, predicate) {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  const children = node.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

function byName(tree, name, label) {
  const result = find(tree, node => node.type?.displayName === name && (label === undefined || node.props?.label === label));
  assert.ok(result, `${name} ${label ?? ''} was not found`);
  return result;
}

test('removing the PIN does not require the previous PIN', async () => {
  const app = fixture();
  byName(app.render(), 'Button', 'PIN kodni olib tashlash').props.onPress();
  await new Promise(setImmediate);
  assert.equal(app.closed(), 0);
  assert.equal(app.security.hasPin, false);
  assert.deepEqual(app.security.attempts, ['remove']);
});

test('Done closes settings during PIN setup without removing the existing PIN', async () => {
  const app = fixture();
  byName(app.render(), 'Button', 'PIN kodni o‘zgartirish').props.onPress();
  byName(app.render(), 'Button', 'Tayyor').props.onPress();
  await new Promise(setImmediate);
  assert.equal(app.closed(), 1);
  assert.equal(app.security.hasPin, true);
  assert.deepEqual(app.security.attempts, []);
});

test('profile puts its inline title and Done in the native toolbar above the scrolling settings list', () => {
  const app = fixture();
  const tree = app.render({ translate: key => key === 'profileSettingsTitle' ? 'Profil sozlamalari' : key });
  assert.equal(tree.type.displayName, 'Group');
  assert.deepEqual(tree.props.modifiers, [
    { name: 'presentationDetents', value: ['large'] }, { name: 'presentationDragIndicator', value: 'visible' },
    { name: 'interactiveDismissDisabled', value: false },
  ]);
  const navigation = tree.props.children;
  assert.equal(navigation.type.displayName, 'NavigationStack');
  const toolbar = navigation.props.children;
  assert.equal(toolbar.type.displayName, 'Toolbar');
  assert.deepEqual(toolbar.props.modifiers, [
    { name: 'navigationTitle', value: 'Profil sozlamalari' }, { name: 'navigationBarTitleDisplayMode', value: 'inline' },
  ]);
  const [list, actions] = toolbar.props.children;
  assert.equal(list.type.displayName, 'List');
  assert.equal(find(list, node => node.props?.systemImage === 'checkmark'), null);
  assert.equal(actions.type.displayName, 'Toolbar.Content');
  const item = actions.props.children;
  assert.equal(item.type.displayName, 'ToolbarItem');
  assert.equal(item.props.placement, 'topBarTrailing');
  const done = byName(item, 'Button', 'Tayyor');
  assert.equal(done.props.systemImage, 'checkmark');
  done.props.onPress();
  assert.equal(app.closed(), 1);
});

test('PIN, biometric and switch-PIN writes block both the checkmark and swipe dismissal', async () => {
  const app = fixture();
  function assertDismissDisabled(expected, props) {
    const tree = app.render(props);
    assert.equal(tree.props.modifiers.find(mod => mod.name === 'interactiveDismissDisabled')?.value, expected);
    const done = byName(tree, 'Button', 'Tayyor');
    assert.equal(done.props.modifiers.find(mod => mod.name === 'disabled')?.value, expected);
  }
  assertDismissDisabled(false);
  assertDismissDisabled(true, { switchPinBusy: true });
  assertDismissDisabled(false);
  byName(app.render(), 'Toggle').props.onIsOnChange(true);
  assertDismissDisabled(true);
  await new Promise(setImmediate);
  assertDismissDisabled(false);
  byName(app.render(), 'Button', 'PIN kodni olib tashlash').props.onPress();
  assertDismissDisabled(true);
  await new Promise(setImmediate);
  assertDismissDisabled(false);
});
