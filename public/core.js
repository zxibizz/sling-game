// The rules, without the page: a level is a world of planck.js bodies (Box2D, MIT; public/vendor/planck.mjs) — blocks
// of glass, wood and stone, round stones, wedges, rocks that never move, and the targets (gems). A shot is pulled back
// from the sling and flies; what it hits takes damage from the contact's impulse, and a block whose damage passes its
// strength breaks. The level is won when every target is broken (or has fallen off the field), with stars for the
// shots left; it is lost when the shots are spent and the world has come to rest with a target still standing.
//
// The world steps at a fixed 1/60 s whatever the frame rate, so a shot replays the same in the browser and in the
// tests (tools/solve.mjs finds a way through every level, test/core.test.js replays it). The y axis points up, the
// ground is y = 0, units are metres: a crate is 0.8.
//
// Things with rules of their own: TNT (a crate that goes off a moment after it breaks), a target in a helmet (only
// some blows count), a pad (throws back what lands on its top), ropes (hang: a shot or a blast cuts them) and the
// dash shot (a tap: faster, and through wood). Everything happens in the fixed step, so it replays the same too.
import { World, Vec2, Box, Circle, Polygon, Edge, RopeJoint } from './vendor/planck.mjs';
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
  glass: { density: 0.9, friction: 0.35, restitution: 0.1, hp: 1.8, th: 0.55 },
  wood: { density: 0.75, friction: 0.65, restitution: 0.05, hp: 8, th: 1.0 },
  stone: { density: 2.2, friction: 0.85, restitution: 0.02, hp: 30, th: 1.5 },
  gem: { density: 0.8, friction: 0.6, restitution: 0.1, hp: 1.8, th: 0.6 },
  rock: { density: 0, friction: 0.9, restitution: 0.05 },
  tnt: { density: 0.8, friction: 0.65, restitution: 0.05, hp: 1.6, th: 0.8 },
};
// the shots: ball — plain; heavy — a big stone ball that goes through stone; triple — splits into three at a tap;
// bomb — goes off at a tap or a moment after it touches anything; dash — a tap before it touches anything sends it
// on much faster, and then it goes through wood and glass
export const SHOT = {
  ball: { r: 0.36, density: 4, restitution: 0.25 },
  heavy: { r: 0.5, density: 6.5, restitution: 0.1 },
  triple: { r: 0.3, density: 4, restitution: 0.25 },
  bomb: { r: 0.4, density: 3.5, restitution: 0.2 },
  dash: { r: 0.32, density: 4, restitution: 0.2 },
};
const SPLIT_ANGLE = 0.2, FUSE = 0.35, BOOM_R = 3, BOOM_IMP = 9, BOOM_DMG = 20;
const TNT_FUSE = 0.12, TNT_R = 2.4, TNT_IMP = 8, TNT_DMG = 17;
// a helmet: which blows get through (impulses in kg·m/s, speeds in m/s)
export const HELMET = {
  heavy: 1.5,     // the heavy shot: any hit but a graze
  blast: 0.35,    // a blast, by closeness 1 - d/R: a bomb within 1.95 m, TNT within 1.56 m
  fall: 6.3,      // landing: the speed down, about a fall of 2 m
  moving: 1.5,    // a piece falling on it moves at least this fast, and
  stone: 2.5,     //   hits this hard if it is stone,
  other: 6,       //   or this hard if it is not
  // (not blows: a helmet is heavy and does not roll well, or a shot would send its wearer off the field)
  density: 2, roll: 6, keep: 0.6,
};
const DASH_V = 22, PIERCE_V = 9, PIERCE_KEEP = 0.75;
const PAD_T = 0.3, PAD_BACK = 0.95;
const CUT_HOLD = 1.2;   // after a rope is cut the shot is not over for this long: the load is still coming down
const PIECES = new Set(['block', 'ball', 'tri', 'tnt', 'target']);

// the closest point of segment a–b to p: [distance, x, y]
function toSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  const x = ax + dx * t, y = ay + dy * t;
  return [Math.hypot(px - x, py - y), x, y];
}
// how close a path p–q comes to a rope a–b: [distance, x, y on the rope]
function segments(px, py, qx, qy, ax, ay, bx, by) {
  const rx = qx - px, ry = qy - py, sx = bx - ax, sy = by - ay, den = rx * sy - ry * sx;
  if (den !== 0) {
    const t = ((ax - px) * sy - (ay - py) * sx) / den, u = ((ax - px) * ry - (ay - py) * rx) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [0, ax + sx * u, ay + sy * u];
  }
  const ends = [toSegment(px, py, ax, ay, bx, by), toSegment(qx, qy, ax, ay, bx, by),
    [toSegment(ax, ay, px, py, qx, qy)[0], ax, ay], [toSegment(bx, by, px, py, qx, qy)[0], bx, by]];
  return ends.reduce((m, e) => (e[0] < m[0] ? e : m));
}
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
    this.pads = [];           // the pads: they never move either
    this.ropes = [];          // { id, ax, ay, o, lx, ly, dead }: from a fixed point to a point of the body o
    this.hook = null;         // the body without a shape the ropes hang from
    this.bounces = new Map(); // what a pad throws back after this step
    this.slowed = new Set();  // dash shots that went through something during this step
    this.braced = new Set();  // helmets a shot rang during this step
    this.piercing = false;    // whether the dash shot's rule is listening (from the first lunge)
    this.hold = 0;            // the shot is not over before this time
    this.par = L.par ?? Math.max(1, L.shots.length - 2);   // shots for three stars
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
    // the velocities before each step are kept only where a rule needs them
    this.track = this.pads.length > 0 || this.objs.some((o) => o.helmet);
    this.world.on('post-solve', (c, imp) => this.solve(c, imp));
    for (let i = 0; i < SETTLE; i++) this.world.step(STEP, 10, 8);
    for (const o of this.objs) o.body.setLinearVelocity(new Vec2(0, 0)), o.body.setAngularVelocity(0);
    this.armed = true;
    this.events.length = 0;
  }

  add(it) {
    if (it.k === 'pad') return this.addPad(it);
    const mat = it.k === 'target' ? 'gem' : it.k === 'tnt' ? 'tnt' : it.mat;
    const w = it.w || (it.k === 'tnt' ? 0.8 : 0), h = it.h || (it.k === 'tnt' ? 0.8 : 0);
    const m = MAT[mat];
    const body = this.world.createBody({ type: it.k === 'rock' ? 'static' : 'dynamic', position: new Vec2(it.x, it.y), angle: it.a || 0, angularDamping: it.helmet ? HELMET.roll : 0 });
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
    } else { shape = new Box(w / 2, h / 2); area = w * h; }
    body.createFixture(shape, { density: it.helmet ? HELMET.density : m.density, friction: m.friction, restitution: m.restitution });
    const o = { id: nextId++, k: it.k, mat, x0: it.x, y0: it.y, w, h, r: it.r || 0, flip: !!it.flip, body, hp: 0, max: 0, dead: false, knock: 0 };
    if (it.k === 'rock') { this.rocks.push(o); body.setUserData(o); return o; }
    o.max = o.hp = mat === 'gem' ? m.hp : strength(mat, area);
    if (it.helmet) { o.helmet = true; o.guard = 0; o.clangT = 0; }
    if (it.k === 'tnt') { o.lit = false; o.fuse = 0; }
    body.setUserData(o);
    this.objs.push(o);
    if (it.hang) this.tie(o, it.hang);
    return o;
  }
  addPad(it) {
    const body = this.world.createBody({ type: 'static', position: new Vec2(it.x, it.y), angle: it.a || 0 });
    body.createFixture(new Box(it.w / 2, PAD_T / 2), { friction: 0.6, restitution: 0.05 });
    const o = { id: nextId++, k: 'pad', mat: 'rock', x0: it.x, y0: it.y, w: it.w, h: PAD_T, a: it.a || 0, body };
    body.setUserData(o);
    this.pads.push(o);
    return o;
  }
  // ropes to the top of the body; `at` — how far from its middle. A rope is as long as the piece is placed.
  tie(o, hang) {
    this.hook ||= this.world.createBody();
    for (const { x, y, at = 0 } of hang) {
      const ly = o.k === 'ball' ? Math.sqrt(Math.max(0, o.r * o.r - at * at)) : o.k === 'target' ? o.r * Math.sqrt(3) / 2 : o.h / 2;
      const b = o.body.getWorldPoint(new Vec2(at, ly));
      const joint = this.world.createJoint(new RopeJoint({ maxLength: Math.hypot(b.x - x, b.y - y), localAnchorA: new Vec2(x, y), localAnchorB: new Vec2(at, ly) }, this.hook, o.body));
      this.ropes.push({ id: nextId++, ax: x, ay: y, o, lx: at, ly, dead: false, joint });
    }
  }
  cut(rope, x, y) {
    rope.dead = true;
    this.world.destroyJoint(rope.joint);
    rope.o.body.setAwake(true);
    this.hold = this.time + CUT_HOLD;
    this.events.push({ type: 'cut', x, y, id: rope.id });
  }
  untie(o) { for (const r of this.ropes) if (r.o === o) r.dead = true; }   // (the joints go with the body)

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
    const o = { id: nextId++, k: 'shot', kind, r, body, age: 0, still: 0, touched: false, fuse: -1, used: false, dead: false, trail: [], px: p.x, py: p.y, pv: { x: v.x, y: v.y }, dashed: false };
    body.setUserData(o);
    this.shots.push(o);
    return o;
  }
  // a tap while a shot flies: the triple splits, the bomb goes off, the dash shot lunges (before it touches anything)
  act() {
    if (this.state !== 'fly' && this.state !== 'wait' && this.state !== 'won') return false;
    const o = this.shots.find((s) => !s.used && !s.dead && (s.kind === 'triple' || s.kind === 'bomb' || (s.kind === 'dash' && !s.touched)));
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
    } else if (o.kind === 'dash') {
      const p = o.body.getPosition(), v = o.body.getLinearVelocity(), a = Math.atan2(v.y, v.x);
      o.body.setLinearVelocity(new Vec2(Math.cos(a) * DASH_V, Math.sin(a) * DASH_V));
      o.dashed = true;
      this.track = true;
      if (!this.piercing) { this.piercing = true; this.world.on('pre-solve', (c) => this.pierce(c)); }
      this.events.push({ type: 'dash', x: p.x, y: p.y, a });
    } else this.boom(o);
    return true;
  }
  boom(o) {
    const c = o.body.getPosition(), cx = c.x, cy = c.y;
    o.dead = true;
    this.world.destroyBody(o.body);
    this.blast(cx, cy, BOOM_R, BOOM_IMP, BOOM_DMG);
    this.events.push({ type: 'boom', x: cx, y: cy, r: BOOM_R });
  }
  // TNT whose fuse has run out
  explode(o) {
    const c = o.body.getPosition(), cx = c.x, cy = c.y;
    o.dead = true;
    this.untie(o);
    this.world.destroyBody(o.body);
    this.broken++;
    this.blast(cx, cy, TNT_R, TNT_IMP, TNT_DMG);
    this.events.push({ type: 'boom', x: cx, y: cy, r: TNT_R, tnt: true });
  }
  blast(cx, cy, R, imp, dmg) {
    for (const r of this.ropes) {
      if (r.dead) continue;
      const b = r.o.body.getWorldPoint(new Vec2(r.lx, r.ly));
      const [d, x, y] = toSegment(cx, cy, r.ax, r.ay, b.x, b.y);
      if (d <= R) this.cut(r, x, y);
    }
    for (const b of this.objs) {
      if (b.dead) continue;
      const p = b.body.getPosition(), dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
      if (d > R) continue;
      const f = 1 - d / R, k = d > 0.01 ? 1 / d : 0;
      b.body.applyLinearImpulse(new Vec2(dx * k * imp * f * Math.sqrt(b.body.getMass()), (dy * k + 0.35) * imp * f * Math.sqrt(b.body.getMass())), b.body.getWorldCenter(), true);
      if (!b.helmet) this.hurt(b, dmg * f, true);
      else if (f >= HELMET.blast) this.crack(b);
      else this.clang(b, dmg * f);
    }
  }

  solve(contact, imp) {
    if (!this.armed) return;
    const a = contact.getFixtureA().getBody().getUserData(), b = contact.getFixtureB().getBody().getUserData();
    const pc = contact.getManifold().pointCount;
    let n = 0;
    for (let i = 0; i < pc; i++) n += imp.normalImpulses[i];
    // the top of a pad: no damage either way, and the shot does not count as having touched anything
    if (a.k === 'pad' && this.onPad(contact, a, b, 1)) return;
    if (b.k === 'pad' && this.onPad(contact, b, a, -1)) return;
    if (a.k === 'shot') this.touch(a, b);
    if (b.k === 'shot') this.touch(b, a);
    if (n < 0.3) return;
    if (a.helmet) this.strike(a, b, n, contact, -1); else this.hurt(a, n - (MAT[a.mat]?.th ?? 0), false);
    if (b.helmet) this.strike(b, a, n, contact, 1); else this.hurt(b, n - (MAT[b.mat]?.th ?? 0), false);
    // a knock to be heard: the material that sounds is the softer one of the two (a shot sounds like what it hits)
    const m = a.k === 'shot' ? b.mat : b.k === 'shot' ? a.mat : (a.k === 'ground' ? b.mat : a.mat);
    const heard = m === 'tnt' ? 'wood' : m;
    if (n > 1.2 && (this.hits.get(heard) || 0) < n) this.hits.set(heard, n);
  }
  // a contact with a pad: true for its top face (sides and bottom are plain stone). side: the pad is A (1) or B (-1)
  onPad(contact, pad, o, side) {
    const wm = contact.getWorldManifold(null);
    const nx = -Math.sin(pad.a), ny = Math.cos(pad.a);
    if (!wm || (wm.normal.x * nx + wm.normal.y * ny) * side < 0.7) return false;
    const vn = o.pv ? o.pv.x * nx + o.pv.y * ny : 0;
    if (vn < (o.k === 'shot' ? -0.5 : -2.5)) this.bounces.set(o, pad);   // slower than this it just lies there
    return true;
  }
  bounce() {
    for (const [o, pad] of this.bounces) {
      if (o.dead) continue;
      const nx = -Math.sin(pad.a), ny = Math.cos(pad.a), v = o.pv, vn = v.x * nx + v.y * ny;
      o.body.setLinearVelocity(new Vec2((v.x - 2 * vn * nx) * PAD_BACK, (v.y - 2 * vn * ny) * PAD_BACK));
      const p = o.body.getPosition();
      this.events.push({ type: 'pad', x: p.x, y: p.y, k: Math.min(1, -vn / VMAX) });
    }
    this.bounces.clear();
  }
  // a dash shot going fast breaks wood and glass in its way instead of bouncing off
  pierce(contact) {
    if (!this.armed) return;
    const a = contact.getFixtureA().getBody().getUserData(), b = contact.getFixtureB().getBody().getUserData();
    const s = a.dashed ? a : b.dashed ? b : null;
    if (!s) return;
    const o = s === a ? b : a;
    if ((o.k !== 'block' && o.k !== 'ball' && o.k !== 'tri') || (o.mat !== 'wood' && o.mat !== 'glass')) return;
    if (!o.pierced) {
      if (Math.hypot(s.pv.x, s.pv.y) < PIERCE_V) return;
      o.pierced = true;
      o.hp = 0;
      this.pending.push(o);
      s.touched = true;
      this.slowed.add(s);
    }
    contact.setEnabled(false);
  }
  // a blow on a helmet: what gets through cracks it, the rest only rings. side: o is B (1) or A (-1) of the contact
  strike(o, other, n, contact, side) {
    if (o.dead || o.hp <= 0) return;
    if (other.k === 'shot') {
      if (other.kind === 'heavy' && n > HELMET.heavy) return this.crack(o);
      if (this.time >= o.guard) this.braced.add(o);   // the helmet takes the blow: its wearer does not fly far
      o.guard = this.time + 0.15;   // what the shot presses it into in the same moment does not count either
    } else if (this.time >= o.guard) {
      if (PIECES.has(other.k) && other.pv && Math.hypot(other.pv.x, other.pv.y) > HELMET.moving
        && n > (other.mat === 'stone' ? HELMET.stone : HELMET.other)) return this.crack(o);
      if (o.pv && o.pv.y < -HELMET.fall && n > 0.8) {
        const wm = contact.getWorldManifold(null);
        if (wm && wm.normal.y * side > 0.6) return this.crack(o);   // it lands on something
      }
    }
    this.clang(o, n);
  }
  crack(o) {
    if (o.dead || o.hp <= 0) return;
    o.hp = 0;
    this.pending.push(o);
  }
  clang(o, n) {
    if (n < 1.2) return;
    o.knock = Math.min(1, o.knock + n / 10);
    if (this.time < o.clangT) return;
    o.clangT = this.time + 0.2;
    const p = o.body.getPosition();
    this.events.push({ type: 'clang', x: p.x, y: p.y, k: Math.min(1, n / 9) });
  }
  touch(s, other) {
    if (!s.touched && other.k !== 'shot') {
      s.touched = true;
      if (s.kind === 'bomb' && !s.used) s.fuse = FUSE;
    }
  }
  hurt(o, d, blast) {
    if (d <= 0 || !o || o.dead || !PIECES.has(o.k) || o.hp <= 0) return;
    o.hp -= d;
    o.knock = Math.min(1, o.knock + d / o.max);
    if (o.hp > 0) return;
    if (o.k === 'tnt') { o.lit = true; o.fuse = TNT_FUSE; }
    else this.pending.push(o);
  }

  // the world: dt of real time, stepped in fixed steps
  advance(dt) {
    this.acc = Math.min(this.acc + dt, STEP * 6);
    while (this.acc >= STEP) { this.acc -= STEP; this.step(); }
  }
  step() {
    this.time += STEP;
    if (this.track) this.remember();
    if (this.ropes.length) for (const s of this.shots) { const p = s.body.getPosition(); s.px = p.x; s.py = p.y; }
    this.world.step(STEP, 10, 8);
    if (this.bounces.size) this.bounce();
    if (this.slowed.size) {
      for (const s of this.slowed) if (!s.dead) s.body.setLinearVelocity(new Vec2(s.pv.x * PIERCE_KEEP, s.pv.y * PIERCE_KEEP));
      this.slowed.clear();
    }
    if (this.braced.size) {
      for (const o of this.braced) {
        if (o.dead) continue;
        const v = o.body.getLinearVelocity();
        o.body.setLinearVelocity(new Vec2(v.x * HELMET.keep, v.y * HELMET.keep));
      }
      this.braced.clear();
    }
    if (this.ropes.length) this.cutByShots();
    for (const o of this.pending) this.breakUp(o);
    this.pending.length = 0;
    for (const [mat, n] of this.hits) this.events.push({ type: 'hit', mat, k: Math.min(1, n / 9) });
    this.hits.clear();
    const due = [];
    for (const o of this.objs) if (o.lit && !o.dead && (o.fuse -= STEP) <= 1e-9) due.push(o);
    for (const o of due) this.explode(o);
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
      const used = this.total - this.queue.length;
      this.stars = used <= this.par ? 3 : used === this.par + 1 ? 2 : 1;
      this.events.push({ type: 'won', stars: this.stars });
      return;
    }
    const busy = this.time < this.hold || this.pending.length > 0 || this.objs.some((o) => o.lit && !o.dead);   // the shot is still going on
    if (this.state === 'fly' && this.shots.length === 0 && !busy) {
      if (this.queue.length) { this.state = 'aim'; this.events.push({ type: 'ready', kind: this.queue[0] }); }
      else { this.state = 'wait'; this.waitT = 0; }
    }
    if (this.state === 'wait') {
      this.waitT += STEP;
      const moving = this.objs.some((o) => o.body.isAwake() && Math.hypot(o.body.getLinearVelocity().x, o.body.getLinearVelocity().y) > 0.15);
      if (!busy && ((!moving && this.waitT > 1.2) || this.waitT > 6)) { this.state = 'failed'; this.endT = 0; this.events.push({ type: 'failed' }); }
    }
  }
  remember() {
    for (const list of [this.objs, this.shots]) {
      for (const o of list) {
        if (o.dead) continue;
        const v = o.body.getLinearVelocity();
        o.pv = { x: v.x, y: v.y };
      }
    }
  }
  cutByShots() {
    for (const s of this.shots) {
      if (s.dead) continue;
      const p = s.body.getPosition();
      for (const r of this.ropes) {
        if (r.dead || r.o.dead) continue;
        const b = r.o.body.getWorldPoint(new Vec2(r.lx, r.ly));
        const [d, x, y] = segments(s.px, s.py, p.x, p.y, r.ax, r.ay, b.x, b.y);
        if (d <= s.r) this.cut(r, x, y);
      }
    }
  }
  breakUp(o, fell = false) {
    if (o.dead) return;
    o.dead = true;
    const p = o.body.getPosition(), v = o.body.getLinearVelocity();
    // (TNT has no pieces of its own to show: its event is the boom; off the field it is just gone)
    if (o.k !== 'tnt') this.events.push({ type: o.k === 'target' ? 'pop' : 'break', k: o.k, mat: o.mat, x: p.x, y: p.y, a: o.body.getAngle(), w: o.w, h: o.h, r: o.r, flip: o.flip, vx: v.x, vy: v.y, fell, ...(o.helmet && { helmet: true }) });
    this.untie(o);
    this.world.destroyBody(o.body);
    if (o.k === 'target') this.targets--;
    else this.broken++;
  }

  // run headless until the shot in flight is done (for the solver and the tests); split: seconds after the launch
  // to tap (a triple, a dash), or -1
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
