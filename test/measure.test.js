// The measure of levels (tools/measure.mjs): the same level gives the same numbers, and the plain cases are seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureLevel, isStable, alike, difficulty } from '../tools/measure.mjs';

const box = (mat, x, y, w, h) => ({ k: 'block', mat, x, y: y + h / 2, w, h });
const gem = (x, y, r = 0.42) => ({ k: 'target', x, y: y + r * Math.sqrt(3) / 2, r });
const frame = (mat, x) => [box(mat, x - 0.95, 0, 0.3, 1.6), box(mat, x + 0.95, 0, 0.3, 1.6), box(mat, x, 1.6, 2.2, 0.3)];
const level = (...items) => ({ shots: ['ball', 'ball', 'ball'], items: items.flat() });
const bare = ({ ms, ...r }) => r;

// a wooden frame with a target on it, and a crate far behind that nobody needs
const HOUSE = level(frame('wood', 8.5), gem(8.5, 1.9), box('wood', 13.6, 0, 0.8, 0.8));

test('measure: the same numbers every time, and a crate off to the side is idle', () => {
  const a = measureLevel(HOUSE);
  assert.deepEqual(bare(measureLevel(HOUSE)), bare(a));
  assert.ok(a.stable);
  assert.equal(a.depth, 1);
  assert.equal(a.shots.length, 1);
  assert.ok(a.direct.win > 0.5 && a.aim > 0.5 && a.ways >= 1, JSON.stringify(a));
  assert.ok(a.idle.includes(4), `idle: ${a.idle}`);
  assert.ok(!a.idle.includes(3), 'the target is never idle');
  assert.ok(!a.idle.includes(0) || !a.idle.includes(1), 'both posts of a frame cannot be extra');
});

test('measure: the quick look repeats too and leaves the slow numbers out', () => {
  const a = measureLevel(HOUSE, { quick: true });
  assert.deepEqual(bare(measureLevel(HOUSE, { quick: true })), bare(a));
  assert.equal(a.depth, 1);
  assert.equal(a.aim, null);
  assert.equal(a.idle, null);
});

test('measure: a tower that falls by itself is not stable', () => {
  assert.ok(isStable(HOUSE));
  // every crate hangs more than half over the edge of the one below
  const lean = level([0, 1, 2, 3].map((i) => box('wood', 8 + i * 0.5, i * 0.8, 0.8, 0.8)), gem(12, 0));
  assert.ok(!isStable(lean));
});

test('measure: a mirrored or moved copy is alike, another layout is not', () => {
  const a = level(frame('wood', 8), gem(8, 0), box('glass', 10, 0, 0.8, 0.8));
  const mirrored = { ...a, items: a.items.map((it) => ({ ...it, x: 18 - it.x })) };
  const moved = { ...a, items: [...a.items].reverse().map((it) => ({ ...it, x: it.x + 1.3 })) };
  assert.ok(alike(a, a) < 1e-9);
  assert.ok(alike(a, mirrored) < 0.01, `mirror: ${alike(a, mirrored)}`);
  assert.ok(alike(a, moved) < 0.01, `shift: ${alike(a, moved)}`);
  const one = { ...a, items: [...a.items, box('stone', 12, 0, 0.8, 0.8)] };
  assert.ok(alike(a, one) > 0.05 && alike(a, one) < 0.35, `one more piece: ${alike(a, one)}`);
  const other = level([0, 1, 2].map((i) => box('stone', 9, i * 0.8, 0.8, 0.8)), gem(11, 0));
  assert.ok(alike(a, other) > 0.45, `other: ${alike(a, other)}`);
});

test('measure: the score grows with depth, with a failing direct player and with a fiddly aim', () => {
  const easy = { depth: 1, direct: { win: 1, three: 1 }, aim: 1, ways: 4 };
  const s = difficulty(easy, 3);
  for (const harder of [{ depth: 2 }, { direct: { win: 0.4, three: 0.1 } }, { aim: 0.3 }, { ways: 1 }, { depth: null }]) {
    assert.ok(difficulty({ ...easy, ...harder }, 3) > s, JSON.stringify(harder));
  }
});
