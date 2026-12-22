// The things with rules of their own — TNT, the helmet, the pad, the ropes, the dash shot — and the stars by par,
// each on a small level of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, SHOT, STEP } from '../public/core.js';
import { LEVELS, CHAPTERS, box, post, gem, rock, tnt, helmet, pad, hung, level, par } from '../public/levels.js';

const rad = (deg) => deg * Math.PI / 180;
const make = (items, shots = ['ball', 'ball', 'ball'], more = {}) => new Game({ shots, items, ...more });
const far = () => gem(16, 0);   // keeps a level from being won while something else is looked at
// steps the world n times; the events, each with the step it came at
function run(g, n) {
  const out = [];
  for (let i = 0; i < n; i++) { g.step(); out.push(...g.events.map((e) => ({ ...e, i }))); g.events.length = 0; }
  return out;
}
// a shot from any place, without the sling
function fire(g, kind, x, y, vx, vy) {
  g.state = 'fly';
  return g.spawnShot(kind, { x, y }, { x: vx, y: vy }, SHOT[kind].r);
}
const find = (g, k) => g.objs.find((o) => o.k === k);
const speed = (o) => { const v = o.body.getLinearVelocity(); return Math.hypot(v.x, v.y); };
function lift(o, y) { o.body.setPosition({ x: o.body.getPosition().x, y }); o.body.setLinearVelocity({ x: 0, y: 0 }); o.body.setAwake(true); }

test('tnt: goes off a moment after it breaks, and sets off the next one', () => {
  const g = make([tnt(7, 0), tnt(8.8, 0), far()]);
  assert.equal(g.objs[0].mat, 'tnt');
  g.hurt(g.objs[0], 100, false);
  assert.equal(g.objs[0].lit, true);
  const booms = run(g, 40).filter((e) => e.type === 'boom');
  assert.equal(booms.length, 2, 'a chain');
  assert.ok(booms.every((e) => e.tnt && e.r === 2.4));
  assert.ok(Math.abs((booms[0].i + 1) * STEP - 0.12) <= STEP, `the fuse: ${(booms[0].i + 1) * STEP}`);
  assert.ok(booms[1].i - booms[0].i >= 6, 'one after the other');
  assert.equal(find(g, 'tnt'), undefined);
});

test('tnt: a shot sets it off; the shot is not over while one is lit', () => {
  const g = make([tnt(7, 0), far()]);
  fire(g, 'ball', 5, 0.6, 12, 0);
  assert.ok(run(g, 60).some((e) => e.type === 'boom' && e.tnt));

  const h = make([tnt(7, 0), far()]);
  const s = fire(h, 'ball', 2, 5, 0, 0);
  s.age = 7;   // the shot is done at the next step
  h.hurt(h.objs[0], 100, false);
  h.step();
  assert.equal(h.shots.length, 0);
  assert.equal(h.state, 'fly');
  run(h, 10);
  assert.equal(h.state, 'aim');
});

test('helmet: the ordinary, triple and dash shots at full power only make it ring', () => {
  for (const kind of ['ball', 'triple', 'dash']) {
    let rang = 0, farthest = 0;
    for (const items of [(x) => [helmet(x, 0)], (x) => [helmet(x, 0), rock(x + 0.75, 0, 0.6, 2)], (x) => [helmet(x, 0), box('stone', x + 0.75, 0, 0.6, 1.6)]]) {
      for (const x of [3.5, 5, 7]) for (const a of [-20, -10, 0, 10, 20]) {
        const g = make([...items(x), far()], [kind]);
        g.launch(rad(a), 1);
        const ev = run(g, 240);
        assert.ok(!ev.some((e) => e.type === 'pop' && e.helmet), `${kind} takes the helmet at x ${x}, ${a}°`);
        if (ev.some((e) => e.type === 'clang' && e.k > 0 && e.k <= 1)) rang++;
        const q = find(g, 'target').body.getPosition();
        farthest = Math.max(farthest, q.x - x);
      }
    }
    assert.ok(rang > 10, `${kind}: ${rang} clangs`);
    assert.ok(farthest < 7, `${kind} sends it ${farthest.toFixed(1)} m away`);
  }
});

test('helmet: the heavy shot, a blast close by, a long fall and falling stone get through', () => {
  const g = make([helmet(5, 0)], ['heavy']);
  assert.equal(g.objs[0].helmet, true);
  g.launch(rad(-5), 1);
  const pop = run(g, 120).find((e) => e.type === 'pop');
  assert.ok(pop && pop.helmet, 'the heavy shot');

  for (const [d, dies] of [[1, true], [2.1, false]]) {
    const t = make([helmet(7, 0), tnt(7 - d, 0), far()]);
    t.hurt(find(t, 'tnt'), 100, false);
    run(t, 30);
    assert.equal(t.targets, dies ? 1 : 2, `TNT ${d} m away`);
  }
  for (const [h, dies] of [[1, false], [2.7, true], [3, true]]) {
    const f = make([helmet(7, 0), far()]);
    lift(f.objs[0], f.objs[0].body.getPosition().y + h);
    run(f, 120);
    assert.equal(f.targets, dies ? 1 : 2, `a fall of ${h} m`);
  }
  for (const [mat, s, h, dies] of [['stone', 0.8, 2, true], ['stone', 0.4, 0.5, false], ['wood', 0.8, 2, false], ['glass', 0.4, 2, false]]) {
    const c = make([helmet(7, 0), box(mat, 7, 0.73, s, s), far()]);
    lift(c.objs[1], 0.73 + h + s / 2);
    run(c, 120);
    assert.equal(c.targets, dies ? 1 : 2, `a ${s} ${mat} crate from ${h} m`);
  }
});

test('pad: throws a shot back at nearly the same speed; the shot is not touched, the bomb not armed', () => {
  for (const kind of ['ball', 'bomb']) {
    const g = make([pad(7, 0), far()]);
    assert.equal(g.pads.length, 1);
    const s = fire(g, kind, 7, 3, 0, -2);
    let before = 0, hit = null;
    for (let i = 0; i < 90 && !hit; i++) { before = speed(s); g.step(); hit = g.events.find((e) => e.type === 'pad'); g.events.length = 0; }
    assert.ok(hit && hit.k > 0 && hit.k <= 1);
    assert.ok(s.body.getLinearVelocity().y > 0, 'up again');
    assert.ok(Math.abs(speed(s) / before - 0.95) < 0.01, `${speed(s) / before}`);
    run(g, 20);
    assert.equal(s.touched, false);
    assert.equal(s.fuse, -1);
  }
});

test('pad: tilted, it sends the shot off along the mirror; from the side it is plain stone', () => {
  const g = make([pad(7, 1, 2, rad(45)), far()]);
  const s = fire(g, 'ball', 7, 4, 0, -4);
  for (let i = 0; i < 90 && !g.events.some((e) => e.type === 'pad'); i++) g.step();
  const v = s.body.getLinearVelocity();
  assert.ok(v.x < -5 && Math.abs(v.y) < 1, `off to the left: ${v.x.toFixed(1)}, ${v.y.toFixed(1)}`);

  const h = make([pad(8, 2), far()]);
  const t = fire(h, 'bomb', 6, 2.2, 10, 0);
  const ev = run(h, 15);
  assert.ok(!ev.some((e) => e.type === 'pad'));
  assert.equal(t.touched, true);
});

test('ropes: a load hangs still; a shot through the rope cuts it without slowing down', () => {
  const g = make([hung(box('wood', 7, 3, 0.8, 0.8), 2), far()]);
  assert.equal(g.ropes.length, 1);
  const r = g.ropes[0], o = g.objs[0];
  assert.deepEqual([r.ax, r.ay, r.o, r.lx, r.ly, r.dead], [7, 5.8, o, 0, 0.4, false]);
  run(g, 600);
  const p = o.body.getPosition();
  assert.ok(Math.hypot(p.x - 7, p.y - 3.4) < 0.03, `${p.x}, ${p.y}`);
  assert.equal(r.dead, false);
  const s = fire(g, 'ball', 6, 5, 12, 0);
  const ev = run(g, 10);
  const cut = ev.find((e) => e.type === 'cut');
  assert.ok(cut && Math.abs(cut.x - 7) < 0.1 && cut.y > 4 && cut.y < 5.8);
  assert.equal(r.dead, true);
  assert.ok(Math.abs(s.body.getLinearVelocity().x - 12) < 0.1);
  run(g, 30);
  assert.ok(o.body.getPosition().y < 2, 'the load falls');
});

test('ropes: two of them; a blast cuts; a broken body takes its ropes with it; a fall from a cut rope counts', () => {
  const two = make([hung(box('wood', 7, 2, 2.2, 0.3), [{ x: 6, y: 5, at: -1 }, { x: 8, y: 5, at: 1 }]), far()]);
  run(two, 300);
  assert.ok(Math.abs(two.objs[0].body.getPosition().y - 2.15) < 0.03 && Math.abs(two.objs[0].body.getAngle()) < 0.02);
  two.blast(5, 3.5, 1.2, 1, 1);   // reaches the left rope only
  assert.deepEqual(two.ropes.map((r) => r.dead), [true, false]);

  const broke = make([hung(box('glass', 7, 3, 0.8, 0.8), 1), far()]);
  broke.hurt(broke.objs[0], 100, false);
  const ev = run(broke, 2);
  assert.equal(broke.ropes[0].dead, true);
  assert.ok(!ev.some((e) => e.type === 'cut'));

  // the shot flies off before the load is down: the shot is not over until it is
  const g = make([hung(helmet(7, 3), 1), far()]);
  const s = fire(g, 'ball', 6.2, 4.4, 14, 0);
  run(g, 5);
  s.age = 7;
  run(g, 2);
  assert.equal(g.shots.length, 0);
  assert.equal(g.state, 'fly');
  run(g, 90);
  assert.equal(g.targets, 1, 'the helmet does not save from a fall of 3 m');
  assert.equal(g.state, 'aim');
});

test('dash: a tap before the first touch — faster, and through wood', () => {
  const g = make([post('wood', 7, 0, 2), post('wood', 8.5, 0, 2), far()]);
  const s = fire(g, 'dash', 4, 1.2, 10, 2);
  run(g, 3);
  assert.equal(g.act(), true);
  assert.ok(Math.abs(speed(s) - 22) < 1e-6);
  assert.ok(g.events.some((e) => e.type === 'dash' && e.a > 0));
  assert.equal(g.act(), false, 'once');
  const ev = run(g, 25);
  assert.equal(ev.filter((e) => e.type === 'break').length, 2);
  assert.ok(s.body.getPosition().x > 9 && s.body.getLinearVelocity().x > 10, 'and flies on');

  const h = make([box('stone', 7, 0, 0.8, 2), far()]);
  const t = fire(h, 'dash', 5, 1.2, 12, 0);
  h.act();
  run(h, 20);
  assert.ok(find(h, 'block') && t.body.getPosition().x < 7, 'stone stops it');

  const late = make([rock(6, 0, 0.6, 2), far()]);
  fire(late, 'dash', 4.5, 1, 10, 0);
  run(late, 20);
  assert.equal(late.act(), false, 'not after a touch');

  const p = make([far()], ['dash']);
  assert.ok(p.play(rad(30), 0.8, 0.2));
});

test('stars: by par — the shots of the level for three, one more for two', () => {
  const win = (shots, used, more) => {
    const g = make([gem(9, 0)], shots, more);
    for (let i = 1; i < used; i++) g.play(rad(80), 0.3, -1);
    g.launch(rad(80), 0.3);
    g.breakUp(g.objs[0]);
    g.step();
    assert.equal(g.state, 'won');
    return g.stars;
  };
  const four = ['ball', 'ball', 'ball', 'ball'];
  assert.deepEqual([1, 2, 3, 4].map((n) => win(four, n, { par: 1 })), [3, 2, 1, 1]);
  assert.deepEqual([1, 2, 3, 4].map((n) => win(four, n)), [3, 3, 2, 1], 'no par: the queue less two');
  assert.equal(make([far()], ['ball']).par, 1);
});

test('replay: the same shots end in the same places', () => {
  const L = level(['dash', 'bomb', 'ball'],
    post('wood', 10, 0), tnt(11, 0), tnt(12.4, 0), helmet(13.5, 0), hung(box('stone', 11.5, 2.5, 0.8, 0.8), 1.5),
    pad(9, 0), hung(gem(9.5, 3), [{ x: 9.5, y: 5 }]));
  assert.ok(Math.abs(L.items.at(-1).hang[0].x - 6.8) < 1e-9, 'the fixed points move with the pieces');
  const go = () => {
    const g = new Game(par(2, L));
    for (const [a, p, s] of [[20, 0.9, 0.2], [35, 0.8, -1], [10, 1, -1]]) g.play(rad(a), p, s);
    run(g, 120);
    return [g.state, g.stars, g.ropes.map((r) => r.dead), g.objs.map((o) => { const q = o.body.getPosition(); return [o.k, q.x, q.y, o.body.getAngle(), o.hp]; })];
  };
  assert.deepEqual(go(), go());
});

test('chapters: they cover the list, one after another', () => {
  let at = 0;
  for (const c of CHAPTERS) {
    assert.ok(['valley', 'powder', 'stone', 'ropes', 'pads', 'all'].includes(c.id) && c.size > 0 && c.need >= 0, c.id);
    assert.equal(c.from, at);
    at += c.size;
  }
  assert.equal(at, LEVELS.length);
});
