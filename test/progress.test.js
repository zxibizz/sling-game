import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unlocked, nextAfter, freshAfter, chapterOpen, cleanSave } from '../public/progress.js';
import { LEVELS, CHAPTERS } from '../public/levels.js';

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

// a player who passes everything open with one star, except the levels he cannot get through
function play(stuck) {
  const stars = [];
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < LEVELS.length; i++) if (!stars[i] && !stuck.includes(i) && unlocked(CHAPTERS, stars, i)) { stars[i] = 1; again = true; }
  }
  return stars;
}

test('progress: one star everywhere but three stuck levels still opens the next chapter', () => {
  for (const [c, next] of CHAPTERS.slice(1).entries()) {
    const chapter = CHAPTERS[c], before = next.from;
    assert.ok(before - 3 >= next.need, `${next.id} asks for ${next.need} of ${before - 3} stars`);
    // the three stuck levels are the chapter's last: everything else is open to be played
    const last = chapter.from + chapter.size;
    assert.ok(chapterOpen(CHAPTERS, play([last - 3, last - 2, last - 1]), c + 1), next.id);
    // any two stuck levels, anywhere in the chapter, never close the road
    for (let i = chapter.from; i < last; i++) for (let j = i + 1; j < last; j++) assert.ok(chapterOpen(CHAPTERS, play([i, j]), c + 1), `${next.id}: stuck on ${i + 1} and ${j + 1}`);
  }
});

test('progress: a broken save reads as far as it makes sense', () => {
  assert.deepEqual(cleanSave({ stars: null, at: 99, seen: null }, 62), { stars: [], at: 0, seen: [] });
  assert.deepEqual(cleanSave({ stars: [3, null, 2, 7, '1', 1.5, -1, 1], at: 4, seen: ['bomb', 5], x: 1 }, 62), { stars: [3, 0, 2, 0, 0, 0, 0, 1], at: 4, seen: ['bomb'], x: 1 });
  assert.equal(cleanSave({ stars: Array(70).fill(1), at: -1 }, 62).stars.length, 62);
  for (const raw of [null, 5, 'x', []]) assert.deepEqual(cleanSave(raw, 62), { stars: [], at: 0, seen: [] });
});

test('progress: the play button leaves a passed level for one still to be passed', () => {
  // as the game does when it loads a save
  const loaded = (raw) => { const p = cleanSave(raw, LEVELS.length), at = p.stars[p.at] ? freshAfter(CHAPTERS, p.stars, p.at) : -1; return at < 0 ? p.at : at; };
  const old = Array(62).fill(3);   // everything of 0.3.0, three chapters
  for (const at of [0, 30, 61]) assert.equal(loaded({ stars: old, at }), 62, `at ${at}`);
  assert.equal(CHAPTERS[3].from, 62);
  assert.equal(loaded({ stars: [3, 3], at: 2 }), 2);
  assert.equal(loaded({ stars: [3, 3, 3], at: 5 }), 5);
  assert.equal(loaded({ stars: Array(LEVELS.length).fill(3), at: 40 }), 40);
});
