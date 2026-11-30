/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/shared/transfer/transferModel.ts'), loaded = new Module(filename, module);
loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { transferAccepts, transferBlocked, transferContains, transferDragItems, transferFlex, TransferSplit } = loaded.exports;

const id = item => item.id, movable = item => !item.locked, same = (a, b) => a === b;
const a = { id: 'a' }, b = { id: 'b', locked: true }, c = { id: 'c' }, d = { id: 'd' };

test('an unselected row moves alone, a selected row carries the movable selection in list order', () => {
  assert.deepEqual(transferDragItems(d, [a, b, c, d], new Set(['a', 'c']), id, movable), [d]);
  assert.deepEqual(transferDragItems(c, [a, b, c, d], new Set(['c', 'b', 'a']), id, movable), [a, c]);
  assert.deepEqual(transferDragItems(b, [a, b], new Set(['b']), id, movable), [], 'a locked selection carries nothing');
});

test('a zone accepts only from another zone when every item may enter, and is veiled otherwise', () => {
  const canMove = (item, target) => !(item.id === 'c' && target === 'bottom');
  assert.equal(transferAccepts([a], 'bottom', 'top', same, canMove), true);
  assert.equal(transferAccepts([a, c], 'bottom', 'top', same, canMove), false);
  assert.equal(transferAccepts([a], 'top', 'top', same, canMove), false, 'the source zone never accepts');
  assert.equal(transferAccepts([], 'bottom', 'top', same, canMove), false);
  assert.equal(transferBlocked([a, c], 'bottom', 'top', same, canMove), true);
  assert.equal(transferBlocked([a], 'bottom', 'top', same, canMove), false);
  assert.equal(transferBlocked([a, c], 'top', 'top', same, canMove), false, 'the source zone is never veiled');
});

test('drop hit-testing includes the zone edges', () => {
  const rect = { x: 10, y: 20, width: 100, height: 50 };
  assert.equal(transferContains(rect, { x: 10, y: 20 }), true);
  assert.equal(transferContains(rect, { x: 110, y: 70 }), true);
  assert.equal(transferContains(rect, { x: 111, y: 40 }), false);
  assert.equal(transferContains(rect, { x: 50, y: 19 }), false);
});

test('divider follows each drag delta over height within 24–76%', () => {
  const split = new TransferSplit(); let changes = 0; const stop = split.subscribe(() => changes++);
  const flex = () => transferFlex(split.getSnapshot());
  assert.deepEqual(flex(), { top: 500, bottom: 500 });
  split.begin(); split.drag(100); assert.equal(split.getSnapshot(), 0.5, 'no height yet');
  split.setHeight(1000); split.drag(200); assert.equal(split.getSnapshot(), 0.6); assert.deepEqual(flex(), { top: 600, bottom: 400 });
  split.drag(800); assert.equal(split.getSnapshot(), 0.76);
  split.drag(790); assert.equal(split.getSnapshot(), 0.75, 'reversing moves immediately after a clamp');
  split.drag(-2000); assert.equal(split.getSnapshot(), 0.24); assert.deepEqual(flex(), { top: 240, bottom: 760 });
  split.begin(); split.drag(111.4); assert.equal(flex().top, 351, 'a new drag starts from the current ratio');
  const seen = changes; split.drag(NaN); assert.equal(changes, seen);
  stop();
});

test('TransferList renders grouped read-only or pressable rows, its empty text, refresh and next page', async () => {
  const jsx = { Fragment: 'Fragment', jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
  const file = path.resolve(__dirname, '../src/shared/transfer/TransferList.tsx'), mod = new Module(file, module); let refreshing = [];
  const mocks = { 'react/jsx-runtime': jsx, react: { useState: value => [value, next => refreshing.push(next)] },
    'react-native': { FlatList: 'FlatList', RefreshControl: 'RefreshControl' }, './TransferParts': { TransferMessage: 'TransferMessage', TransferRow: 'TransferRow' } };
  mod.require = name => mocks[name] ?? require(name);
  mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText, file);
  const { TransferList } = mod.exports, pressed = [], pages = [];
  const props = { items: [a, b, c], itemId: id, row: item => ({ code: item.id, title: `T${item.id}` }), empty: 'Yo‘q', testID: 'list' };
  assert.deepEqual(TransferList({ ...props, items: [] }), { type: 'TransferMessage', props: { text: 'Yo‘q' } });
  let list = TransferList(props), rows = props.items.map((item, index) => list.props.renderItem({ item, index }));
  assert.equal(list.type, 'FlatList'); assert.equal(list.props.refreshControl, undefined); assert.equal(list.props.onEndReached, undefined);
  assert.deepEqual(rows.map(row => [row.props.first, row.props.last, row.props.index]), [[true, false, 0], [false, false, 1], [false, true, 2]]);
  assert.equal(rows.every(row => row.props.onPress === undefined), true, 'read-only without onPressItem');
  assert.deepEqual(rows[1].props.content, { code: 'b', title: 'Tb' }); assert.equal(rows[2].props.testID, 'list-row-2');
  list = TransferList({ ...props, selectedIds: new Set(['c']), isItemDisabled: movable => !!movable.locked, onPressItem: item => pressed.push(item.id),
    onRefresh: async () => pages.push('refresh'), onEndReached: () => pages.push('next') });
  rows = props.items.map((item, index) => list.props.renderItem({ item, index }));
  assert.equal(rows[1].props.disabled, true); assert.equal(rows[1].props.onPress, undefined); assert.equal(rows[2].props.selected, true);
  rows[0].props.onPress(); assert.deepEqual(pressed, ['a']);
  list.props.onEndReached(); list.props.refreshControl.props.onRefresh(); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(pages, ['next', 'refresh']); assert.deepEqual(refreshing, [true, false]);
  const custom = TransferList({ ...props, renderItem: state => `${state.index}:${state.content.title}:${state.last}` }).props.renderItem({ item: c, index: 2 });
  assert.equal(custom.props.children, '2:Tc:true');
});
