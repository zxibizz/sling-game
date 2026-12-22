// The list of levels as a whole (each level itself: test/levels-<chapter>.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS, CHAPTERS } from '../public/levels.js';
import { alike } from '../tools/measure.mjs';

const SOL = JSON.parse(readFileSync(new URL('./solutions.json', import.meta.url), 'utf8'));
const ALIKE = 0.38;   // the closest pair of the list is at 0.388; 0 — the same layout, maybe mirrored or moved

test('levels: the chapters cover the list, each has its tests, every level a solution', () => {
  let at = 0;
  for (const c of CHAPTERS) {
    assert.equal(c.from, at, c.id);
    assert.ok(c.size > 0, c.id);
    at += c.size;
    assert.ok(readFileSync(new URL(`./levels-${c.id}.test.js`, import.meta.url), 'utf8').includes(`chapterTests('${c.id}')`), c.id);
  }
  assert.equal(at, LEVELS.length);
  assert.equal(Object.keys(SOL).length, LEVELS.length);
});

test('levels: no two layouts are alike', () => {
  for (let i = 0; i < LEVELS.length; i++) {
    for (let j = i + 1; j < LEVELS.length; j++) {
      const d = alike(LEVELS[i], LEVELS[j]);
      assert.ok(d >= ALIKE, `levels ${i + 1} and ${j + 1}: ${d}`);
    }
  }
});
