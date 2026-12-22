import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unlocked, nextAfter } from '../public/progress.js';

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
