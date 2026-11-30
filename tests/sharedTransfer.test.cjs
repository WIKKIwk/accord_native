/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/shared/transfer/transferModel.ts'), loaded = new Module(filename, module);
loaded._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { transferAccepts, transferBlocked, transferContains, transferDragItems, TransferSplit } = loaded.exports;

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

test('divider follows touch delta over height within 24–76% and ignores ended touches', () => {
  const split = new TransferSplit(); let changes = 0; const stop = split.subscribe(() => changes++);
  assert.deepEqual(split.flex(), { top: 500, bottom: 500 });
  split.start([{ identifier: 1, pageY: 100 }]); split.move([{ identifier: 1, pageY: 200 }]); assert.equal(split.getSnapshot(), 0.5, 'no height yet');
  split.setHeight(1000); split.move([{ identifier: 1, pageY: 300 }]); assert.equal(split.getSnapshot(), 0.6); assert.deepEqual(split.flex(), { top: 600, bottom: 400 });
  split.move([{ identifier: 1, pageY: 900 }]); assert.equal(split.getSnapshot(), 0.76);
  split.move([{ identifier: 1, pageY: -2000 }]); assert.equal(split.getSnapshot(), 0.24);
  split.end([{ identifier: 1, pageY: 0 }]); const before = split.getSnapshot(), seen = changes;
  split.move([{ identifier: 1, pageY: 500 }]); assert.equal(split.getSnapshot(), before); assert.equal(changes, seen);
  stop();
});
