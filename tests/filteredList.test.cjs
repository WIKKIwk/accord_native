const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const React = require('react');
const { jsx } = require('react/jsx-runtime');
const ts = require('typescript');

function load(file, mocks = {}) {
  const filename = path.resolve(__dirname, '../src', file);
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = module.paths;
  mod.require = id => Object.hasOwn(mocks, id) ? mocks[id] : require(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, filename);
  return mod.exports;
}

function find(tree, type) {
  for (const node of React.Children.toArray(tree)) {
    if (!React.isValidElement(node)) continue;
    if (node.type === type) return node;
    const match = find(node.props.children, type);
    if (match) return match;
  }
}

const filterTypes = load('shared/lists/filteredListTypes.ts');
const workspaceTypes = load('shared/orders/ordersWorkspaceTypes.ts');
function Picker() {}
Picker.Item = 'PickerOption';
function DropdownFilter() {}
const { ListFilterPicker } = load('shared/lists/ListFilterPicker.tsx', {
  '@expo/ui': { Column: 'Column', Picker, Row: 'Row', Spacer: 'Spacer', Text: 'Text' },
  './filteredListTypes': filterTypes,
});

function loadFilteredList(platform) {
  let headerSize;
  const native = {
    '@expo/ui': { Row: 'Row' },
    '@expo/ui/swift-ui': { Button: 'Button', Menu: 'Menu', Section: 'Section' },
    '@expo/ui/jetpack-compose': { Host: 'Host', Text: 'Title', useMaterialColors: () => ({ surface: '#fff' }) },
    '@expo/ui/jetpack-compose/modifiers': { padding: () => 'padding' },
    '@expo/ui/swift-ui/modifiers': { buttonStyle: () => 'borderless' },
    react: { ...React, useState: initial => [headerSize ?? initial, value => { headerSize = value; }] },
    'react-native': { View: 'View' },
    'react-native-reanimated': { useSharedValue: initial => ({ value: initial, set(value) { this.value = value; } }) },
    '../filters/DropdownFilter.android': { DropdownFilter },
    '../orders/OrdersHeader': { OrdersHeader: 'OrdersHeader' },
    '../orders/OrdersList': { OrdersList: 'OrdersList' },
    '../orders/OrdersWorkspace': { OrdersWorkspace: 'OrdersWorkspace' },
    '../orders/ordersWorkspaceTypes': workspaceTypes,
    './ListFilterPicker': { ListFilterPicker },
    './filteredListTypes': filterTypes,
  };
  return load(`shared/lists/FilteredList.${platform}.tsx`, native).FilteredList;
}

const choices = [{ value: 'open', label: 'Ochiq' }, { value: 'done', label: 'Yopilgan' }];
function filterControl(page, platform) {
  if (platform === 'android') {
    const filter = find(page, DropdownFilter);
    return { selected: filter.props.selectedLabel, change: filter.props.onChange, enabled: filter.props.enabled };
  }
  const filter = find(page, ListFilterPicker);
  const picker = find(filter.type(filter.props), Picker);
  return { selected: picker.props.selectedValue, change: picker.props.onValueChange, enabled: picker.props.enabled };
}

for (const platform of ['ios', 'android']) {
  test(`${platform}: a tabless list wires title, search, filter and refresh to the caller`, async () => {
    const FilteredList = loadFilteredList(platform);
    let status = 'open', search = '', refreshes = 0;
    const data = [{ id: 'pending', status: 'open' }, { id: 'finished', status: 'done' }];
    const render = () => FilteredList({
      session: {}, title: 'Vazifalar', search, onSearchChange: value => { search = value; },
      onBack() {}, filters: [{ id: 'status', label: 'Holat', value: status, options: choices, onChange: value => { status = value; } }],
      onRefresh: async () => { refreshes++; },
      renderRows: ({ tabId, active }) => {
        assert.equal(tabId, '');
        assert.equal(active, true);
        return data.filter(row => row.status === status).map(row => jsx('Result', { children: row.id }, row.id));
      },
    });
    let workspace = render();
    const header = platform === 'android' ? find(workspace.props.header, 'OrdersHeader') : workspace;
    const title = platform === 'android' ? find(workspace.props.header, 'Title').props.children : workspace.props.title;
    assert.equal(title, 'Vazifalar');
    assert.equal(header.props.onMenu, undefined);
    assert.equal(typeof header.props.onBack, 'function');
    assert.deepEqual(workspace.props.tabs, []);
    if (platform === 'android') assert.equal(workspace.props.showTabs, false);

    const tabPicker = jsx('TabPicker', {});
    let page = workspace.props.children('', undefined, tabPicker);
    assert.equal(find(page, ListFilterPicker)?.props.leading, undefined);
    assert.equal(find(page, 'Result').props.children, 'pending');
    let filter = filterControl(page, platform);
    assert.equal(filter.selected, platform === 'ios' ? 'open' : 'Ochiq');
    filter.change('unknown');
    assert.equal(status, 'open');
    filter.change('done');
    header.props.onSearchChange('film');
    workspace = render();
    page = workspace.props.children('');
    filter = filterControl(page, platform);
    assert.equal(find(page, 'Result').props.children, 'finished');
    assert.equal(filter.selected, platform === 'ios' ? 'done' : 'Yopilgan');
    assert.equal((platform === 'android' ? find(workspace.props.header, 'OrdersHeader') : workspace).props.search, 'film');
    await page.props.onRefresh();
    assert.equal(refreshes, 1);
  });

  test(`${platform}: a virtualized page receives the native filter, refresh and focus state`, () => {
    const FilteredList = loadFilteredList(platform);
    const refresh = async () => {};
    const workspace = FilteredList({
      session: {}, search: '', onSearchChange() {}, onMenu() {}, onRefresh: refresh, screenActive: false,
      tabs: { items: [{ id: 'work', name: 'Ish' }], selectedId: 'work', onSelect() {} },
      filters: [{ id: 'status', label: 'Holat', value: 'open', options: choices, onChange() {} }],
      renderList: ({ tabId, layout, filters }) => jsx('VirtualList', { tabId, ...layout, children: filters }),
    });
    const page = workspace.props.children('work', {}, jsx('TabPicker', {}));
    assert.equal(page.type, 'VirtualList');
    assert.equal(page.props.tabId, 'work');
    assert.equal(page.props.active, false);
    assert.equal(page.props.onRefresh, refresh);
    assert.equal(filterControl(page, platform).enabled, true);
  });

  test(`${platform}: tab selection stays coordinated with filters and row rendering`, () => {
    const FilteredList = loadFilteredList(platform);
    const selected = [];
    const props = {
      session: {}, search: '', onSearchChange() {}, onMenu() {}, onRefresh: async () => {},
      tabs: { items: [{ id: 'print', name: 'Bosma' }, { id: 'completed', name: 'Tugallangan' }],
        selectedId: 'completed', onSelect: id => selected.push(id), label: 'Apparat' },
      filters: [{ id: 'status', label: 'Holat', value: 'waiting', options: choices, enabled: false, onChange: id => selected.push(id) }],
      renderRows: page => [jsx('Result', page, page.tabId)],
    };
    let workspace = FilteredList(props);
    assert.equal(workspace.props.selected, 'completed');
    workspace.props.onSelect('print');
    const gesture = {};
    const tabPicker = jsx('TabPicker', {});
    const page = workspace.props.children('completed', gesture, tabPicker);
    assert.deepEqual(find(page, 'Result').props, { tabId: 'completed', active: true });
    const filter = filterControl(page, platform);
    assert.equal(filter.enabled, false);
    filter.change('open');
    assert.deepEqual(selected, ['print']);

    if (platform === 'ios') {
      assert.equal(find(page, ListFilterPicker).props.leading, tabPicker);
      assert.equal(workspace.props.tabPickerLabel, 'Apparat');
      const noFilters = FilteredList({ ...props, filters: [] }).props.children('completed', undefined, tabPicker);
      assert.ok(find(noFilters, 'TabPicker'));
    } else {
      assert.equal(workspace.props.showTabs, true);
      assert.equal(page.props.pagerGesture, gesture);
      assert.equal(page.props.topInset, 118);
      assert.equal(page.props.passthrough(find(page, DropdownFilter)), true);
      assert.equal(page.props.passthrough(find(page, 'Result')), false);
      assert.equal(find(workspace.props.children('print'), 'Result').props.active, false);
      workspace.props.header.props.onLayout({ nativeEvent: { layout: { height: 96 } } });
      workspace = FilteredList(props);
      const resized = workspace.props.children('completed');
      assert.equal(resized.props.topInset, 144);
      assert.equal(resized.props.collapsibleHeaderInset, 96);
    }
  });
}

test('worker limit control retains allowed sizes and forwards the numeric limit including unlimited', () => {
  const workerQueueLimit = load('workerQueueLimit.ts', { 'expo-secure-store': {}, 'react-native': {} });
  const { workerQueueLimitFilter } = load('components/workerQueueFilterProps.ts', { '../workerQueueLimit': workerQueueLimit });
  const selections = [];
  const filter = workerQueueLimitFilter({ value: 10, enabled: true, loading: true, onChange: value => selections.push(value) });
  assert.equal(filter.label, 'Yangilanmoqda…');
  assert.deepEqual(filter.options.map(option => option.label), ['5 ta', '10 ta', '20 ta', '50 ta', 'Barchasi']);
  const control = filterTypes.resolveListFilter(filter);
  control.onChange('200');
  control.onChange('10');
  control.onChange('0');
  assert.deepEqual(selections, [0]);
  const empty = filterTypes.resolveListFilter({ ...filter, options: [] });
  assert.equal(empty.enabled, false);
  assert.equal(empty.selectedLabel, 'Tanlang');
});
