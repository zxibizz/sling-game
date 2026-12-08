// The rules, without the page: a level is a world of planck.js bodies (Box2D, MIT; public/vendor/planck.mjs) — blocks
// of glass, wood and stone, round stones, wedges, rocks that never move, and the targets (gems). A shot is pulled back
// from the sling and flies; what it hits takes damage from the contact's impulse, and a block whose damage passes its
// strength breaks. The level is won when every target is broken (or has fallen off the field), with stars for the
// shots left; it is lost when the shots are spent and the world has come to rest with a target still standing.
//
// The world steps at a fixed 1/60 s whatever the frame rate, so a shot replays the same in the browser and in the
// tests (tools/solve.mjs finds a way through every level, test/core.test.js replays it). The y axis points up, the
// ground is y = 0, units are metres: a crate is 0.8.
import { World, Vec2, Box, Circle, Polygon, Edge } from './vendor/planck.mjs';
import { LEVELS } from './levels.js';

export const STEP = 1 / 60;
export const G = 10;
export const VW = 12.4;                     // the width the screen always shows: from x = 0 to 12.4
export const SLING = { x: 1.5, y: 2.1 };    // where a shot rests in the sling
export const VMAX = 14;                   // the speed of a full pull, m/s
export const MAX_PULL = 1.35;               // how far a full pull draws the shot back, m
const SETTLE = 45;                          // steps before the level starts: blocks find their rest, no damage
const OUT = { x0: -4, x1: VW + 5, y0: -4 };

// strength: damage it takes to break; th: a push under this does nothing (resting weight, a gentle bump)
export const MAT = {
  glass: { density: 0.9, friction: 0.35, restitution: 0.1, hp: 1.4, th: 0.55 },
  wood: { density: 0.75, friction: 0.65, restitution: 0.05, hp: 3.6, th: 0.7 },
  stone: { density: 2.2, friction: 0.85, restitution: 0.02, hp: 24, th: 1.2 },
  gem: { density: 0.8, friction: 0.6, restitution: 0.1, hp: 1.8, th: 0.6 },
  rock: { density: 0, friction: 0.9, restitution: 0.05 },
};
// the shots: ball — plain; heavy — a big stone ball that goes through stone; triple — splits into three at a tap;
// bomb — goes off at a tap or a moment after it touches anything
export const SHOT = {
  ball: { r: 0.36, density: 4, restitution: 0.25 },
  heavy: { r: 0.5, density: 6.5, restitution: 0.1 },
  triple: { r: 0.3, density: 4, restitution: 0.25 },
  bomb: { r: 0.4, density: 3.5, restitution: 0.2 },
};
const SPLIT_ANGLE = 0.2, FUSE = 0.35, BOOM_R = 3, BOOM_IMP = 9, BOOM_DMG = 20;
// a block's strength grows with its size: a slab takes more than a chip
const strength = (mat, area) => MAT[mat].hp * (0.55 + 0.7 * Math.min(2, area));

// small seeded random for the level's extras (view only uses its own)
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// the speed of a pull: angle (radians, 0 — straight ahead, up is positive), power 0..1
export function launchVelocity(angle, power) {
  const v = VMAX * Math.max(0, Math.min(1, power));
  return { x: Math.cos(angle) * v, y: Math.sin(angle) * v };
}
// the first stretch of the flight (no air, the same gravity): what the aim shows
export function preview(angle, power, n = 9, span = 0.6) {
  const v = launchVelocity(angle, power), p0 = pullPoint(angle, power), out = [];
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * span;
    out.push({ x: p0.x + v.x * t, y: p0.y + v.y * t - 0.5 * G * t * t });
  }
  return out;
}
// where the shot sits while pulled: back from the sling against the aim
export function pullPoint(angle, power) {
  const d = MAX_PULL * Math.max(0, Math.min(1, power));
  return { x: SLING.x - Math.cos(angle) * d, y: Math.max(0.35, SLING.y - Math.sin(angle) * d) };
}

let nextId = 1;
export class Game {
  // level: an index into LEVELS (or a level object, for tests)
  constructor(level) {
    this.level = typeof level === 'number' ? level : -1;
    const L = typeof level === 'number' ? LEVELS[level] : level;
    this.def = L;
    this.world = new World({ gravity: new Vec2(0, -G) });
    this.objs = [];           // every body of the level that can move or break, alive
    this.rocks = [];          // the rocks: they never move (the view draws them once)
    this.shots = [];          // shots in flight
    this.queue = L.shots.slice();
    this.total = L.shots.length;
    this.events = [];
    this.state = 'aim';       // aim, fly, wait (shots spent, the world settling), won, failed
    this.time = 0; this.acc = 0; this.waitT = 0; this.endT = 0;
    this.stars = 0; this.broken = 0;
    this.armed = false;
    this.pending = [];        // breaks found during a step, done after it
    this.hits = new Map();    // the hardest knock of each material during a step, for the sounds
    const ground = this.world.createBody();
    ground.createFixture(new Edge(new Vec2(-40, 0), new Vec2(80, 0)), { friction: 0.9, restitution: 0.05 });
    ground.setUserData({ k: 'ground', mat: 'rock' });
    for (const it of L.items) this.add(it);
    this.targets = this.objs.filter((o) => o.k === 'target').length;
    this.targetsAll = this.targets;
    this.world.on('post-solve', (c, imp) => this.solve(c, imp));
    for (let i = 0; i < SETTLE; i++) this.world.step(STEP, 10, 8);
    for (const o of this.objs) o.body.setLinearVelocity(new Vec2(0, 0)), o.body.setAngularVelocity(0);
    this.armed = true;
    this.events.length = 0;
  }

  add(it) {
    const mat = it.k === 'target' ? 'gem' : it.mat;
    const m = MAT[mat];
    const body = this.world.createBody({ type: it.k === 'rock' ? 'static' : 'dynamic', position: new Vec2(it.x, it.y), angle: it.a || 0 });
    let shape, area;
    if (it.k === 'ball') { shape = new Circle(it.r); area = Math.PI * it.r * it.r; }
    else if (it.k === 'target') {
      const r = it.r, pts = [];
      for (let i = 0; i < 6; i++) pts.push(new Vec2(Math.cos(i * Math.PI / 3) * r, Math.sin(i * Math.PI / 3) * r));
      shape = new Polygon(pts); area = 2.6 * r * r;
    } else if (it.k === 'tri') {
      // a wedge: the right angle at the bottom left (it.flip — at the bottom right)
      const hw = it.w / 2, hh = it.h / 2, f = it.flip ? -1 : 1;
      shape = new Polygon(f > 0 ? [new Vec2(-hw, -hh), new Vec2(hw, -hh), new Vec2(-hw, hh)] : [new Vec2(-hw, -hh), new Vec2(hw, -hh), new Vec2(hw, hh)]);
      area = it.w * it.h / 2;
    } else { shape = new Box(it.w / 2, it.h / 2); area = it.w * it.h; }
    body.createFixture(shape, { density: m.density, friction: m.friction, restitution: m.restitution });
    const o = { id: nextId++, k: it.k, mat, x0: it.x, y0: it.y, w: it.w || 0, h: it.h || 0, r: it.r || 0, flip: !!it.flip, body, hp: 0, max: 0, dead: false, knock: 0 };
    if (it.k === 'rock') { this.rocks.push(o); body.setUserData(o); return o; }
    o.max = o.hp = mat === 'gem' ? m.hp : strength(mat, area);
    body.setUserData(o);
    this.objs.push(o);
    return o;
  }

  get shotsLeft() { return this.queue.length; }
  get next() { return this.queue[0] || null; }

  // the pull is let go: angle and power as in launchVelocity
  launch(angle, power) {
    if (this.state !== 'aim' || !this.queue.length || power < 0.08) return false;
    const kind = this.queue.shift(), s = SHOT[kind], p = pullPoint(angle, power), v = launchVelocity(angle, power);
    this.spawnShot(kind, p, v, s.r);
    this.state = 'fly';
    this.events.push({ type: 'launch', kind, power });
    return true;
  }
  spawnShot(kind, p, v, r) {
    const s = SHOT[kind];
    const body = this.world.createBody({ type: 'dynamic', position: new Vec2(p.x, p.y), bullet: true, angularDamping: 0.4 });
    body.createFixture(new Circle(r), { density: s.density, friction: 0.6, restitution: s.restitution });
    body.setLinearVelocity(new Vec2(v.x, v.y));
    const o = { id: nextId++, k: 'shot', kind, r, body, age: 0, still: 0, touched: false, fuse: -1, used: false, dead: false, trail: [] };
    body.setUserData(o);
    this.shots.push(o);
    return o;
  }
  // a tap while a shot flies: the triple splits, the bomb goes off
  act() {
    if (this.state !== 'fly' && this.state !== 'wait' && this.state !== 'won') return false;
    const o = this.shots.find((s) => !s.used && !s.dead && (s.kind === 'triple' || s.kind === 'bomb'));
    if (!o) return false;
    o.used = true;
    if (o.kind === 'triple') {
      const p = o.body.getPosition(), v = o.body.getLinearVelocity();
      const sp = Math.hypot(v.x, v.y), a = Math.atan2(v.y, v.x);
      for (const d of [-SPLIT_ANGLE, SPLIT_ANGLE]) {
        const n = { x: -Math.sin(a + d), y: Math.cos(a + d) };
        const twin = this.spawnShot('triple', { x: p.x + n.x * Math.sign(d) * 0.45, y: p.y + n.y * Math.sign(d) * 0.45 }, { x: Math.cos(a + d) * sp, y: Math.sin(a + d) * sp }, o.r);
        twin.used = true; twin.age = o.age;
      }
      o.body.setLinearVelocity(new Vec2(Math.cos(a) * sp, Math.sin(a) * sp));
      this.events.push({ type: 'split', x: p.x, y: p.y });
    } else this.boom(o);
    return true;
  }
  boom(o) {
    const c = o.body.getPosition(), cx = c.x, cy = c.y;
    o.dead = true;
    this.world.destroyBody(o.body);
    for (const b of this.objs) {
      if (b.dead) continue;
      const p = b.body.getPosition(), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d > BOOM_R) continue;
      const f = 1 - d / BOOM_R, k = d > 0.01 ? 1 / d : 0;
      b.body.applyLinearImpulse(new Vec2(dx * k * BOOM_IMP * f * Math.sqrt(b.body.getMass()), (dy * k + 0.35) * BOOM_IMP * f * Math.sqrt(b.body.getMass())), b.body.getWorldCenter(), true);
      this.hurt(b, BOOM_DMG * f, true);
    }
    this.events.push({ type: 'boom', x: cx, y: cy, r: BOOM_R });
  }

  solve(contact, imp) {
    if (!this.armed) return;
    const a = contact.getFixtureA().getBody().getUserData(), b = contact.getFixtureB().getBody().getUserData();
    const pc = contact.getManifold().pointCount;
    let n = 0;
    for (let i = 0; i < pc; i++) n += imp.normalImpulses[i];
    if (a.k === 'shot') this.touch(a, b);
    if (b.k === 'shot') this.touch(b, a);
    if (n < 0.3) return;
    this.hurt(a, n - (MAT[a.mat]?.th ?? 0), false);
    this.hurt(b, n - (MAT[b.mat]?.th ?? 0), false);
    // a knock to be heard: the material that sounds is the softer one of the two (a shot sounds like what it hits)
    const m = a.k === 'shot' ? b.mat : b.k === 'shot' ? a.mat : (a.k === 'ground' ? b.mat : a.mat);
    if (n > 1.2 && (this.hits.get(m) || 0) < n) this.hits.set(m, n);
  }
  touch(s, other) {
    if (!s.touched && other.k !== 'shot') {
      s.touched = true;
      if (s.kind === 'bomb' && !s.used) s.fuse = FUSE;
    }
  }
  hurt(o, d, blast) {
    if (d <= 0 || !o || o.dead || (o.k !== 'block' && o.k !== 'ball' && o.k !== 'tri' && o.k !== 'target') || o.hp <= 0) return;
    o.hp -= d;
    o.knock = Math.min(1, o.knock + d / o.max);
    if (o.hp <= 0) this.pending.push(o);
  }

  // the world: dt of real time, stepped in fixed steps
  advance(dt) {
    this.acc = Math.min(this.acc + dt, STEP * 6);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(); }
  }
  step() {
    this.time += STEP;
    this.world.step(STEP, 10, 8);
    for (const o of this.pending) this.breakUp(o);
    this.pending.length = 0;
    for (const [mat, n] of this.hits) this.events.push({ type: 'hit', mat, k: Math.min(1, n / 9) });
    this.hits.clear();
    for (const o of this.objs) {
      if (o.knock > 0) o.knock = Math.max(0, o.knock - STEP * 3);
      if (o.dead) continue;
      const p = o.body.getPosition();
      if (p.x < OUT.x0 || p.x > OUT.x1 || p.y < OUT.y0) this.breakUp(o, true);
    }
    if (this.objs.some((o) => o.dead)) this.objs = this.objs.filter((o) => !o.dead);
    // the shots: done when they rest, leave the field or have flown long enough
    for (const s of this.shots) {
      if (s.dead) continue;
      s.age += STEP;
      const p = s.body.getPosition(), v = s.body.getLinearVelocity();
      if (s.trail.length === 0 || Math.hypot(p.x - s.trail[s.trail.length - 1].x, p.y - s.trail[s.trail.length - 1].y) > 0.55) {
        if (!s.touched) { s.trail.push({ x: p.x, y: p.y }); if (s.trail.length > 40) s.trail.shift(); }
      }
      if (s.fuse >= 0) { s.fuse -= STEP; if (s.fuse < 0) { s.used = true; this.boom(s); continue; } }
      s.still = Math.hypot(v.x, v.y) < 0.6 ? s.still + STEP : 0;
      const out = p.x < OUT.x0 || p.x > OUT.x1 || p.y < OUT.y0;
      if (out || s.still > 0.5 || s.age > 6.5) {
        if (s.kind === 'bomb' && !s.used && !out) { s.used = true; this.boom(s); continue; }
        s.dead = true;
        this.world.destroyBody(s.body);
        if (!out) this.events.push({ type: 'poof', x: p.x, y: p.y, r: s.r, kind: s.kind });
      }
    }
    if (this.shots.some((s) => s.dead)) this.shots = this.shots.filter((s) => !s.dead);
    // the end
    if (this.state === 'won' || this.state === 'failed') { this.endT += STEP; return; }
    if (this.targets <= 0) {
      this.state = 'won'; this.endT = 0;
      const left = this.queue.length;
      this.stars = left >= 2 ? 3 : left === 1 ? 2 : 1;
      this.events.push({ type: 'won', stars: this.stars });
      return;
    }
    if (this.state === 'fly' && this.shots.length === 0) {
      if (this.queue.length) { this.state = 'aim'; this.events.push({ type: 'ready', kind: this.queue[0] }); }
      else { this.state = 'wait'; this.waitT = 0; }
    }
    if (this.state === 'wait') {
      this.waitT += STEP;
      const moving = this.objs.some((o) => o.body.isAwake() && Math.hypot(o.body.getLinearVelocity().x, o.body.getLinearVelocity().y) > 0.15);
      if ((!moving && this.waitT > 1.2) || this.waitT > 6) { this.state = 'failed'; this.endT = 0; this.events.push({ type: 'failed' }); }
    }
  }
  breakUp(o, fell = false) {
    if (o.dead) return;
    o.dead = true;
    const p = o.body.getPosition(), v = o.body.getLinearVelocity();
    this.events.push({ type: o.k === 'target' ? 'pop' : 'break', k: o.k, mat: o.mat, x: p.x, y: p.y, a: o.body.getAngle(), w: o.w, h: o.h, r: o.r, flip: o.flip, vx: v.x, vy: v.y, fell });
    this.world.destroyBody(o.body);
    if (o.k === 'target') this.targets--;
    else this.broken++;
  }

  // run headless until the shot in flight is done (for the solver and the tests); split: seconds after the launch
  // to tap (a triple), or -1
  play(angle, power, split = 0.5) {
    if (!this.launch(angle, power)) return false;
    let t = 0;
    while (this.state === 'fly' || this.state === 'wait') {
      this.step(); t += STEP;
      if (split >= 0 && t >= split && t < split + STEP * 1.5) this.act();
      this.events.length = 0;
      if (t > 30) break;
    }
    return true;
  }
}
