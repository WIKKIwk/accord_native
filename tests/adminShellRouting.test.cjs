/* global __dirname */
const { adminShellThemeFixture } = require('./support/adminShellTheme.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');
const jsx = { Fragment: 'Fragment', jsx: (type, props, key) => ({ type, props, key }), jsxs: (type, props, key) => ({ type, props, key }) };
function load(file, mocks = {}) {
  const filename = path.resolve(__dirname, '../src', file), mod = new Module(filename, module);
  mod.filename = filename; mod.paths = module.paths;
  mod.require = id => id === 'react/jsx-runtime' ? jsx : Object.hasOwn(mocks, id) ? mocks[id] :
    id === './useAdminShellTheme' ? adminShellThemeFixture(mocks, filename) :
    id === './AdminDrawerPresentationContext' ? { useAdminDrawerPresentation: () => null } : id.startsWith('.') ? {} : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
  return mod.exports;
}
const routes = load('shared/appRoutes.ts'), { appRoutes: r } = routes;
const drawerNavigation = load('admin/adminDrawerNavigation.ts', {
  '../shared/camera/synchronousGuard': load('shared/camera/synchronousGuard.ts'),
  './adminDrawerModel': load('admin/adminDrawerModel.ts'), './adminDrawerNavigationState': load('admin/adminDrawerNavigationState.ts'),
});
const drawerRoot = name => ({ type: 'stack', key: 'root', index: 0, routes: [{ name: 'ios-admin', state: {
  type: 'tab', key: 'tabs', index: 0, routes: [{ name: '(home)', state: { type: 'stack', key: 'home', index: name === 'index' ? 0 : 1,
    routes: name === 'index' ? [{ name: 'index' }] : [{ name: 'index' }, { name }] } }, { name: 'activity' }],
} }] });
const access = load('admin/adminShellAccess.ts', { '../shared/appRoutes': routes });
const session = (role, capabilities, extra = {}) => ({ token: 'token', profile: { role, ref: 'user' }, capabilities, ...extra });
const admin = session('admin', ['admin.access', 'gscale.print']);
const sales = session('sales_manager', ['sales.access']);
const brigader = session('brigader', ['brigader.access']);
const worker = session('aparatchi', ['apparatus.queue.read']);
const prep = session('tayyorlov_masteri', ['preparation.access']);

test('new Roles drawer destination retains its source icon and selection on either native platform', () => {
  for (const platform of ['android', 'ios']) {
    const value = session('admin', ['admin.access', 'role.capability.read']);
    const shell = { session: value, isCurrent: () => true, onLogout() {},
      destination: route => route === r.adminRoles ? `/${platform}-admin/roles` : `/${platform}-admin` };
    const Drawer = load('admin/AdminDrawer.tsx', {
      react: { useMemo: fn => fn(), useEffect() {}, useSyncExternalStore: (_subscribe, get) => get() },
      'react-native': { Platform: { OS: platform } }, 'expo-router': { router: {}, usePathname: () => `/${platform}-admin/roles`, useNavigationContainerRef: () => ({}) },
      '../shared/appRoutes': routes, '../shared/localization': { localizedGetter: key => key },
      '../shared/localization/runtime': { localeController: { locale: 'uz' } },
      '../shared/navigation/RoleDrawer': { RoleDrawer: 'RoleDrawer' }, '../shared/navigation/roleDrawerContext': { useRoleDrawerState: () => ({}) },
      '../shared/navigation/roleDrawerLogout': {}, './adminDrawerNavigation': drawerNavigation,
      './adminHomeSymbols': load('admin/adminHomeSymbols.ts'), './AdminShellContext': { useAdminShell: () => shell },
      './adminDrawerModel': { adminDrawerDestinations: () => [{ routeName: r.adminHome, label: 'Home' },
        { routeName: r.adminRoles, label: 'Roles', materialIcon: 'admin_panel_settings_outlined' }] },
    }).AdminDrawer;
    const tree = Drawer({ children: 'child' }); assert.equal(tree.props.active, r.adminRoles);
    assert.deepEqual(tree.props.items[1].symbol, { ios: 'person.badge.shield.checkmark', android: 'admin_panel_settings' });
  }
});

test('common login resolves the guarded Admin home while separately ported roles retain their targets', () => {
  for (const value of [admin, session('customer', ['catalog.item.read'])]) {
    assert.equal(access.adminShellMayEnter(value), true);
    assert.equal(routes.homeTarget(value, 'ios'), '/ios-admin');
    assert.equal(routes.homeTarget(value, 'android'), '/android-admin');
    assert.equal(routes.homeTarget(value, 'web'), null);
  }
  for (const value of [sales, brigader]) assert.equal(access.adminShellMayEnter(value), false);
  assert.equal(routes.homeTarget(sales, 'ios'), null); assert.equal(routes.homeTarget(sales, 'android'), null);
  assert.equal(routes.homeTarget(brigader, 'ios'), '/ios-brigader'); assert.equal(routes.homeTarget(brigader, 'android'), '/android-brigader');
  assert.equal(routes.homeTarget(worker, 'ios'), '/ios-worker'); assert.equal(routes.homeTarget(worker, 'android'), 'worker');
  assert.equal(routes.homeTarget(prep, 'ios'), '/ios-preparation'); assert.equal(routes.homeTarget(prep, 'android'), '/android-preparation');
  assert.equal(routes.homeTarget(session('supplier', ['supplier.access']), 'ios'), null);
});
test('shell and login reject missing session, unauthorized capabilities and role-specific mismatches', () => {
  for (const value of [null, session('admin', []), session('sales_manager', ['admin.access']), session('brigader', ['admin.access']),
    sales, brigader, session('admin', ['admin.access'], { token: ' ' }), session('admin', ['admin.access'], { profile: { role: 'admin', ref: ' ' } }), worker, prep]) {
    assert.equal(access.adminShellMayEnter(value), false);
  }
  assert.equal(routes.homeTarget(session('sales_manager', ['admin.access']), 'ios'), null);
  assert.equal(routes.homeTarget(session('brigader', ['admin.access']), 'android'), null);
});
test('destination requires shell access, current route permission, explicit integration enablement and platform', () => {
  const enabled = new Set([r.adminHome, r.profile, r.gscaleMode, r.adminProductionMapOrders, r.adminFactoryLocations]), held = new Set(), activityEnabled = new Set([r.adminActivity]);
  for (const platform of ['ios', 'android']) {
    assert.equal(access.adminDestinationPath(admin, r.adminHome, platform, enabled), `/${platform}-admin`);
    assert.equal(access.adminDestinationPath(admin, r.adminFactoryLocations, platform, enabled), null);
    assert.equal(access.adminDestinationPath(session('admin', ['admin.access', 'factory.location.manage']), r.adminFactoryLocations, platform, enabled), `/${platform}-admin/factory-locations`);
    assert.equal(access.adminDestinationPath(worker, r.adminFactoryLocations, platform, enabled), null);
    assert.equal(access.adminDestinationPath(admin, r.profile, platform, held), null);
    assert.equal(access.adminDestinationPath(admin, r.profile, platform, enabled), `/${platform}-admin/profile`);
    assert.equal(access.adminDestinationPath(admin, r.gscaleMode, platform, enabled), `/${platform}-gscale`);
    assert.equal(access.adminDestinationPath(admin, r.adminProductionMapOrders, platform, enabled), `/${platform}-admin/work-map`);
    assert.equal(access.adminDestinationPath(session('customer', ['catalog.item.read', 'production.map.read']), r.adminProductionMapOrders, platform, enabled), `/${platform}-admin/work-map`);
    assert.equal(access.adminDestinationPath(session('customer', ['catalog.item.read']), r.adminProductionMapOrders, platform, enabled), null);
    assert.equal(access.adminDestinationPath(session('admin', ['admin.roles.read']), r.adminProductionMapOrders, platform, enabled), null);
    assert.equal(access.adminDestinationPath(worker, r.adminProductionMapOrders, platform, enabled), null);
    assert.equal(access.adminDestinationPath(worker, r.profile, platform, enabled), null);
    assert.equal(access.adminDestinationPath(sales, r.gscaleMode, platform, enabled), null);
    assert.equal(access.adminDestinationPath(admin, r.adminActivity, platform, enabled), null);
    assert.equal(access.adminDestinationPath(session('admin', ['admin.access', 'admin.activity.read']), r.adminActivity, platform, activityEnabled), `/${platform}-admin/activity`);
  }
  assert.equal(access.adminDestinationPath(admin, r.profile, 'web', enabled), null);
  const token = session('admin', ['admin.access', 'gscale.print'], { token: 'test-mode-token' });
  assert.equal(access.adminDestinationPath(token, r.profile, 'ios', enabled), null);
  assert.equal(access.adminDestinationPath(token, r.gscaleMode, 'android', enabled), null);
  assert.equal(access.adminDestinationPath(token, r.adminProductionMapOrders, 'ios', enabled), null);
  const demo = session('admin', ['admin.access', 'admin.activity.read', 'factory.location.manage'], { token: 'test-mode-token' });
  for (const route of [r.adminHome, r.adminActivity, r.adminFactoryLocations]) {
    assert.equal(access.adminDestinationPath(demo, route, 'ios', new Set([route])), null);
  }
});

test('reviewed management destinations require their own capabilities in addition to Admin admission', () => {
  const cases = [[r.adminSettings, 'admin.settings.read', 'settings'],
    [r.adminAdditionalSettings, 'admin.access', 'additional-settings'],
    [r.adminItemGroupCreate, 'catalog.item_group.manage', 'item-groups']];
  for (const [route, capability, suffix] of cases) {
    const enabled = new Set([route]), account = session('admin', ['admin.access', capability]);
    for (const platform of ['ios', 'android']) {
      assert.equal(access.adminDestinationPath(account, route, platform, enabled), `/${platform}-admin/${suffix}`);
      assert.equal(access.adminDestinationPath(account, route, platform, new Set()), null);
      assert.equal(access.adminDestinationPath(worker, route, platform, enabled), null);
      assert.equal(access.adminDestinationPath({ ...account, token: 'test-mode-token' }, route, platform, enabled), null);
    }
  }
});

test('Android Admin opens the existing warehouse screen with its V2 capabilities and settings dock', () => {
  const allowed = new Set([r.adminWarehouses]);
  for (const capability of ['catalog.item.read', 'catalog.item_group.read', 'raw_material.assign']) {
    const account = session('admin', ['admin.access', capability]);
    assert.equal(access.adminDestinationPath(account, r.adminWarehouses, 'android', allowed), '/android-admin/warehouses');
    assert.equal(access.adminDestinationPath(account, r.adminWarehouses, 'ios', allowed), null);
  }
  assert.equal(access.adminDestinationPath(admin, r.adminWarehouses, 'android', allowed), null);
  const account = session('admin', ['admin.access', 'catalog.item.read']), witness = { generation: 1 };
  const back = () => {}, profile = () => {}, current = () => true;
  let admitted = true;
  const warehouses = load('app/android-admin/warehouses.tsx', {
    'expo-router': { Redirect: 'Redirect' }, '../../admin/AdminBottomBar.android': { AdminBottomBar: 'Dock' },
    '../../admin/AdminWarehouseScreen.android': { AdminWarehouseScreen: 'WarehouseScreen' }, '../../shared/appRoutes': routes,
    '../../brigader/useBrigaderPage': { useBrigaderPage: route => {
      assert.equal(route, r.adminWarehouses);
      return { current, back, profile, shell: { session: account, witness, isCurrent: current, destination: () => admitted ? '/android-admin/warehouses' : null } };
    } },
  }).default;
  const screen = warehouses();
  assert.equal(screen.type, 'WarehouseScreen'); assert.equal(screen.props.scope, 'admin'); assert.equal(screen.props.witness, witness);
  assert.equal(screen.props.isCurrent, current); assert.equal(screen.props.onBack, back); assert.equal(screen.props.onProfile, profile);
  assert.equal(screen.props.footer.props.active, 'settings');
  admitted = false; assert.equal(warehouses().type, 'Redirect');
});

test('Android Factory Map uses the original guarded Admin frame and the existing map flow', () => {
  const component = { type: 'FactoryMapContent', props: {} }, drawerActions = [];
  let shortcut = { title: 'Zavod kartasi' }, focused = true, current = true;
  const frame = load('admin/AdminHomeShortcutRoute.android.tsx', {
    'expo-router': { Redirect: 'Redirect' }, 'react-native': { View: 'View', StyleSheet: { create: value => value } },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 24 }) },
    '../shared/localization': { localizedGetter: () => 'Sections' }, '../shared/navigation/roleDrawerContext': { useRoleDrawer: () => ({ open: () => drawerActions.push('open') }) },
    './useAdminShellTheme': { useAdminShellTheme: () => ({ chromeBackground: 'native' }) },
    './useAdminHomeShortcutRoute': { useAdminHomeShortcutRoute: route => {
      assert.equal(route, r.adminFactoryMap);
      return { shortcut, current, canInteract: () => focused, locale: 'uz' };
    } },
    './AdminBottomBar.android': { AdminBottomBar: 'AdminBottomBar' },
    './AdminTopBar.android': { AdminScreenHeader: 'AdminScreenHeader' }, './AdminShellBodyFrame': { AdminShellBodyFrame: 'BodyFrame' },
    './AdminShellProfileAction': { AdminShellProfileAction: 'AdminProfileAction' }, './AdminShellNoticeProvider': { useAdminShellNotice: () => ({ topNotice: null }) },
  }).AdminHomeShortcutRoute;
  const props = { route: r.adminFactoryMap, drawer: true, children: component };
  const tree = frame(props);
  const [header, , body, footer] = tree.props.children;
  assert.equal(header.type, 'AdminScreenHeader');
  assert.equal(header.props.navigation.icon, 'menu'); assert.equal(header.props.title, 'Zavod kartasi');
  assert.equal(body.type, 'BodyFrame'); assert.equal(body.props.children, component);
  assert.equal(footer.props.children.type, 'AdminBottomBar'); assert.equal(footer.props.children.props.active, 'home');
  header.props.navigation.onPress(); focused = false; header.props.navigation.onPress();
  assert.deepEqual(drawerActions, ['open']);
  shortcut = undefined; assert.equal(frame(props).type, 'Redirect');
  current = false; assert.equal(frame(props), null);

  const route = load('app/android-admin/factory-map.tsx', {
    '../../shared/appRoutes': routes, 'react-native': { View: 'View' },
    '../../admin/AdminHomeShortcutRoute': { AdminHomeShortcutRoute: 'Shortcut' },
    '../../admin/AdminLoadingIndicator.android': { AdminLoadingIndicator: 'Loading' },
    '../../components/BaseHost.android': { BaseHost: 'Host' },
    '../../brigader/BrigaderFactoryMapContent': { BrigaderFactoryMapContent: 'FactoryMapContent' },
  }).default;
  const screen = route();
  assert.equal(screen.props.route, r.adminFactoryMap);
  assert.equal(screen.props.children.type, 'FactoryMapContent');
  assert.equal(screen.props.children.props.embedded, true);
});

test('Android Quick Orders and Open Order mount the original workflows behind their shortcut gates', () => {
  let active = true, allowed = true, routeName;
  const mocks = {
    'expo-router': { Redirect: 'Redirect' }, 'react-native': { View: 'View' }, 'react-native-reanimated': { useSharedValue: value => ({ value }) },
    '../../admin/useAdminHomeShortcutRoute': { useAdminHomeShortcutRoute: route => { routeName = route; return { current: active, shortcut: allowed ? {} : null }; } },
    '../../admin/AdminLoadingIndicator.android': { AdminLoadingIndicator: 'Loading' }, '../../components/BaseHost.android': { BaseHost: 'Host' },
    '../../brigader/BrigaderCalculate': { BrigaderCalculate: 'Calculate' },
    '../../brigader/BrigaderCalculateOrdersContent': { BrigaderCalculateOrdersContent: 'SavedOrders' },
    '../../shared/orders/OrdersList': { OrdersList: 'OrdersList' }, '../../shared/appRoutes': routes,
  };
  const quick = load('app/android-admin/calculate-orders.tsx', mocks).default;
  const calculate = load('app/android-admin/calculate.tsx', mocks).default;
  const saved = quick(); assert.equal(routeName, r.adminCalculateOrders); assert.equal(saved.type, 'SavedOrders');
  const rows = [{ id: 'saved-id' }], rendered = [], props = { rows, bottomPadding: 250, empty: { type: 'Empty' }, renderRow: value => rendered.push(value) };
  const templateList = saved.props.renderList(props), list = templateList.type(templateList.props);
  assert.equal(list.type, 'OrdersList'); assert.equal(list.props.rows, rows); assert.equal(list.props.rowKey(rows[0]), 'saved-id');
  list.props.renderRow(rows[0]); assert.deepEqual(rendered, rows);
  assert.equal(calculate().type, 'Calculate'); assert.equal(routeName, r.adminCalculate);
  allowed = false; assert.equal(quick().type, 'Redirect'); assert.equal(calculate().type, 'Redirect');
  active = false; assert.equal(quick(), null); assert.equal(calculate(), null);
});

test('session hook captures once and rejects stale loads, inactive and unauthorized sessions', async () => {
  async function run(result, { reset = false, unmount = false, active = true } = {}) {
    const updates = []; let effect, resetHook, resolve, unregistered = false, unobserved = false;
    const auth = { loadSession: () => new Promise(value => { resolve = value; }), activeSessionToken: () => active ? 'token' : null,
      captureSessionWitness: value => ({ session: value, generation: 1 }), isSessionWitnessCurrent: value => !!value && active,
      subscribeSessionWitness: () => () => { unobserved = true; }, registerSessionResetHook: fn => { resetHook = fn; return () => { unregistered = true; }; } };
    const hook = load('admin/useAdminShellSession.ts', { react: { useState: initial => [initial, value => updates.push(value)], useEffect: fn => { effect = fn; } },
      '../auth': auth, './adminShellAccess': access });
    assert.equal(hook.useAdminShellSession(), undefined);
    const cleanup = effect(); if (reset) await resetHook(); if (unmount) cleanup(); resolve(result); await new Promise(done => setImmediate(done));
    if (!unmount) cleanup(); assert.equal(unregistered, true); assert.equal(unobserved, true); return updates;
  }
  assert.deepEqual(await run(admin), [{ session: admin, witness: { session: admin, generation: 1 } }]);
  assert.deepEqual(await run(admin, { reset: true }), [undefined]);
  assert.deepEqual(await run(admin, { unmount: true }), []);
  assert.deepEqual(await run(admin, { active: false }), [null]);
  assert.deepEqual(await run(worker), [null]);
});
test('a witness transition invalidates the old shell and never recaptures the stale operation', async () => {
  let effect, listener, valid = true, captures = 0; const updates = [];
  const witness = { session: admin, generation: 1 };
  const auth = { loadSession: async () => admin, activeSessionToken: () => 'token', captureSessionWitness: () => { captures++; return witness; },
    isSessionWitnessCurrent: value => value === witness && valid, subscribeSessionWitness: fn => { listener = fn; return () => {}; },
    registerSessionResetHook: () => () => {} };
  const hook = load('admin/useAdminShellSession.ts', { react: { useState: initial => [initial, value => updates.push(value)], useEffect: fn => { effect = fn; } },
    '../auth': auth, './adminShellAccess': access });
  hook.useAdminShellSession(); const cleanup = effect(); await new Promise(done => setImmediate(done));
  assert.equal(captures, 1); assert.equal(updates[0].witness, witness); valid = false; listener();
  assert.equal(updates.at(-1), undefined); valid = true; listener(); assert.equal(captures, 1); cleanup();
});
function layout(platform, value, active = true, os = platform, pathname = '/ios-admin') {
  const Trigger = Object.assign(function Trigger() {}, { Icon: 'NativeTabs.Icon', Label: 'NativeTabs.Label', Badge: 'NativeTabs.Badge' });
  const tabs = Object.assign(function NativeTabs() {}, { Trigger });
  const admission = value == null ? value : { session: value, witness: { session: value } };
  const mocks = { react: { useCallback: fn => fn, useSyncExternalStore: (_subscribe, get) => get() },
    'expo-router': { Redirect: 'Redirect', Stack: 'Stack', usePathname: () => pathname }, '../shared/navigation/RoleTabs.ios': require('./support/roleNavigation.cjs').tabs(tabs),
    'react-native': { ActivityIndicator: 'ActivityIndicator', Platform: { OS: os }, View: 'View' },
    '../auth': { isSessionWitnessCurrent: () => active, logout: async () => {}, sessionWitnessVersion: () => 1, subscribeSessionWitness: () => () => {} },
    '../components/WorkerSecurity': { WorkerSecurityProvider: 'WorkerSecurityProvider' }, '../shared/appRoutes': routes,
    '../brigader/BrigaderCalculateStore': { BrigaderCalculateStoreProvider: 'CalculateStoreProvider' },
    '../brigader/BrigaderFlowProvider': { BrigaderFlowProvider: 'PrivateFlowProvider' },
    '../brigader/BrigaderFeatureContext': { AdminFeatureChromeContext: { Provider: 'AdminFeatureChrome' } },
    '../components/useBaseTheme': { useBaseTheme: () => ({ colors: { surfaceContainerHigh: 'chrome', primary: 'tint', onSurfaceVariant: 'muted' } }) },
    '../shared/chat/useChatUnreadCount': { useChatUnreadCount: () => 2 }, './adminDockModel': { adminDockChatDestination: { label: 'Chat' } },
    '../shared/localization': { localizedGetter: key => key }, '../shared/localization/runtime': { localeController: { locale: 'en', addListener() {} } },
    './AdminDrawer': { AdminDrawer: 'AdminDrawer' }, './AdminTypography.android': { AdminTypographyProvider: 'AdminTypographyProvider' }, './AdminTestTokenNotice': { AdminTestTokenNotice: 'AdminTestTokenNotice' },
    './AdminShellContext': { AdminShellProvider: 'AdminShellProvider', useAdminShell: () => ({ activityBinding: null, destination: route => route === r.chat && value?.profile.role === 'admin' ? '/ios-admin/chat' : null }) }, './AdminOwnedNavigationContext': { AdminOwnedNavigationProvider: 'AdminOwnedNavigationProvider' },
    './adminShellAccess': access, './useAdminShellSession': { useAdminShellSession: () => admission } };
  const outer = load(`admin/AdminLayout.${platform}.tsx`, mocks).AdminLayout();
  const gate = platform === 'android' ? outer.props.children : outer;
  return gate.type(gate.props);
}
test('iOS native Home/Activity roots stay stable while genuine pushed Users/owned pages hide the system bar for their own dock', () => {
  const find = (node, predicate) => { if (!node || typeof node !== 'object') return null; if (predicate(node)) return node;
    const children = [node.props?.children].flat(Infinity); for (const child of children) { const found = find(child, predicate); if (found) return found; } return null; };
  for (const pathname of ['/ios-admin', '/ios-admin/users', '/ios-admin/owned/17', '/ios-admin/settings', '/ios-admin/activity']) {
    const tree = layout('ios', admin, true, 'ios', pathname), owner = find(tree, node => node.type === 'AdminOwnedNavigationProvider');
    assert.ok(owner); assert.equal(owner.props.providers, undefined, 'no dummy source-primary provider is injected');
    const tabsOwner = find(tree, node => typeof node.type === 'function' && node.type.name === 'AdminTabs'), sharedTabs = tabsOwner.type(), tabs = sharedTabs.type(sharedTabs.props);
    assert.equal(tabs.props.hidden, pathname === '/ios-admin/users' || pathname.startsWith('/ios-admin/owned/'));
    assert.deepEqual(tabs.props.children.map(child => child.props.name), ['(home)', 'activity', 'chat']);
    assert.equal(tabs.props.backgroundColor, undefined); assert.equal(tabs.props.tintColor, undefined);
    assert.equal(tabs.props.children[2].props.hidden, false);
  }
});
for (const platform of ['ios', 'android']) {
  test(`${platform} layout denies unauthorized direct route, inactive account and wrong platform`, () => {
    assert.equal(layout(platform, null).type, 'Redirect'); assert.equal(layout(platform, worker).type, 'Redirect');
    assert.equal(layout(platform, admin, false).type, 'View');
    assert.equal(layout(platform, admin, true, platform === 'ios' ? 'android' : 'ios').type, 'Redirect');
    assert.equal(layout(platform, undefined).type, 'View');
    assert.equal(layout(platform, admin).type, 'WorkerSecurityProvider');
  });
  test(`${platform} test token shows an explicit no-network notice rather than a redirect loop or writable screen`, () => {
    const token = session('admin', ['admin.access'], { token: 'test-mode-token' });
    assert.equal(layout(platform, token).type, 'AdminTestTokenNotice');
  });
}
for (const platform of ['ios', 'android']) test(`${platform} profile requires witness and enabled route and reuses shared Profile without direct logout`, () => {
  for (const [current, destination, allowed] of [[true, null, false], [false, '/profile', false], [true, '/profile', true]]) {
    const react = { useSyncExternalStore: (_s, get) => get(), useCallback: fn => fn, useState: initial => [initial, () => {}], useEffect() {} };
    const native = { Platform: { OS: platform }, View: 'View', Pressable: 'Pressable', PlatformColor: value => value,
      StyleSheet: { create: value => value }, BackHandler: { addEventListener: () => ({ remove() {} }) } };
    const mocks = { react, 'expo-router': { Redirect: 'Redirect', Stack: { Screen: 'Stack.Screen' }, router: { canGoBack: () => false, replace() {}, back() {} } },
      'expo-symbols': { SymbolView: 'SymbolView' }, '@expo/ui/jetpack-compose': { useMaterialColors: () => ({ surfaceContainerLow: 'bg' }) },
      'react-native': native, 'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ top: 0 }) },
      '../shared/profile/ProfileScreen': { ProfileScreen: 'ProfileScreen' }, '../shared/appRoutes': routes,
      '../shared/localization': { localizedGetter: key => key }, '../shared/localization/runtime': { localeController: { locale: 'en', addListener() {} } },
      '../shared/navigation/RoleHeader.android': { RoleHeader: 'RoleHeader' }, './adminActivityBackLabel': { adminActivityBackLabel: () => 'Back' },
      '../components/useBaseTheme': { useBaseTheme: () => ({ colors: { surfaceContainerHigh: 'bg' } }) }, './AdminProfileHeader.android': { AdminProfileHeader: 'AdminProfileHeader' },
      './AdminShellBodyFrame': require('./adminShellFrameViewSupport.cjs').frameModule(),
      './AdminBottomBar.android': { AdminBottomBar: 'AdminBottomBar' },
      './AdminShellContext': { useAdminShell: () => ({ session: admin, isCurrent: () => current, destination: () => destination, onLogout() {} }) } };
    const tree = load(`admin/AdminProfileRoute.${platform}.tsx`, mocks).AdminProfileRoute();
    if (!allowed) { assert.equal(tree.type, current ? 'Redirect' : 'View'); continue; }
    function find(node) { if (!node || typeof node !== 'object') return null; if (Array.isArray(node)) return node.map(find).find(Boolean);
      if (node.type === 'ProfileScreen') return node; return find(node.props?.children); }
    const profile = find(tree); assert.ok(profile); assert.equal(profile.props.showDirectLogout, false); assert.equal(profile.props.onDailyWork, undefined);
    assert.equal(profile.props.isCurrent(), true); assert.equal(profile.props.settingsDisabled, true); assert.equal(profile.props.settingsUnavailableMessage, undefined);
  }
});
test('home route resolves on child return or unmount and never pushes a held destination', async () => {
  let focus, cleanup, path = '/ios-gscale', pushes = [];
  const hook = load('admin/useAdminRouteReturn.ts', { react: { useCallback: fn => fn, useEffect: fn => { cleanup = fn(); }, useRef: value => ({ current: value }) },
    'expo-router': { router: { push: value => pushes.push(value) }, useFocusEffect: fn => { focus = fn; fn(); } },
    'react-native': { Platform: { OS: 'ios' } }, './AdminShellContext': { useAdminShell: () => ({ isCurrent: () => true, destination: () => path }) } });
  const open = hook.useAdminRouteReturn(); let completed = false;
  const pending = open(r.gscaleMode).then(() => { completed = true; }); await Promise.resolve();
  assert.equal(completed, false); assert.deepEqual(pushes, ['/ios-gscale']); focus(); await pending; assert.equal(completed, true);
  path = null; await open(r.profile); assert.deepEqual(pushes, ['/ios-gscale']);
  path = '/ios-gscale'; const next = open(r.gscaleMode); cleanup(); await next;
});

test('drawer shows only reviewed destinations, delays navigation/logout and rechecks current session', () => {
  const originalSetTimeout = global.setTimeout, originalClearTimeout = global.clearTimeout;
  const scheduled = [], calls = []; let current = true, path = '/ios-gscale', cleanup;
  global.setTimeout = (callback, delay) => { const timer = { callback, delay }; scheduled.push(timer); return timer; };
  global.clearTimeout = timer => { timer.cancelled = true; };
  try {
    const drawerModel = { adminDrawerDestinations: () => [
      { routeName: r.adminHome, label: 'Home' }, { routeName: r.gscaleMode, label: 'Scale', push: true }, { routeName: r.adminActivity, label: 'Activity' }] };
    const shell = { session: admin, isCurrent: () => current, destination: route => route === r.gscaleMode ? path : null, onLogout: () => calls.push('logout') };
    const Drawer = load('admin/AdminDrawer.tsx', { react: { useMemo: fn => fn(), useEffect: fn => { cleanup = fn(); },
      useSyncExternalStore: (_subscribe, get) => get() }, 'expo-router': { router: { push: value => calls.push(['push', value]) }, usePathname: () => '/ios-admin', useNavigationContainerRef: () => ({ getRootState: () => drawerRoot('index') }) },
      'react-native': { Platform: { OS: 'ios' } }, '../shared/appRoutes': routes,
      '../shared/localization': { localizedGetter: key => key }, '../shared/localization/runtime': { localeController: { locale: 'en', addListener() {} } },
      '../shared/navigation/RoleDrawer': { RoleDrawer: 'RoleDrawer' }, '../shared/navigation/roleDrawerContext': { useRoleDrawerState: () => ({}) },
      '../shared/navigation/roleDrawerLogout': { confirmRoleDrawerLogout: callback => { calls.push('prompt'); callback(); } },
      './adminDrawerModel': drawerModel, './adminDrawerNavigation': drawerNavigation, './adminHomeSymbols': { adminHomeSymbol: () => ({ ios: 'x', android: 'x' }) }, './AdminShellContext': { useAdminShell: () => shell } }).AdminDrawer;
    const tree = Drawer({ children: 'child' }); assert.deepEqual(tree.props.items.map(item => item.id), [r.adminHome, r.gscaleMode]);
    tree.props.onSelect(r.gscaleMode); assert.equal(scheduled.at(-1).delay, 220); path = null; scheduled.at(-1).callback(); assert.deepEqual(calls, []);
    tree.props.onSelect('logout'); assert.equal(scheduled.at(-1).delay, 120); scheduled.at(-1).callback(); assert.deepEqual(calls, ['prompt', 'logout']);
    tree.props.onSelect('logout'); current = false; scheduled.at(-1).callback(); assert.deepEqual(calls, ['prompt', 'logout']);
    cleanup();
  } finally { global.setTimeout = originalSetTimeout; global.clearTimeout = originalClearTimeout; }
});

test('a witness version change creates a fresh admission gate instead of recapturing a stale one', () => {
  let version = 2;
  const mocks = { react: { useCallback: fn => fn, useSyncExternalStore: (_subscribe, get) => get() },
    'expo-router': { Redirect: 'Redirect', Stack: 'Stack' }, 'react-native': { ActivityIndicator: 'ActivityIndicator', Platform: { OS: 'android' }, View: 'View' },
    '../auth': { sessionWitnessVersion: () => version, subscribeSessionWitness: () => () => {}, isSessionWitnessCurrent: () => true, logout: async () => {} },
    '../components/WorkerSecurity': { WorkerSecurityProvider: 'WorkerSecurityProvider' }, './AdminDrawer': { AdminDrawer: 'AdminDrawer' },
    './AdminTypography.android': { AdminTypographyProvider: 'AdminTypographyProvider' }, './AdminTestTokenNotice': { AdminTestTokenNotice: 'AdminTestTokenNotice' }, './AdminShellContext': { AdminShellProvider: 'AdminShellProvider' },
    './adminShellAccess': access, './useAdminShellSession': { useAdminShellSession: () => undefined }, '../shared/appRoutes': routes };
  const Layout = load('admin/AdminLayout.android.tsx', mocks).AdminLayout;
  const before = Layout(); version++; const after = Layout(); assert.equal(before.type, 'AdminTypographyProvider'); assert.equal(after.type, 'AdminTypographyProvider'); assert.notEqual(before.props.children.key, after.props.children.key);
});
test('test token notice is explicit in all supported languages and has no action or backend dependency', () => {
  let locale = 'uz'; const mocks = { react: { useSyncExternalStore: (_subscribe, get) => get() },
    'react-native': { View: 'View', Text: 'Text', StyleSheet: { create: value => value } },
    '../shared/localization/runtime': { localeController: { get locale() { return locale; }, addListener() {} } } };
  const notice = load('admin/AdminTestTokenNotice.tsx', mocks);
  for (const language of ['uz', 'en', 'ru', 'ur']) {
    locale = language; const tree = notice.AdminTestTokenNotice();
    assert.equal(tree.type, 'View'); assert.equal(tree.props.children.type, 'Text');
    assert.equal(tree.props.children.props.children, notice.adminTestTokenNotice(language));
    assert.equal(tree.props.children.props.onPress, undefined);
  }
});

test('shell binds the original witness and enables only reviewed permitted destinations', () => {
  let valid = true; const witness = {}, cleanups = [];
  const react = { createContext: () => ({ Provider: 'Provider' }), useCallback: fn => fn, useMemo: fn => fn(), useEffect: fn => cleanups.push(fn()) };
  class Store { constructor(summary, activity) { this.summary = summary; this.activity = activity; } clear() {} }
  const mocks = { react, '../auth': { isSessionWitnessCurrent: candidate => candidate === witness && valid },
    '../sessionReadScope': { sessionReadScope: value => JSON.stringify([value.baseUrl, value.profile.role, value.profile.ref, value.capabilities]) },
    '../shared/appRoutes': routes, './adminActivityReader': { adminActivityReader: () => async () => [] },
    './adminHomeSummaryReader': { adminHomeSummaryReader: () => async () => ({}) }, './adminShellAccess': access, './adminStore': { AdminStore: Store },
    './adminActivityBinding': { createAdminActivityBinding: (session, witness) => ({ session, witness }) } };
  const Provider = load('admin/AdminShellContext.tsx', mocks).AdminShellProvider;
  const account = { ...admin, capabilities: [...admin.capabilities, 'admin.activity.read', 'factory.location.manage'], baseUrl: 'https://server.example' },
    result = Provider({ session: account, witness, onLogout() {}, children: 'home' });
  const shell = result.props.value;
  assert.equal(shell.witness, witness); assert.equal(shell.activityBinding.session, account); assert.equal(shell.activityBinding.witness, witness);
  assert.equal(shell.destination(r.adminHome, 'ios'), '/ios-admin');
  assert.equal(shell.destination(r.adminHome, 'android'), '/android-admin');
  assert.equal(shell.destination(r.profile, 'ios'), '/ios-admin/profile'); assert.equal(shell.destination(r.profile, 'android'), '/android-admin/profile');
  assert.equal(shell.destination(r.adminProductionMapOrders, 'ios'), '/ios-admin/work-map');
  assert.equal(shell.destination(r.adminProductionMapOrders, 'android'), '/android-admin/work-map');
  assert.equal(shell.destination(r.gscaleMode, 'ios'), null);
  assert.equal(shell.destination(r.adminActivity, 'ios'), '/ios-admin/activity');
  assert.equal(shell.destination(r.adminFactoryLocations, 'android'), '/android-admin/factory-locations');
  valid = false; assert.equal(shell.destination(r.profile, 'ios'), null); assert.equal(shell.destination(r.adminProductionMapOrders, 'ios'), null);
  assert.equal(shell.destination(r.adminActivity, 'ios'), null); assert.equal(shell.destination(r.adminFactoryLocations, 'android'), null);
  valid = true; const demo = Provider({ session: { ...account, token: 'test-mode-token' }, witness, onLogout() {}, children: 'notice' }).props.value;
  assert.equal(demo.destination(r.profile, 'ios'), null); assert.equal(demo.destination(r.adminProductionMapOrders, 'ios'), null); cleanups.filter(fn => typeof fn === 'function').forEach(fn => fn());
});

test('both actual Admin entry routes mount the existing guarded native layout', () => {
  for (const platform of ['ios', 'android']) {
    const actualLayout = () => layout(platform, admin);
    const route = load(`app/${platform}-admin/_layout.tsx`, { '../../admin/AdminLayout': { AdminLayout: actualLayout } });
    assert.equal(route.default, actualLayout);
    assert.equal(route.default().type, 'WorkerSecurityProvider');
  }
});

test('Admin drawer returns to existing Home, marks Factory locations and retires delayed native callbacks', () => {
  const originalSetTimeout = global.setTimeout, originalClearTimeout = global.clearTimeout;
  const scheduled = [], calls = []; let current = true, cleanup;
  global.setTimeout = (callback, delay) => { const timer = { callback, delay }; scheduled.push(timer); return timer; };
  global.clearTimeout = timer => { timer.cancelled = true; };
  try {
    const account = { ...admin, capabilities: [...admin.capabilities, 'factory.location.manage'] };
    const enabled = new Set([r.adminHome, r.adminFactoryLocations]);
    const shell = { session: account, isCurrent: () => current, onLogout() {},
      destination: (route, platform) => current ? access.adminDestinationPath(account, route, platform, enabled) : null };
    const Drawer = load('admin/AdminDrawer.tsx', {
      react: { useMemo: fn => fn(), useEffect: fn => { cleanup = fn(); }, useSyncExternalStore: (_subscribe, get) => get() },
      'expo-router': { router: { push: value => calls.push(['push', value]), dismissTo: value => calls.push(['dismissTo', value]) },
        usePathname: () => '/ios-admin/factory-locations', useNavigationContainerRef: () => ({ getRootState: () => drawerRoot('factory-locations') }) }, 'react-native': { Platform: { OS: 'ios' } }, '../shared/appRoutes': routes,
      '../shared/localization': { localizedGetter: key => key }, '../shared/localization/runtime': { localeController: { locale: 'uz', addListener() {} } },
      '../shared/navigation/RoleDrawer': { RoleDrawer: 'RoleDrawer' }, '../shared/navigation/roleDrawerContext': { useRoleDrawerState: () => ({}) },
      '../shared/navigation/roleDrawerLogout': { confirmRoleDrawerLogout() {} }, './adminHomeSymbols': load('admin/adminHomeSymbols.ts'),
      './adminDrawerModel': { adminDrawerDestinations: () => [
        { routeName: r.adminHome, label: 'Home', materialIcon: 'home_outlined' },
        { routeName: r.adminFactoryLocations, label: 'Factory', materialIcon: 'add_location_alt_outlined' },
        { routeName: r.adminSettings, label: 'Held', materialIcon: 'settings_outlined' },
      ] }, './adminDrawerNavigation': drawerNavigation, './AdminShellContext': { useAdminShell: () => shell },
    }).AdminDrawer;
    const tree = Drawer({ children: 'child' });
    assert.equal(tree.props.active, r.adminFactoryLocations);
    assert.deepEqual(tree.props.items.map(item => item.id), [r.adminHome, r.adminFactoryLocations]);
    assert.deepEqual(tree.props.items[1].symbol, { ios: 'mappin.and.ellipse', android: 'add_location_alt' });
    tree.props.onSelect(r.adminHome); assert.equal(scheduled.at(-1).delay, 220); scheduled.at(-1).callback();
    assert.deepEqual(calls, [['dismissTo', '/ios-admin']]);
    const countSelected = scheduled.length; tree.props.onSelect(r.adminFactoryLocations); assert.equal(scheduled.length, countSelected);
    tree.props.onSelect(r.adminHome); const old = scheduled.at(-1); cleanup(); old.callback();
    assert.equal(calls.length, 1); assert.equal(old.cancelled, true);
    const count = scheduled.length; tree.props.onSelect(r.adminHome); assert.equal(scheduled.length, count);
  } finally { global.setTimeout = originalSetTimeout; global.clearTimeout = originalClearTimeout; }
});

test('Admin drawer opens the real Profile route after its delay only while the witness remains current', () => {
  const originalSetTimeout = global.setTimeout, originalClearTimeout = global.clearTimeout; let timer, current = true; const calls = [];
  global.setTimeout = (fn, ms) => { timer = { fn, ms }; return timer; }; global.clearTimeout = () => {};
  try {
    const shell = { session: admin, isCurrent: () => current, destination: route => current && route === r.profile ? '/ios-admin/profile' : null, onLogout() {} };
    const Drawer = load('admin/AdminDrawer.tsx', { react: { useMemo: fn => fn(), useEffect: fn => fn(),
      useSyncExternalStore: (_subscribe, get) => get() }, 'expo-router': { router: { push: path => calls.push(path) }, usePathname: () => '/ios-admin', useNavigationContainerRef: () => ({ getRootState: () => drawerRoot('index') }) },
      'react-native': { Platform: { OS: 'ios' } }, '../shared/appRoutes': routes,
      '../shared/localization': { localizedGetter: key => key }, '../shared/localization/runtime': { localeController: { locale: 'en', addListener() {} } },
      '../shared/navigation/RoleDrawer': { RoleDrawer: 'RoleDrawer' }, '../shared/navigation/roleDrawerContext': { useRoleDrawerState: () => ({}) },
      '../shared/navigation/roleDrawerLogout': { confirmRoleDrawerLogout() {} },
      './adminDrawerModel': { adminDrawerDestinations: () => [{ routeName: r.adminHome, label: 'Home' }, { routeName: r.profile, label: 'Profile', push: true }] }, './adminDrawerNavigation': drawerNavigation,
      './adminHomeSymbols': { adminHomeSymbol: () => ({ ios: 'x', android: 'x' }) },
      './AdminShellContext': { useAdminShell: () => shell } }).AdminDrawer;
    const tree = Drawer({ children: 'child' }); assert.deepEqual(tree.props.items.map(item => item.id), [r.adminHome, r.profile]);
    tree.props.onSelect(r.profile); assert.equal(timer.ms, 220); timer.fn(); assert.deepEqual(calls, ['/ios-admin/profile']);
    tree.props.onSelect(r.profile); current = false; timer.fn(); assert.deepEqual(calls, ['/ios-admin/profile']);
  } finally { global.setTimeout = originalSetTimeout; global.clearTimeout = originalClearTimeout; }
});
