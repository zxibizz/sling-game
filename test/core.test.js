// The rules of the game (the levels themselves are checked chapter by chapter in test/levels-*.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, SHOT, preview, launchVelocity, STEP } from '../public/core.js';

const box = (mat, x, y, w, h) => ({ k: 'block', mat, x, y: y + h / 2, w, h });
const gem = (x, y) => ({ k: 'target', x, y: y + 0.42 * Math.sqrt(3) / 2, r: 0.42 });
const rad = (deg) => deg * Math.PI / 180;

test('rules: a level is won with stars for the shots left', () => {
  const L = { shots: ['ball', 'ball', 'ball'], items: [box('glass', 6, 0, 0.8, 0.8), gem(6, 0.8)] };
  const g = new Game(L);
  assert.equal(g.state, 'aim');
  const sol = [[12.5, 0.6, -1], [10, 0.6, -1], [7.5, 0.6, -1], [15, 0.6, -1], [5, 0.6, -1], [17.5, 0.6, -1], [10, 0.65, -1], [10, 0.55, -1]];
  let won = null;
  for (const [a, p] of sol) {
    const t = new Game(L);
    t.play(rad(a), p, -1);
    if (t.state === 'won') { won = t; break; }
  }
  assert.ok(won, 'one of the aims knocks the gem off');
  assert.equal(won.stars, 3);
  assert.equal(won.shotsLeft, 2);
});

test('rules: shots spent with a target standing — the level is lost', () => {
  const L = { shots: ['ball', 'ball', 'ball'], items: [box('stone', 10, 0, 0.8, 0.8), gem(10, 0.8)] };
  const g = new Game(L);
  for (let k = 0; k < 3; k++) g.play(rad(80), 0.3, -1);   // straight up, falls far short
  assert.equal(g.state, 'failed');
  assert.equal(g.shotsLeft, 0);
});

test('rules: a pull too short does not shoot; the triple splits into three; the bomb goes off by itself', () => {
  const L = { shots: ['triple', 'bomb', 'ball'], items: [box('wood', 8, 0, 0.8, 0.8), box('wood', 8, 0.8, 0.8, 0.8), gem(8, 1.6)] };
  const g = new Game(L);
  assert.equal(g.launch(0.5, 0.02), false);
  assert.equal(g.shotsLeft, 3);
  g.launch(rad(30), 0.8);
  for (let k = 0; k < 20; k++) g.step();
  assert.equal(g.act(), true);
  assert.equal(g.shots.length, 3, 'three balls fly');
  assert.ok(g.events.some((e) => e.type === 'split'));
  while (g.state === 'fly') g.step();
  if (g.state !== 'aim') return;   // (the triple won it)
  g.events.length = 0;
  const seen = [];
  g.launch(rad(18), 0.85);
  for (let k = 0; k < 600 && (g.state === 'fly' || g.state === 'wait'); k++) { g.step(); seen.push(...g.events.map((e) => e.type)); g.events.length = 0; }
  assert.ok(seen.includes('boom'), 'the bomb went off');
});

test('rules: the aim shows the start of the real flight', () => {
  const g = new Game({ shots: ['ball'], items: [gem(11, 0)] });
  const a = 0.6, p = 0.7, pts = preview(a, p, 9, 0.6);
  g.launch(a, p);
  const v = launchVelocity(a, p);
  assert.ok(Math.abs(Math.hypot(v.x, v.y) - Math.hypot(g.shots[0].body.getLinearVelocity().x, g.shots[0].body.getLinearVelocity().y)) < 1e-6);
  for (let k = 0; k < Math.round(0.6 / STEP); k++) g.step();
  const s = g.shots[0].body.getPosition(), last = pts[pts.length - 1];
  assert.ok(Math.hypot(s.x - last.x, s.y - last.y) < 0.15, `the shot is ${Math.hypot(s.x - last.x, s.y - last.y).toFixed(2)} m off the shown path`);
});

test('rules: TNT going off on the last shot after the long wait still breaks what it reaches', () => {
  const g = new Game({ shots: ['ball'], items: [{ k: 'tnt', x: 9, y: 0.4, w: 0.8, h: 0.8 }, gem(10, 0)] });
  g.queue.length = 0; g.state = 'wait'; g.waitT = 6.5;   // the last shot is spent and the wait is over
  const tnt = g.objs.find((o) => o.k === 'tnt');
  tnt.lit = true; tnt.fuse = STEP;
  g.step();
  assert.notEqual(g.state, 'failed', 'what the blast broke is still to be taken away');
  g.step();
  assert.equal(g.state, 'won');
});
