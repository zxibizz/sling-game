// What every level of a chapter must hold; test/levels-<chapter>.test.js run it chapter by chapter, so that node --test
// does them side by side. The ways through are in test/solutions.json: [[angle°, power, tap s | -1], …] by number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, SHOT } from '../public/core.js';
import { LEVELS, CHAPTERS } from '../public/levels.js';

const SOL = JSON.parse(readFileSync(new URL('./solutions.json', import.meta.url), 'utf8'));
const rad = (deg) => deg * Math.PI / 180;

export function chapterTests(id) {
  const chapter = CHAPTERS.find((c) => c.id === id), numbers = Array.from({ length: chapter.size }, (_, k) => chapter.from + k);

  test(`${id}: shots, a target, only known pieces, all on the field`, () => {
    for (const i of numbers) {
      const L = LEVELS[i];
      assert.ok(L.shots.length >= 2 && L.shots.every((k) => SHOT[k]), `level ${i + 1}: shots`);
      assert.ok(L.items.some((it) => it.k === 'target'), `level ${i + 1}: a target`);
      for (const it of L.items) {
        assert.ok(['block', 'ball', 'tri', 'target', 'rock', 'tnt', 'pad'].includes(it.k), `level ${i + 1}: ${it.k}`);
        const top = it.y + (it.h ? it.h / 2 : it.r || 0);
        const high = it.hang ? 7 : 6.5;   // a hung load is meant to be up there, under its hook, still in sight
        assert.ok(it.x >= 4.5 && it.x <= 12.4 && top <= high, `level ${i + 1}: a ${it.k} at x ${it.x}, top ${top} is out of the field`);
      }
    }
  });

  test(`${id}: nothing falls or breaks by itself`, () => {
    for (const i of numbers) {
      const g = new Game(i);   // (measured from where the level puts each piece, before the settle steps)
      const p0 = new Map(g.objs.map((o) => [o.id, { x: o.x0, y: o.y0 }]));
      for (let k = 0; k < 240; k++) g.step();
      assert.equal(g.broken, 0, `level ${i + 1}: a block broke by itself`);
      assert.equal(g.targets, g.targetsAll, `level ${i + 1}: a target broke by itself`);
      for (const o of g.objs) {
        const p = o.body.getPosition(), q = p0.get(o.id);
        assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 0.12, `level ${i + 1}: a ${o.mat} ${o.k} moved by itself`);
      }
      assert.equal(g.state, 'aim', `level ${i + 1}`);
    }
  });

  test(`${id}: every level's solution wins it with three stars`, () => {
    for (const i of numbers) {
      const shots = SOL[i + 1];
      assert.ok(shots, `level ${i + 1}: no solution`);
      const g = new Game(i);
      for (const [a, p, s] of shots) g.play(rad(a), p, s);
      assert.equal(g.state, 'won', `level ${i + 1}: the solution does not win (${g.targets} targets left)`);
      assert.equal(g.stars, 3, `level ${i + 1}: ${g.stars} stars`);
      assert.ok(shots.length <= g.par, `level ${i + 1}: ${shots.length} shots, par ${g.par}`);
    }
  });

  // the first shot may only open the way (shutters, a rope): then the rest of the solution has to win after the miss
  test(`${id}: the solutions are not a lucky pixel — a first aim a little off still gets a target or still wins`, () => {
    let ok = 0, all = 0;
    for (const i of numbers) {
      const [[a, p, s], ...rest] = SOL[i + 1];
      for (const [da, dp] of [[1.2, 0], [-1.2, 0], [0, 0.02], [0, -0.02]]) {
        const g = new Game(i);
        g.play(rad(a + da), p + dp, s);
        all++;
        let got = g.targets < g.targetsAll;
        if (!got) {
          for (const [a2, p2, s2] of rest) if (g.state !== 'won') g.play(rad(a2), p2, s2);
          got = g.state === 'won';
        }
        if (got) ok++;
      }
    }
    console.log(`${id}: ${ok} of ${all} near-misses get a target or win`);
    assert.ok(ok / all > 0.75, `only ${ok} of ${all} near-misses get a target or win`);
  });
}
