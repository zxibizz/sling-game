// How hard is a level? Plays it headless many ways and returns numbers the designers can steer by.
//   node tools/measure.mjs [numbers, from 1] [--file levels.json] [--jobs 2] [--json out.json] [--quick]
// The file holds an array of levels ({shots, items, par}) or of {name, level}; without it — LEVELS.
//
//   random  anybody pulling anywhere to the right: share of wins, mean stars (a loss is 0 stars)
//   direct  the player who aims straight at a target he sees — the flat arc or the lob, switching after a shot that
//           got no target — with a shaky hand (±3°, ±4 % power) and a sensible tap: share of wins and of three stars
//   best    a way through in as few shots as the search found (a beam over directed aims and a grid, replayed from
//           the start); depth — how many shots, shots — [angle°, power, tap s | -1] as in test/solutions.json
//   aim     share of wins of that solution with every shot off by up to ±1.5° and ±2.5 % power
//   ways    noticeably different first shots that lead to a win in `depth` shots
//   idle    indexes of items the level does without: nothing falls without them, the solution and the direct player
//           do as well
//   stable  10 s without a shot: nothing falls, breaks or moves more than 3 cm
//   score   difficulty for a person, see difficulty()
// Everything is seeded and bounded by counts of shots, never by the clock: the same level gives the same numbers.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Game, VMAX, G, STEP, pullPoint, rng } from '../public/core.js';
import { LEVELS } from '../public/levels.js';

const DEG = Math.PI / 180;
const DASH_SPEED = 22;
const FULL = { random: 60, direct: 60, depth1: Infinity, beam: [0, 0, 3, 3, 3, 2], width: [0, 0, 70, 45, 30, 24], refine: true, samples: 24, idleShots: 260 };
const QUICK = { random: 24, direct: 24, depth1: 90, beam: [0, 0, 2, 2, 1, 1], width: [0, 0, 30, 22, 18, 14], refine: false, samples: 0, idleShots: 0 };

// ---------- one game ----------

// a Game that remembers which bodies came from which item of the level
class Tracked extends Game {
  add(it) {
    const head = this.world.getBodyList();
    const out = super.add(it);
    const i = this.def.items.indexOf(it);
    for (let b = this.world.getBodyList(); b && b !== head; b = b.getNext()) b.itemIndex = i;
    return out;
  }
}

// watch what a game touches: after it, disturbed() lists the items that took any part
function watch(g) {
  const start = [], touched = new Set();
  for (let b = g.world.getBodyList(); b; b = b.getNext()) {
    if (b.itemIndex === undefined) continue;
    const p = b.getPosition();
    start.push({ b, o: b.getUserData(), i: b.itemIndex, x: p.x, y: p.y, still: b.isStatic() });
  }
  g.world.on('begin-contact', (c) => {
    const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody();
    for (const [u, v] of [[a, b], [b, a]]) {
      if (u.itemIndex !== undefined && (v.getUserData()?.k === 'shot' || (u.isStatic() && !v.isStatic()))) touched.add(u.itemIndex);
    }
  });
  return () => {
    for (const s of start) {
      if (s.still) continue;
      const p = s.b.getPosition();
      if (s.o?.dead || (s.o && s.o.hp < s.o.max) || Math.hypot(p.x - s.x, p.y - s.y) > 0.05) touched.add(s.i);
    }
    return touched;
  };
}

// a person waits for the world to calm down before the next shot
function settle(g) {
  for (let k = 0; k < 240 && g.state === 'aim'; k++) {
    if (k >= 12 && !g.objs.some((o) => { const v = o.body.getLinearVelocity(); return o.body.isAwake() && Math.hypot(v.x, v.y) > 0.15; })) break;
    g.step();
  }
  g.events.length = 0;
}

const radOf = (s) => [s[0] * DEG, s[1], s[2]];
// shots played one after another, exactly as test/core.test.js replays a solution
function replay(level, shots, ctx) {
  const g = new Tracked(level);
  for (const s of shots) { if (g.state !== 'aim') break; g.play(...radOf(s)); ctx.sims++; }
  return g;
}

// ---------- aiming ----------

// the angle that sends a shot of this power through (x, y): the flat arc or the high one; null — out of reach
function arc(x, y, power, high, speed = VMAX * power) {
  let a = high ? 1 : 0.2;
  for (let i = 0; i < 6; i++) {
    const o = pullPoint(a, power), dx = Math.max(0.2, x - o.x), dy = y - o.y, v2 = speed * speed;
    const d = v2 * v2 - G * (G * dx * dx + 2 * dy * v2);
    if (d < 0) return null;
    a = Math.atan((v2 + (high ? 1 : -1) * Math.sqrt(d)) / (G * dx));
  }
  return a;
}
// the power that lobs a shot onto (x, y): a bit over the least that reaches it
function lobPower(x, y) {
  const o = pullPoint(0.9, 0.8), dx = x - o.x, dy = y - o.y;
  return Math.min(1, Math.sqrt(Math.max(1, G * (dy + Math.hypot(dx, dy)))) * 1.08 / VMAX);
}
// {a (rad), power, t (seconds of flight to the point)}; the dash is tapped at once, so it flies flat at its own speed
function aimAt(kind, x, y, high, power) {
  const p = high ? lobPower(x, y) : power;
  const dash = kind === 'dash' && !high;
  let a = arc(x, y, p, high, dash ? DASH_SPEED : VMAX * p), q = p, v = dash ? DASH_SPEED : VMAX * p;
  if (a === null) { q = 1; v = dash ? DASH_SPEED : VMAX; a = arc(x, y, 1, high, v) ?? 45 * DEG; }
  const t = Math.max(0.1, (x - pullPoint(a, q).x) / (v * Math.max(0.15, Math.cos(a))));
  return { a, power: q, t };
}
const tapFor = (kind, t, high) => kind === 'triple' ? t * 0.5 : kind === 'bomb' ? t * 0.95 : kind === 'dash' && !high ? 0.05 : -1;

// ---------- the two players ----------

function randomPlayer(level, n, ctx) {
  let wins = 0, stars = 0;
  for (let k = 0; k < n; k++) {
    const R = rng(9001 + k * 7919);
    for (let i = 0; i < 8; i++) R();
    const g = new Tracked(level);
    while (g.state === 'aim' && g.shotsLeft) {
      const tap = ['triple', 'bomb', 'dash'].includes(g.next) ? 0.1 + R() * 1.1 : -1;
      g.play((-5 + R() * 75) * DEG, 0.5 + R() * 0.5, tap);
      ctx.sims++;
      settle(g);
    }
    if (g.state === 'won') { wins++; stars += g.stars; }
  }
  return { win: wins / n, stars: stars / n };
}

// one game of the direct player; the k-th is the same game every time
function directGame(level, k, ctx) {
  const R = rng(424243 + k * 104729);
  for (let i = 0; i < 8; i++) R();
  const g = new Tracked(level), disturbed = watch(g);
  let high = k % 2 === 1;
  while (g.state === 'aim' && g.shotsLeft) {
    const T = g.objs.filter((o) => o.k === 'target');
    if (!T.length) break;
    const q = T[Math.floor(R() * T.length)].body.getPosition(), kind = g.next, before = g.targets;
    const m = aimAt(kind, q.x, q.y, high, 0.85 + R() * 0.15);
    const tap = tapFor(kind, m.t, high);
    const da = (R() * 2 - 1) * 3 * DEG, dp = 1 + (R() * 2 - 1) * 0.04, dt = (R() * 2 - 1) * 0.05;
    g.play(m.a + da, Math.min(1, m.power * dp), tap < 0 ? -1 : Math.max(0.03, tap + dt));
    ctx.sims++;
    settle(g);
    if (g.targets === before) high = !high;
  }
  return { won: g.state === 'won', stars: g.state === 'won' ? g.stars : 0, disturbed: disturbed() };
}

// ---------- the search for a solution ----------

const round = (v, n = 2) => Math.round(v * 10 ** n) / 10 ** n;
const shot = (deg, power, tap) => [round(deg, 1), round(Math.max(0.3, Math.min(1, power)), 3), tap < 0 ? -1 : round(Math.max(0.03, tap))];
const GRID_TAPS = { triple: [0.35, 0.6], bomb: [-1, 0.7], dash: [0.05, 0.45, -1] };

// what is worth trying from this state: aims at targets, dynamite, ropes, pads and the feet of the structure, then a grid
function candidates(g, limit, seed) {
  const kind = g.next, R = rng(seed);
  const points = [];
  for (const o of g.objs) if (o.k === 'target' || o.k === 'tnt') points.push(o.body.getPosition());
  for (const r of g.ropes || []) {
    if (r.dead || !r.o?.body) continue;
    const q = r.o.body.getWorldPoint({ x: r.lx, y: r.ly });
    points.push({ x: (r.ax + q.x) / 2, y: (r.ay + q.y) / 2 });
  }
  // the pads, for the shots that have to bounce
  for (const q of g.pads || []) for (const s of [-0.25, 0.25]) points.push({ x: q.x0 + Math.cos(q.a) * q.w * s, y: q.y0 + Math.sin(q.a) * q.w * s });
  const feet = g.objs.filter((o) => o.k !== 'target' && o.k !== 'tnt').map((o) => o.body.getPosition()).sort((a, b) => a.y - b.y || a.x - b.x);
  const taken = [];
  for (const p of feet) if (taken.length < 3 && taken.every((q) => Math.abs(q.x - p.x) > 1)) taken.push(p);
  points.push(...taken);

  const aimed = [], grid = [];
  for (const p of points) {
    for (const [high, power] of [[false, 1], [true, 0], [false, 0.82]]) {
      const m = aimAt(kind, p.x, p.y, high, power);
      const taps = kind === 'triple' ? [m.t * 0.5, m.t * 0.75] : kind === 'bomb' ? [m.t * 0.95, -1] : [tapFor(kind, m.t, high)];
      for (const tap of taps) aimed.push(shot(m.a / DEG, m.power, tap));
    }
  }
  const taps = GRID_TAPS[kind] || [-1];
  for (let a = -10, i = 0; a <= 75; a += 5, i++) {
    [0.55, 0.7, 0.85, 1].forEach((p, j) => {
      if (limit === Infinity) for (const t of taps) grid.push(shot(a, p, t));
      else grid.push(shot(a, p, taps[(i + j) % taps.length]));
    });
  }
  const mix = (list) => {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  if (limit === Infinity) return aimed.concat(grid);
  // a limited look: three aimed to two from the grid
  mix(aimed); mix(grid);
  const out = [];
  while (out.length < limit && (aimed.length || grid.length)) {
    out.push(...aimed.splice(0, 3), ...grid.splice(0, 2));
  }
  return out.slice(0, limit);
}

function evaluate(level, shots, ctx) {
  const g = replay(level, shots, ctx);
  let value = (g.targetsAll - g.targets) * 1000 + g.broken * 15;
  for (const o of g.objs) {
    const p = o.body.getPosition();
    value += (o.max - o.hp) * 5 + Math.min(1, Math.hypot(p.x - o.x0, p.y - o.y0)) * 2;
  }
  for (const r of g.ropes || []) if (r.dead) value += 30;
  return { shots, won: g.state === 'won', stars: g.stars, value, key: `${g.targets}/${g.broken}/${Math.round(value / 8)}` };
}

const near = (a, b, da, dp) => Math.abs(a[0] - b[0]) <= da && Math.abs(a[1] - b[1]) <= dp;

// the best states to go on from: high in value, not all the same
function pickBeam(results, width) {
  const out = [];
  for (const r of [...results].sort((a, b) => b.value - a.value)) {
    if (out.length >= width) break;
    const last = r.shots.length - 1;
    if (out.some((q) => q.key === r.key || (near(q.shots[0], r.shots[0], 4, 0.08) && near(q.shots[last], r.shots[last], 4, 0.08)))) continue;
    out.push(r);
  }
  return out;
}

function neighbours(shots, da = 2.5, dp = 0.05) {
  const [a, p, t] = shots[shots.length - 1], head = shots.slice(0, -1);
  const list = [[da, 0], [-da, 0], [0, dp], [0, -dp], [da, dp], [-da, -dp], [da, -dp], [-da, dp]].map(([x, y]) => shot(a + x, p + y, t));
  if (t >= 0) list.push(shot(a, p, t + 0.12), shot(a, p, t - 0.12));
  return list.map((s) => [...head, s]);
}

// shortest first: every win of the first depth that has one (null — none found)
function search(level, mode, ctx) {
  let beam = [{ shots: [] }];
  const total = level.shots.length;
  for (let depth = 1; depth <= total; depth++) {
    const results = [], wins = [];
    const tryShots = (shots) => {
      const r = evaluate(level, shots, ctx);
      results.push(r);
      if (r.won) wins.push(r);
    };
    const width = depth === 1 ? mode.depth1 : mode.width[Math.min(depth, mode.width.length - 1)];
    beam.forEach((node, n) => {
      const g = replay(level, node.shots, ctx);
      if (g.state !== 'aim') return;
      for (const s of candidates(g, width, 77 + depth * 1009 + n)) {
        tryShots([...node.shots, s]);
        // the quick look only wants the depth: a few wins are enough
        if (!mode.refine && wins.length >= 2) break;
      }
    });
    if (!wins.length && mode.refine) for (const r of pickBeam(results, 3)) for (const s of neighbours(r.shots)) tryShots(s);
    if (wins.length) return { depth, wins };
    if (depth === total || !results.length) break;
    beam = pickBeam(results, mode.beam[Math.min(depth + 1, mode.beam.length - 1)]);
  }
  return { depth: null, wins: [] };
}

// ---------- the hand ----------

// share of wins of the shots when every one of them is a little off; stops once it can't beat `beat`
function steadiness(level, shots, n, ctx, beat = -1) {
  let wins = 0;
  for (let k = 0; k < n; k++) {
    if ((wins + n - k) / n <= beat) return -1;
    const R = rng(31337 + k * 65537);
    for (let i = 0; i < 8; i++) R();
    const g = new Tracked(level);
    for (const [a, p, t] of shots) {
      if (g.state !== 'aim') break;
      g.play((a + (R() * 2 - 1) * 1.5) * DEG, Math.min(1, p * (1 + (R() * 2 - 1) * 0.025)), t);
      ctx.sims++;
    }
    settle(g);
    if (g.state === 'won') wins++;
  }
  return wins / n;
}

// of the wins, the one a hand holds best: try the ones with most wins around them
function steadiest(level, wins, mode, ctx) {
  const crowd = wins.map((w) => ({ w, n: wins.filter((q) => q.shots.every((s, i) => near(s, w.shots[i], 5.5, 0.16))).length }));
  crowd.sort((a, b) => b.n - a.n || b.w.stars - a.w.stars);
  const tried = [];
  for (const { w } of crowd) {
    if (tried.length >= 5) break;
    if (tried.some((q) => q.shots.every((s, i) => near(s, w.shots[i], 5, 0.12)))) continue;
    tried.push(w);
  }
  let best = null;
  for (const w of tried) {
    const aim = steadiness(level, w.shots, mode.samples, ctx, best ? best.aim : -1);
    if (!best || aim > best.aim) best = { shots: w.shots, stars: w.stars, aim };
  }
  // one step towards the middle of the window
  if (best.aim < 0.85) {
    for (const s of neighbours(best.shots, 1.5, 0.025).slice(0, 4)) {
      const r = evaluate(level, s, ctx);
      if (!r.won) continue;
      const aim = steadiness(level, s, mode.samples, ctx, best.aim);
      if (aim > best.aim) best = { shots: s, stars: r.stars, aim };
    }
  }
  return best;
}

// how many different first shots there are among the wins (single linkage in angle and power)
function countWays(wins) {
  const first = wins.map((w) => w.shots[0]), seen = new Array(first.length).fill(false);
  let n = 0;
  for (let i = 0; i < first.length; i++) {
    if (seen[i]) continue;
    n++;
    const stack = [i];
    seen[i] = true;
    while (stack.length) {
      const a = first[stack.pop()];
      first.forEach((b, j) => { if (!seen[j] && near(a, b, 6, 0.16)) { seen[j] = true; stack.push(j); } });
    }
  }
  return n;
}

// ---------- what stands and what is extra ----------

// does anything move, fall or break in `seconds` without a shot
export function isStable(level, seconds = 10) {
  const g = new Tracked(level);
  const at = g.objs.map((o) => { const p = o.body.getPosition(); return { o, x: p.x, y: p.y, a: o.body.getAngle() }; });
  const targets = g.targetsAll;
  const moved = () => at.some(({ o, x, y, a }) => {
    if (o.dead) return true;
    const p = o.body.getPosition();
    // against where it was put, too: the settling before the level starts must not hide a fall
    return Math.hypot(p.x - x, p.y - y) > 0.03 || Math.abs(p.x - o.x0) > 0.03 || Math.abs(p.y - o.y0) > 0.12
      || Math.abs(o.body.getAngle() - a) > 0.05;
  });
  if (moved()) return false;
  for (let k = 1; k <= seconds / STEP; k++) {
    g.step();
    g.events.length = 0;
    if (k % 30 === 0 && (moved() || g.broken || g.targets < targets)) return false;
  }
  return true;
}

// groups of loose items that lean on each other (ground and rocks don't join them)
function groups(level) {
  const g = new Tracked(level), up = new Map();
  const find = (i) => { while (up.get(i) !== i) i = up.get(i); return i; };
  for (let b = g.world.getBodyList(); b; b = b.getNext()) if (b.itemIndex !== undefined && b.isDynamic()) up.set(b.itemIndex, b.itemIndex);
  g.step();
  for (let c = g.world.getContactList(); c; c = c.getNext()) {
    const a = c.getFixtureA().getBody().itemIndex, b = c.getFixtureB().getBody().itemIndex;
    if (c.isTouching() && up.has(a) && up.has(b)) up.set(find(a), find(b));
  }
  const out = new Map();
  for (const i of up.keys()) { const r = find(i); if (!out.has(r)) out.set(r, []); out.get(r).push(i); }
  return [...out.values()].map((v) => v.sort((a, b) => a - b)).filter((v) => v.length > 1);
}

function findIdle(level, games, best, mode, ctx) {
  const n = games.length, wins = games.filter((g) => g.won).length;
  let solution = null;
  if (best) {
    const g = new Tracked(level), disturbed = watch(g);
    for (const s of best.shots) { if (g.state !== 'aim') break; g.play(...radOf(s)); ctx.sims++; }
    solution = disturbed();
  }
  const limit = ctx.sims + mode.idleShots;
  const idle = new Set();
  // can the level do without these items
  const without = (set) => {
    if (set.some((i) => level.items[i].k === 'target')) return false;
    const hit = games.map((g, k) => (set.some((i) => g.disturbed.has(i)) ? k : -1)).filter((k) => k >= 0);
    const inSolution = !!solution && set.some((i) => solution.has(i));
    if (hit.length > n * 0.35) return false;   // in the thick of it
    const rest = { ...level, items: level.items.filter((_, i) => !set.includes(i)) };
    if (!isStable(rest, 5)) return false;      // it holds something up
    if (inSolution) {
      if (ctx.sims >= limit) return false;
      if (steadiness(rest, best.shots, 12, ctx) < best.aim - 0.15) return false;
    }
    if (hit.length) {
      if (ctx.sims >= limit) return false;
      let now = wins;
      for (const k of hit) now += directGame(rest, k, ctx).won - games[k].won;
      if (Math.abs(now - wins) > Math.max(1, n * 0.03)) return false;
    }
    return true;
  };
  for (const set of groups(level)) if (without(set)) for (const i of set) idle.add(i);
  const order = level.items.map((_, i) => i).filter((i) => !idle.has(i))
    .map((i) => [i, games.filter((g) => g.disturbed.has(i)).length]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [i] of order) if (without([i])) idle.add(i);
  return [...idle].sort((a, b) => a - b);
}

// ---------- the measure ----------

// One number, roughly 0 (anyone, first try) to 12 (very hard):
//   1.5 per shot the best way needs beyond the first (up to three)  — planning
//   3 × how often the direct player fails                           — the answer is not in plain sight
//   1.5 × how often that player misses three stars                  — nor is the good answer
//   2 × (1 − aim)                                                   — the answer is fiddly
//   1 / ways                                                        — and there is only one of it
// No way found counts as one shot more than the level gives, aim 0.
export function difficulty({ depth, direct, aim, ways }, shots) {
  const d = depth ?? shots + 1;
  return round(1.5 * Math.min(3, d - 1) + 3 * (1 - direct.win) + 1.5 * (1 - direct.three)
    + 2 * (1 - (depth ? aim ?? 0.5 : 0)) + (depth ? 1 / Math.max(1, ways ?? 2) : 1));
}

// opts.quick: random, direct, stable and a rough depth only (score then assumes a middling aim)
export function measureLevel(level, opts = {}) {
  const t0 = performance.now(), ctx = { sims: 0 };
  const mode = { ...(opts.quick ? QUICK : FULL) };
  const stable = isStable(level);
  const random = randomPlayer(level, mode.random, ctx);
  const games = [];
  for (let k = 0; k < mode.direct; k++) games.push(directGame(level, k, ctx));
  const direct = { win: games.filter((g) => g.won).length / games.length, three: games.filter((g) => g.stars === 3).length / games.length };

  const found = search(level, mode, ctx);
  let { depth } = found, best = null, aim = null, ways = null, idle = null;
  // the players may have stumbled on nothing shorter than the search, so its depth stands
  if (!opts.quick) {
    if (depth) {
      best = steadiest(level, found.wins, mode, ctx);
      aim = best.aim;
      ways = countWays(found.wins);
    } else { aim = 0; ways = 0; }
    idle = findIdle(level, games, best, mode, ctx);
  } else if (depth) best = found.wins[0];
  const out = {
    random, direct, depth, shots: best?.shots ?? null, stars: best?.stars ?? 0, aim, ways, idle, stable,
  };
  out.score = difficulty(out, level.shots.length);
  out.sims = ctx.sims;
  out.ms = Math.round(performance.now() - t0);
  return out;
}

// ---------- how alike two layouts are ----------

// the pieces of a level, x measured from their middle; mirror turns the structure over
function pieces(level, mirror) {
  const mid = level.items.reduce((s, it) => s + it.x, 0) / (level.items.length || 1);
  const m = mirror ? -1 : 1;
  return level.items.map((it) => ({
    k: it.k, mat: it.mat || '', helmet: !!it.helmet, x: (it.x - mid) * m, y: it.y, w: it.w || 0, h: it.h || 0, r: it.r || 0,
    flip: it.k === 'tri' ? !!it.flip !== mirror : false, a: (it.a || 0) * m,
    hang: (it.hang || []).map((q) => ({ x: (q.x - it.x) * m, y: q.y - it.y })).sort((a, b) => a.x - b.x || a.y - b.y),
  }));
}
// 0 — the same piece in the same place, 1 — nothing in common
function pairCost(a, b, dx) {
  if (a.k !== b.k) return 1;
  let c = Math.hypot(a.x + dx - b.x, a.y - b.y) / 1.5 + (Math.abs(a.w - b.w) + Math.abs(a.h - b.h) + 2 * Math.abs(a.r - b.r)) / 2
    + Math.abs(a.a - b.a) / 2;
  if (a.mat !== b.mat || a.helmet !== b.helmet) c += 0.4;
  if (a.flip !== b.flip) c += 0.2;
  if (a.hang.length !== b.hang.length) c += 0.4;
  else a.hang.forEach((q, i) => { c += Math.hypot(q.x - b.hang[i].x, q.y - b.hang[i].y) / 4; });
  return c < 1e-6 ? 0 : Math.min(1, c);
}
// the cheapest matching of two sets, a spare piece costs 1 (Hungarian algorithm)
function matching(A, B, dx) {
  const n = Math.max(A.length, B.length);
  const cost = (i, j) => (i < A.length && j < B.length ? pairCost(A[i], B[j], dx) : 1);
  const u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const min = new Array(n + 1).fill(Infinity), used = new Array(n + 1).fill(false);
    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const c = cost(i0 - 1, j - 1) - u[i0] - v[j];
        if (c < min[j]) { min[j] = c; way[j] = j0; }
        if (min[j] < delta) { delta = min[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else min[j] -= delta;
      }
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  let sum = 0;
  for (let j = 1; j <= n; j++) sum += cost(p[j] - 1, j - 1);
  return sum / (n || 1);
}
// distance between the layouts of two levels, 0..1; 0 — the same structure, maybe mirrored or moved sideways
export function alike(levelA, levelB) {
  const B = pieces(levelB, false);
  let best = 1;
  for (const mirror of [false, true]) {
    const A = pieces(levelA, mirror);
    // shifts to try: middle on middle, and any piece of A onto a like piece of B (a spare piece moves the middle)
    const shifts = new Set([0]);
    for (const a of A.slice(0, 6)) for (const b of B) if (a.k === b.k && a.mat === b.mat && Math.abs(a.y - b.y) < 0.2) shifts.add(round(b.x - a.x, 4));
    for (const dx of shifts) best = Math.min(best, matching(A, B, dx));
  }
  return round(best, 3);
}

// ---------- command line ----------

const COLS = ['level', 'shots', 'rnd', 'rnd*', 'dir', 'dir3', 'depth', 'aim', 'ways', 'idle', 'stable', 'score', 'sims', 's', 'solution'];
function row(name, level, r) {
  const f = (v) => (v === null || v === undefined ? '-' : v.toFixed(2));
  return [name, level.shots.length, f(r.random.win), f(r.random.stars), f(r.direct.win), f(r.direct.three), r.depth ?? '-', f(r.aim), r.ways ?? '-',
    r.idle ? r.idle.join(',') || '.' : '-', r.stable ? 'y' : 'NO', r.score, r.sims, (r.ms / 1000).toFixed(1), JSON.stringify(r.shots)].join('\t');
}

async function main(argv) {
  const opts = { jobs: 1, quick: false, file: null, json: null }, numbers = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--quick') opts.quick = true;
    else if (a === '--file') opts.file = argv[++i];
    else if (a === '--json') opts.json = argv[++i];
    else if (a === '--jobs') opts.jobs = Math.max(1, Number(argv[++i]) || 1);
    else if (/^\d+$/.test(a)) numbers.push(Number(a));
    else throw new Error(`unknown argument: ${a}`);
  }
  const source = opts.file ? JSON.parse(readFileSync(opts.file, 'utf8')) : LEVELS;
  const list = (numbers.length ? numbers : source.map((_, i) => i + 1)).map((n) => {
    const e = source[n - 1];
    if (!e) throw new Error(`no level ${n}`);
    return { n, name: e.name ?? String(n), level: e.level ?? e };
  });
  const results = new Array(list.length);
  console.log(COLS.join('\t'));
  let next = 0, printed = 0;
  const flush = () => {
    while (printed < list.length && results[printed]) { console.log(row(list[printed].name, list[printed].level, results[printed])); printed++; }
  };
  await Promise.all(Array.from({ length: Math.min(opts.jobs, list.length) }, async () => {
    while (next < list.length) {
      const i = next++;
      results[i] = await new Promise((resolve, reject) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { level: list[i].level, quick: opts.quick } });
        w.on('message', resolve);
        w.on('error', reject);
        w.on('exit', (c) => { if (c) reject(new Error(`worker exit ${c}`)); });
      });
      flush();
    }
  }));
  if (opts.json) writeFileSync(opts.json, JSON.stringify(list.map((e, i) => ({ n: e.n, name: e.name, ...results[i] })), null, 1) + '\n');
}

if (!isMainThread && workerData?.level) parentPort.postMessage(measureLevel(workerData.level, { quick: workerData.quick }));
else if (isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
