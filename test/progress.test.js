import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unlocked, nextAfter, cleanSave } from '../public/progress.js';

const CH = [{ id: 'a', from: 0, size: 5, need: 0 }, { id: 'b', from: 5, size: 5, need: 8 }];
const open = (stars) => Array.from({ length: 10 }, (_, i) => i).filter((i) => unlocked(CH, stars, i));

test('progress: passed levels and three more in an open chapter', () => {
  assert.deepEqual(open([]), [0, 1, 2]);
  assert.deepEqual(open([3, 0, 1]), [0, 1, 2, 3, 4]);
  assert.deepEqual(open([3, 3, 3]), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('progress: what was passed stays open in a closed chapter', () => {
  assert.deepEqual(open([0, 0, 0, 0, 0, 0, 1]), [0, 1, 2, 6]);
});

test('progress: next goes on, into an open chapter, or back to the levels', () => {
  assert.equal(nextAfter(CH, [1], 0), 1);
  assert.equal(nextAfter(CH, [1, 1, 1, 1, 1], 4), -1);   // 5 stars: the next chapter asks for 8
  assert.equal(nextAfter(CH, [3, 3, 1, 1, 1], 4), 5);
  assert.equal(nextAfter(CH, [3, 3, 3, 3, 3, 1, 1, 1, 1, 1], 9), -1);
});

test('progress: a broken save reads as far as it makes sense', () => {
  assert.deepEqual(cleanSave({ stars: null, at: 99, seen: null }, 62), { stars: [], at: 0, seen: [] });
  assert.deepEqual(cleanSave({ stars: [3, null, 2, 7, '1', 1.5, -1, 1], at: 4, seen: ['bomb', 5], x: 1 }, 62), { stars: [3, 0, 2, 0, 0, 0, 0, 1], at: 4, seen: ['bomb'], x: 1 });
  assert.equal(cleanSave({ stars: Array(70).fill(1), at: -1 }, 62).stars.length, 62);
  for (const raw of [null, 5, 'x', []]) assert.deepEqual(cleanSave(raw, 62), { stars: [], at: 0, seen: [] });
});
