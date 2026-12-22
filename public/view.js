// The drawing: the layout of the world on the screen, the background (its own canvas, under the game's, drawn when the
// size or the level changes), the blocks (sprites cached per size, material and crack stage, turned per frame), the
// sling, the birds, the aim, the scraps and puffs of every break. Everything is cut from paper: paper.js, birds.js.
//
// The world's y points up; on the screen x = ox + x·u, y = gy − y·u (CSS px). The screen always shows the world from
// x = 0 to VW; on a phone held upright the ground lies two thirds down and the earth below it is where the thumb
// pulls. Breaks shake the screen a little (both canvases move together, so the blocks stay on the ground).
import { VW, SLING, G, SHOT, preview, pullPoint } from './core.js';
import { LEVELS } from './levels.js';
import { grain, sheet, SH } from './paper.js';
import { paintBird, paintPig } from './birds.js';
import { paintTnt, fuseTip, sparks, paintHelmet, paintPad, paintRope, paintHook, paintKnot } from './things.js';

const TAU = Math.PI * 2;
// a sheet of paper colours for every chapter, by its number: the sky, the sun, three rows of hills far to near, the
// ground and the earth, the rocks and their moss; tab — the chapter's own colour on the levels screen
export const THEMES = [
  { page: '#d5e8ea', sun: '#fbe7ae', cloud: '#f8fbf8', hills: ['#bcd9d6', '#a6cdb4', '#8fbf95'], ground: '#6fa87c', earth: '#5f9971', rock: '#6b827f', moss: '#86bd8c', tab: '#4f9265' },
  { page: '#f8e2c8', sun: '#f9c27e', cloud: '#fdf3e6', hills: ['#f0cfbc', '#e3b8ac', '#cfa2a0'], ground: '#9d7481', earth: '#8b6673', rock: '#7b6068', moss: '#c79aa0', tab: '#c2603f' },
  { page: '#f4ead0', sun: '#f7d56e', cloud: '#fffaea', hills: ['#e9dcb0', '#dbcb92', '#c9bb7a'], ground: '#989258', earth: '#86814c', rock: '#76725e', moss: '#b7ae6e', tab: '#877830' },
  { page: '#e4e0f1', sun: '#fdf0c8', cloud: '#f9f7fd', hills: ['#d3cde8', '#c2bfe0', '#b0b6d6'], ground: '#6d7499', earth: '#5f6689', rock: '#686c8a', moss: '#9a9fc4', tab: '#6f62a8' },
  { page: '#c9ece7', sun: '#ffe39a', cloud: '#f7fdfb', hills: ['#a9ddd8', '#8acdc8', '#f1dfae'], ground: '#d6b975', earth: '#c6a864', rock: '#8a7b66', moss: '#e8d49a', tab: '#228783' },
  { page: '#cbd4ef', sun: '#ffdc9a', cloud: '#eef0fb', hills: ['#bdc3e6', '#a9b4dc', '#96aacb'], ground: '#566f8d', earth: '#49607c', rock: '#55627c', moss: '#8097b4', tab: '#43548a' },
];
export const themeOf = (chapter) => THEMES[chapter % THEMES.length];
const PAD_H = 0.36;   // a touch thicker than in the world, to read on a phone
const PAL = {
  tnt: { col: '#dc4436', crack: 'rgba(60, 10, 10, .6)', bits: ['#dc4436', '#fff1cf', '#a92c28'], dust: '235, 196, 170' },
  wood: { col: '#d9a066', crack: 'rgba(50, 30, 20, .5)', bits: ['#d9a066', '#e6b683', '#c48a50'], dust: '226, 196, 160' },
  stone: { col: '#8d97a3', crack: 'rgba(30, 36, 46, .5)', bits: ['#8d97a3', '#a5aeb9', '#77818e'], dust: '205, 211, 218' },
  glass: { col: 'rgba(150, 212, 228, .8)', crack: 'rgba(45, 115, 140, .85)', bits: ['#a5dbe7', '#8fd0e0', '#d3eef4'] },
};

// a fixed random for the looks (cracks, grain, speckles): the same block looks the same every frame
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function rnd(seed) { let i = 0; return () => hash(seed * 7919 + i++); }

// a rounded rectangle added to a path: top corners r, bottom corners b (roundRect is missing before iOS 16)
function rr(P, x, y, w, h, r, b = r) {
  P.moveTo(x + r, y); P.arcTo(x + w, y, x + w, y + h, r); P.arcTo(x + w, y + h, x, y + h, b);
  P.arcTo(x, y + h, x, y, b); P.arcTo(x, y, x + w, y, r); P.closePath();
}

// ---------- sprites ----------
// A block in its own frame: the middle at the canvas's middle, device pixels
function shapeOf(o, s) {
  const P = new Path2D();
  if (o.k === 'ball') { P.arc(0, 0, o.r * s, 0, TAU); return P; }
  const w = o.w * s, h = o.h * s;
  if (o.k === 'tri') { P.moveTo(-w / 2, h / 2); P.lineTo(w / 2, h / 2); P.lineTo(o.flip ? w / 2 : -w / 2, -h / 2); P.closePath(); return P; }
  rr(P, -w / 2, -h / 2, w, h, Math.min(0.1 * s, w / 2, h / 2));
  return P;
}
function sizeOf(o) { return o.k === 'ball' || o.k === 'target' ? [o.r * 2, o.r * 2] : [o.w, o.h]; }

// s — device px per metre, u — device px per CSS px
function paintBlock(ctx, o, s, crack, seed, u) {
  const M = PAL[o.mat], [bw, bh] = sizeOf(o), w = bw * s, h = bh * s, P = shapeOf(o, s);
  if (o.mat === 'tnt') paintTnt(ctx, w, h, u);
  else if (o.mat === 'glass') {   // tracing paper: what is behind shows through
    ctx.save(); ctx.shadowColor = `rgba(${SH},.25)`; ctx.shadowBlur = 2.5 * u; ctx.shadowOffsetY = 1.5 * u; ctx.fillStyle = M.col; ctx.fill(P); ctx.restore();
    ctx.save(); ctx.clip(P); ctx.fillStyle = grain(ctx, u); ctx.fill(P);
    ctx.lineWidth = 0.16 * s; ctx.strokeStyle = 'rgba(255, 255, 255, .55)'; ctx.stroke(P);
    ctx.lineWidth = 0.064 * s; ctx.strokeStyle = 'rgba(60, 135, 160, .7)'; ctx.stroke(P); ctx.restore();
  } else sheet(ctx, P, M.col, 2, u);
  ctx.save(); ctx.clip(P);
  if (o.mat === 'wood' && o.k === 'block' && Math.min(bw, bh) > 0.5) {   // a crate: a drawn frame
    const e = 0.13 * s;
    ctx.strokeStyle = 'rgba(110, 60, 20, .28)'; ctx.lineWidth = 0.095 * s; ctx.strokeRect(-w / 2 + e, -h / 2 + e, w - e * 2, h - e * 2);
  }
  // cracks: tears across the short side, one more with every stage
  ctx.strokeStyle = M.crack; ctx.lineWidth = Math.max(1, 0.045 * s); ctx.lineCap = ctx.lineJoin = 'round';
  const R = rnd(seed + 99), along = w >= h, len = along ? w : h, across = along ? h : w;
  for (let i = 0; i < crack; i++) {
    const at = len * ((crack === 1 ? 0 : i ? 0.24 : -0.2) + (R() - 0.5) * 0.12), a = Math.min(len * 0.12, across * 0.3, 0.2 * s);
    ctx.beginPath();
    for (let k = 0; k <= 4; k++) { const p = at + (k % 2 ? 1 : -1) * a * (0.3 + R() * 0.5), q = across * (k / 4 - 0.5); along ? ctx.lineTo(p, q) : ctx.lineTo(q, p); }
    ctx.stroke();
  }
  ctx.restore();
}

const sprites = new Map();
function sprite(key, wPx, hPx, paint, pad = 4) {
  let sp = sprites.get(key);
  if (sp) return sp;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(wPx + pad * 2); cv.height = Math.ceil(hPx + pad * 2);
  const ctx = cv.getContext('2d');
  ctx.translate(cv.width / 2, cv.height / 2);
  paint(ctx);
  sp = { cv, hw: cv.width / 2, hh: cv.height / 2 };
  if (sprites.size > 400) { for (const old of sprites.values()) old.cv.width = 0; sprites.clear(); }   // Safari keeps the memory of a dropped canvas
  sprites.set(key, sp);
  return sp;
}
const crackOf = (o) => (o.k === 'target' ? 0 : o.hp / o.max > 0.66 ? 0 : o.hp / o.max > 0.33 ? 1 : 2);
function blockSprite(o, s, u) {
  const crack = crackOf(o), [bw, bh] = sizeOf(o);
  const key = `${o.k}|${o.mat}|${bw}|${bh}|${o.flip ? 1 : 0}|${crack}|${s.toFixed(2)}|${o.id % 3}`;
  return sprite(key, bw * s, bh * s, (ctx) => paintBlock(ctx, o, s, crack, (o.id % 3) + bw * 31 + bh * 17, u), Math.ceil(o.mat === 'tnt' ? bh * s * 0.35 + 7 * u : 7 * u));
}
const pigSprite = (r, s, u, blink, helmet) => sprite(`pig|${r}|${s.toFixed(2)}|${blink}|${helmet}`, r * 3 * s, r * 3 * s, (ctx) => paintPig(ctx, r * s, u, blink, helmet));
const birdSprite = (kind, r, s, u) => sprite(`bird|${kind}|${r}|${s.toFixed(2)}`, r * 3.6 * s, r * 3.6 * s, (ctx) => paintBird(ctx, kind, r * s, u));

// ---------- particles ----------
const MAXP = 500;
const parts = [];
for (let i = 0; i < MAXP; i++) parts.push({ on: false });
function spawn(p) {
  for (const q of parts) if (!q.on) { Object.assign(q, { on: true, t: 0, va: 0, a: 0, grav: 1, bounce: 0.35, ...p }); return q; }
  return null;
}

const clampTilt = (a) => Math.max(-0.9, Math.min(0.9, a));

export function createView() {
  const L = { u: 20, ox: 0, gy: 0, w: 0, h: 0, top: 0, dpr: 1 };
  let shake = 0, shakeT = 0, flash = 0, flashAt = null, tilts = new WeakMap(), backDirty = true, backC = null, frontC = null, levelDef = null;
  const rings = [];
  let theme = THEMES[0], pads = [], ropeAt = new Map(), cuts = [];
  const trails = new WeakMap(), clangs = [];

  const sx = (x) => L.ox + x * L.u, sy = (y) => L.gy - y * L.u;

  function layout(c, win, back) {
    frontC = c; backC = back;
    L.w = win.w; L.h = win.h; L.dpr = c.dpr; L.top = (win.top || 0) + 64;
    const portrait = win.h >= win.w * 1.1;
    if (portrait) {
      L.u = Math.min(win.w / VW, 70);
      L.gy = Math.round(Math.min(win.h * 0.7, Math.max(L.top + 13.5 * L.u, win.h * 0.64)));
    } else {
      const bottom = Math.max(win.insets?.b || 0, 6);
      L.u = Math.min(win.w / VW, (win.h - L.top - bottom) / 10, 80);
      L.gy = Math.round(win.h - bottom - 1.1 * L.u);
    }
    L.ox = Math.round((win.w - VW * L.u) / 2);
    backDirty = true;
  }
  // the pause: the shake and the flash stop at once (they decay only while frames are drawn)
  function calm(c) { shake = 0; flash = 0; for (const cv of [c?.cv, backC?.cv]) if (cv) cv.style.transform = ''; }
  function setLevel(def, chapter = 0) {
    levelDef = def; theme = themeOf(chapter); backDirty = true; for (const p of parts) p.on = false; rings.length = 0; shake = 0;
    pads = def.items.filter((it) => it.k === 'pad').map((it) => ({ x: it.x, y: it.y, w: it.w, a: it.a || 0, t: 9, k: 0 }));
    ropeAt.clear(); cuts = []; clangs.length = 0;
  }

  // ---------- the background ----------
  function paintBack() {
    const c = backC, ctx = c.ctx, d = c.dpr, W = L.w, H = L.h, gy = L.gy, u = L.u, k = u / 31.5;
    backDirty = false;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.fillStyle = theme.page; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = grain(ctx, 1); ctx.fillRect(0, 0, W, H);
    // shadows are in device pixels whatever the transform is, the rest of a sheet in CSS px
    const lay = (P, col, z, dark) => { ctx.setTransform(1, 0, 0, 1, 0, 0); const Q = new Path2D(); Q.addPath(P, new DOMMatrix([d, 0, 0, d, 0, 0])); sheet(ctx, Q, col, z, d, 0.6, dark); ctx.setTransform(d, 0, 0, d, 0, 0); };
    const sun = new Path2D(); sun.arc(W * 0.815, gy * 0.547, 30 * k, 0, TAU); lay(sun, theme.sun, 2, 0.55);
    const cloud = (x, y, z) => {
      const P = new Path2D(), q = z * k, arc = (ax, ay, r, a, b) => P.arc(x + ax * q, y + ay * q, r * q, a, b);
      P.moveTo(x - 44 * q, y + 14 * q); arc(-32, 2, 13, 2, 4.9); arc(-6, -10, 20, 3.5, 5.9); arc(26, 0, 14, 4.4, 1.57); P.closePath(); lay(P, theme.cloud, 2, 0.55);
    };
    cloud(W * 0.215, gy * 0.478, 0.9); cloud(W * 0.605, gy * 0.234, 0.62);
    if (W > 24 * u) { cloud(W * 0.4, gy * 0.6, 0.7); cloud(W * 0.93, gy * 0.2, 0.8); }
    // the hills: a smooth line through heights (metres) that repeat every few metres
    const hill = (hs, step, col) => {
      const P = new Path2D(), n = Math.ceil(W / (step * u)) + 1, y = (i) => gy - hs[i % hs.length] * u;
      P.moveTo(-20, H + 20); P.lineTo(-20, y(0)); P.lineTo(0, y(0));
      for (let i = 0; i < n; i++) { const a = i * step * u, b = a + step * u, m = (a + b) / 2; P.bezierCurveTo(m, y(i), m, y(i + 1), b, y(i + 1)); }
      P.lineTo(W + step * u + 20, H + 20); P.closePath(); lay(P, col, 4, 0.6);
    };
    hill([2.9, 4.8, 3.3, 5.3, 3.8, 4.4], 3.1, theme.hills[0]);
    hill([2.4, 1.3, 2.8, 1.7, 2.5, 1.5, 2.2], 3.1, theme.hills[1]);
    hill([0.6, 1.4, 0.5, 1.1, 0.7, 1.3], 3.1, theme.hills[2]);
    const ground = new Path2D(); ground.rect(-20, gy, W + 40, H - gy + 20); lay(ground, theme.ground, 4, 0.7);
    hill([-2.3, -2, -2.6, -2.2], 4.2, theme.earth);
    // the rocks of the level: they never move, so they grow from the same sheet as the grass
    if (levelDef) for (const it of levelDef.items) if (it.k === 'rock') {
      const x = sx(it.x - it.w / 2), y = sy(it.y + it.h / 2), w = it.w * u, h = it.h * u, P = new Path2D(), T = new Path2D(), t = Math.min(0.26 * u, h / 2);
      rr(P, x, y, w, h, Math.min(0.28 * u, w / 2, h / 2)); lay(P, theme.rock, 3);
      rr(T, x, y, w, t, Math.min(0.24 * u, t * 0.6), t * 0.4); lay(T, theme.moss, 1);
    }
    // the hooks the ropes hang from: they stay when the rope is gone
    if (levelDef) for (const it of levelDef.items) for (const h of it.hang || []) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      paintHook(ctx, sx(h.x) * d, sy(h.y) * d, u * d, d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    // the sling's far arm
    ctx.setTransform(1, 0, 0, 1, sx(FORK.x) * d, gy * d);
    paintSling(ctx, true, u * d, d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  // the sling: a fork of thick card; back = the far arm (on the background), else the near arm and the post. The origin
  // is the foot of the post, s — device px per metre
  const FORK = { x: SLING.x, top: SLING.y + 0.25, spread: 0.36 };
  function paintSling(ctx, back, s, d) {
    const w = 0.24 * s, j = 1.25 * s, k = s / 31.5, x = (back ? 1 : -1) * FORK.spread * s, top = FORK.top * s, P = new Path2D();
    if (!back) {
      P.moveTo(-w / 2, 3 * k); P.lineTo(-w / 2, -j + 6 * k); P.quadraticCurveTo(x - w * 0.55, -j - 2 * k, x - w / 2, -top);
      P.arc(x, -top, w / 2, Math.PI, 0); P.quadraticCurveTo(x + w * 0.7, -j - 7 * k, w / 2, -j - k); P.lineTo(w / 2, 3 * k);
    } else {
      P.moveTo(-w / 2, -j + 4 * k); P.lineTo(w / 2, -j + 6 * k); P.quadraticCurveTo(x + w * 0.55, -j - 2 * k, x + w / 2, -top);
      P.arc(x, -top, w / 2, 0, Math.PI, true); P.quadraticCurveTo(x - w * 0.7, -j - 7 * k, -w / 2, -j - k);
    }
    P.closePath(); sheet(ctx, P, back ? '#94613a' : '#b07645', 2, d);
  }
  function band(ctx, from, to, col, w) {
    ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(sx(from.x), sy(from.y)); ctx.lineTo(sx(to.x), sy(to.y)); ctx.stroke();
  }

  // ---------- events → effects ----------
  function onEvents(events, time) {
    for (const e of events) {
      if (e.type === 'break') breakFx(e, false);
      else if (e.type === 'pop') { breakFx(e, true); if (e.helmet) spawn({ kind: 'helmet', x: e.x, y: e.y + 0.2, vx: (e.vx || 0) * 0.3 + (Math.random() - 0.5) * 3, vy: 4 + Math.random() * 2, va: (Math.random() - 0.5) * 9, life: 1.8, size: e.r || 0.42 }); }
      else if (e.type === 'clang') {
        clangs.push({ x: e.x, y: e.y, t: 0 });
        for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + Math.random() * 0.9), sp = 3 + Math.random() * 4; spawn({ kind: 'spark', x: e.x, y: e.y + 0.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + Math.random() * 0.25, size: 0.14, grav: 0.6, bounce: 0 }); }
      } else if (e.type === 'pad') {
        let best = null, at = 9;
        for (const p of pads) { const dx = e.x - p.x, dy = e.y - p.y, q = Math.max(-p.w / 2, Math.min(p.w / 2, dx * Math.cos(p.a) + dy * Math.sin(p.a))), dist = Math.hypot(dx - q * Math.cos(p.a), dy - q * Math.sin(p.a)); if (dist < at) { at = dist; best = p; } }
        if (best) { best.t = 0; best.k = 0.5 + 0.5 * Math.min(1, e.k ?? 1); }
      } else if (e.type === 'cut') cutRope(e);
      else if (e.type === 'dash') {
        rings.push({ x: e.x, y: e.y, t: 0, max: 1.1, col: '255, 226, 77', w: 0.14 });
        for (let i = 0; i < 7; i++) { const a = e.a + Math.PI + (Math.random() - 0.5) * 1.3, sp = 3 + Math.random() * 4; spawn({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + Math.random() * 0.2, size: 0.18, grav: 0 }); }
      }
      else if (e.type === 'boom') {
        flash = 1; flashAt = { x: e.x, y: e.y, r: e.r };
        for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, sp = 4 + Math.random() * 6; spawn({ kind: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, va: (Math.random() - 0.5) * 16, life: 0.5 + Math.random() * 0.4, size: 0.12, col: Math.random() < 0.5 ? '#f3b23c' : e.tnt ? '#dc4436' : '#e8693f', grav: 0.4 }); }
        rings.push({ x: e.x, y: e.y, t: 0, max: e.r, col: '255, 246, 230', w: 0.16 });
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; spawn({ kind: 'puff', x: e.x + Math.cos(a) * 0.6, y: e.y + Math.sin(a) * 0.6, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6 + 0.5, life: 0.7 + Math.random() * 0.4, size: 0.4 + Math.random() * 0.3, grav: -0.05 }); }
        kick(1);
      } else if (e.type === 'poof') {
        puffs(e, 5, 0.26, 1.2);
      } else if (e.type === 'split') {
        rings.push({ x: e.x, y: e.y, t: 0, max: 0.9, col: '255, 253, 246', w: 0.1 });
      } else if (e.type === 'hit' && e.k > 0.5) kick(e.k * 0.25);
    }
  }
  // a cut rope: the upper end drops and swings under its hook, the lower one flies off with a spin
  function cutRope(e) {
    const cut = ropeAt.get(e.id);
    if (!cut) return;   // (never drawn: nothing to show falling)
    ropeAt.delete(e.id);
    const k = Math.max(0.05, Math.min(0.95, ((e.x - cut.ax) * (cut.bx - cut.ax) + (e.y - cut.ay) * (cut.by - cut.ay)) / ((cut.bx - cut.ax) ** 2 + (cut.by - cut.ay) ** 2 || 1)));
    const len = Math.hypot(cut.bx - cut.ax, cut.by - cut.ay), up = len * k;
    cuts.push({ ax: cut.ax, ay: cut.ay, len: up, a: Math.atan2(cut.by - cut.ay, cut.bx - cut.ax), va: 0, t: 0 });
    const low = len - up, mx = cut.ax + (cut.bx - cut.ax) * (1 + k) / 2, my = cut.ay + (cut.by - cut.ay) * (1 + k) / 2;
    spawn({ kind: 'cord', x: mx, y: my, vx: (Math.random() - 0.5) * 3, vy: 1.5, a: Math.atan2(cut.by - cut.ay, cut.bx - cut.ax), va: (Math.random() - 0.5) * 12, life: 1, size: low / 2, bounce: 0 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawn({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, life: 0.3, size: 0.12, grav: 0 }); }
  }
  function kick(k) { shake = Math.min(1, Math.max(shake, k)); }
  const puffs = (e, n, size, sp) => { for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.5) / n * TAU; spawn({ kind: 'puff', x: e.x + Math.cos(a) * 0.2, y: e.y + Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 0.4, life: 0.55 + Math.random() * 0.25, size: size * (0.8 + Math.random() * 0.4), grav: -0.05 }); } };
  function breakFx(e, pig) {
    if (pig) { puffs(e, 7, 0.3, 2.2); kick(0.45); return; }   // a piglet is gone in a soft puff, nothing breaks
    const M = PAL[e.mat], [bw, bh] = sizeOf(e), area = bw * bh, ca = Math.cos(e.a), sa = Math.sin(e.a);
    const n = Math.round(Math.min(16, Math.max(6, area * 15)));
    for (let i = 0; i < n; i++) {
      const lx = (Math.random() - 0.5) * bw, ly = (Math.random() - 0.5) * bh;
      const x = e.x + lx * ca - ly * sa, y = e.y + lx * sa + ly * ca;
      const dir = Math.atan2(y - e.y, x - e.x) + (Math.random() - 0.5), sp = 1.5 + Math.random() * 3.5;
      spawn({ kind: e.mat === 'wood' && Math.random() < 0.4 ? 'splinter' : 'shard', x, y, vx: e.vx * 0.35 + Math.cos(dir) * sp, vy: e.vy * 0.35 + Math.sin(dir) * sp + 1.5, a: Math.random() * TAU, va: (Math.random() - 0.5) * 14,
        life: 1.1 + Math.random() * 0.9, size: (0.12 + Math.random() * 0.14) * (e.mat === 'stone' ? 1.2 : 1), col: M.bits[i % 3], glass: e.mat === 'glass' });
    }
    if (M.dust) for (let i = 0; i < 2 + Math.round(area * 1.5); i++) {
      spawn({ kind: 'dust', x: e.x + (Math.random() - 0.5) * bw, y: e.y + (Math.random() - 0.5) * bh, vx: (Math.random() - 0.5) * 1.2, vy: 0.3 + Math.random() * 0.6, life: 0.8 + Math.random() * 0.6, size: 0.25 + Math.random() * 0.3, col: M.dust, grav: -0.04 });
    }
    kick(e.mat === 'stone' ? 0.5 : e.mat === 'wood' ? 0.25 : 0.15);
  }

  function stepParts(dt) {
    for (const p of parts) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      p.vy -= G * p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.kind === 'dust' || p.kind === 'puff') { p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5; }
      if (p.bounce && p.y < p.size * 0.4 && p.vy < 0 && p.kind !== 'dust' && p.kind !== 'puff') {
        p.y = p.size * 0.4; p.vy *= -p.bounce; p.vx *= 0.6; p.va *= 0.5;
        if (Math.abs(p.vy) < 0.5) { p.vy = 0; p.va = 0; }
      }
    }
    for (const p of pads) p.t += dt;
    for (const c of clangs) c.t += dt;
    while (clangs.length && clangs[0].t > 0.3) clangs.shift();
    for (const c of cuts) {   // a pendulum that comes to rest straight down
      c.t += dt; c.va += (Math.sin(-Math.PI / 2 - c.a) * G * 1.4 / Math.max(0.4, c.len) - c.va * 2.2) * dt; c.a += c.va * dt;
    }
    for (const r of rings) r.t += dt;
    while (rings.length && rings[0].t > 0.5) rings.shift();
  }
  function drawParts(ctx, d) {
    const u = L.u;
    for (const p of parts) {
      if (!p.on) continue;
      const k = p.t / p.life, al = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3, x = sx(p.x) * d, y = sy(p.y) * d, s = p.size * u * d;
      if (p.kind === 'dust') {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(${p.col}, ${0.45 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(x, y, s * (0.6 + k * 0.9), 0, TAU); ctx.fill();
      } else if (p.kind === 'puff') {   // a round of white paper: grows, then melts
        const r = s * (0.55 + 0.75 * Math.min(1, k * 3)) * (1 - k * 0.45);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
        ctx.fillStyle = `rgba(${SH},.2)`; ctx.beginPath(); ctx.arc(x, y + d * 1.2, r + d * 0.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'helmet') {
        const c = Math.cos(-p.a), sn = Math.sin(-p.a);
        ctx.setTransform(c, sn, -sn, c, x, y); ctx.globalAlpha = al;
        ctx.translate(0, s * 0.75); paintHelmet(ctx, s, d); ctx.globalAlpha = 1;
      } else if (p.kind === 'spark') {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; ctx.globalAlpha = 1 - k;
        for (const [col, w] of [['#c8501e', s * 0.75], ['#ffe14d', s * 0.34]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 0.06 * u * d, y + p.vy * 0.06 * u * d); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (p.kind === 'cord') {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = al;
        const c = Math.cos(p.a) * s, sn = -Math.sin(p.a) * s;
        paintRope(ctx, x - c, y - sn, x + c, y + sn, u * d, d); ctx.globalAlpha = 1;
      } else {
        const c = Math.cos(-p.a), sn = Math.sin(-p.a);
        ctx.setTransform(c, sn, -sn, c, x, y);
        ctx.globalAlpha = al * (p.glass ? 0.85 : 1);
        ctx.fillStyle = p.col;
        if (p.kind === 'splinter') ctx.fillRect(-s, -s * 0.18, s * 2, s * 0.36);
        else { ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(s, -s * 0.2); ctx.lineTo(-s * 0.2, s * 0.8); ctx.closePath(); ctx.fill(); }
        if (p.kind === 'shard') { ctx.strokeStyle = 'rgba(255, 255, 255, .4)'; ctx.lineWidth = Math.max(1, s * 0.12); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const r of rings) {
      const k = r.t / 0.5;
      ctx.strokeStyle = `rgba(${r.col}, ${1 - k})`; ctx.lineWidth = r.w * u * d * (1 - k * 0.6);
      ctx.beginPath(); ctx.arc(sx(r.x) * d, sy(r.y) * d, (0.2 + k * r.max) * u * d, 0, TAU); ctx.stroke();
    }
  }

  // ---------- the frame ----------
  // opts: time; aim — { angle, power } while pulled; hint — show how to pull
  function draw(c, g, { time, dt = 0, aim = null, hint = false, shakeOn = true }) {
    if (backDirty) paintBack();
    const ctx = c.ctx, d = c.dpr, u = L.u, s = u * d;
    stepParts(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.W, c.H);
    // the light shake: both canvases move a few pixels together
    shake = Math.max(0, shake - dt * 3.2); shakeT += dt;
    const amp = shakeOn ? shake * shake * Math.min(5, u * 0.16) : 0;
    const tf = amp > 0.05 ? `translate(${(Math.sin(shakeT * 61) * amp).toFixed(2)}px, ${(Math.cos(shakeT * 47) * amp).toFixed(2)}px) scale(1.01)` : '';
    if (c.cv.style.transform !== tf) { c.cv.style.transform = tf; if (backC) backC.cv.style.transform = tf; }
    // the last shot's path
    for (const sh of g.shots) {
      for (let i = 0; i < sh.trail.length; i++) dot(ctx, sh.trail[i], d, s * (i % 2 ? 0.05 : 0.07), 0.8);
    }
    // the pads: they sag where a bird lands and ring for a moment
    for (const p of pads) {
      const bend = p.t < 0.7 ? Math.cos(p.t * 26) * Math.exp(-p.t * 6) * 0.3 * p.k * s : 0, co = Math.cos(p.a), si = Math.sin(p.a);
      ctx.setTransform(co, -si, si, co, sx(p.x) * d, sy(p.y) * d);
      paintPad(ctx, p.w * s, PAD_H * s, bend, d);
    }
    drawRopes(ctx, g, d, s);
    // the blocks and the piglets; a piglet blinks now and then
    for (const o of g.objs) {
      const pig = o.k === 'target', sp = pig ? pigSprite(o.r, s, d, (time + o.id * 1.7) % 4.3 < 0.13, !!o.helmet) : blockSprite(o, s, d);
      const p = o.body.getPosition(), a = o.body.getAngle(), co = Math.cos(a), si = Math.sin(a);
      ctx.setTransform(co, -si, si, co, sx(p.x) * d, sy(p.y) * d);
      // a helmet that held shakes its wearer; a lit crate swells and sputters
      const jolt = pig && o.helmet && clangs.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.7);
      if (jolt) ctx.translate(Math.sin(jolt.t * 70) * (0.3 - jolt.t) * 0.3 * s, 0);
      if (o.lit) { const z = 1.08 + 0.08 * Math.sin(time * 40); ctx.scale(z, z); }
      ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
      if (o.lit) { const tip = fuseTip(o.w * s, o.h * s); sparks(ctx, tip.x, tip.y, s * 0.36, time, o.id); }
      if (o.knock > 0.05 && !pig) {   // lighter for a moment where it was hit
        ctx.globalAlpha = Math.min(0.25, o.knock); ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // the sling: the bands, the shot in front of them, the near arm
    const backTip = { x: FORK.x + FORK.spread, y: FORK.top }, frontTip = { x: FORK.x - FORK.spread, y: FORK.top };
    const loaded = g.state === 'aim' && g.next;
    const pull = loaded ? (aim ? pullPoint(aim.angle, aim.power) : { x: SLING.x, y: SLING.y }) : null;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const bandW = Math.max(2, u * 0.13);
    // both bands go behind the bird: across its face they look like a scar
    if (pull) { band(ctx, backTip, pull, '#a33b36', bandW); band(ctx, frontTip, pull, '#d2524a', bandW); }
    else band(ctx, backTip, { x: SLING.x, y: SLING.y - 0.05 }, '#a33b36', bandW * 0.8);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // the aim: the first stretch of the flight
    if (aim && loaded) {
      const pts = preview(aim.angle, aim.power, 9, 0.62);
      for (let i = 0; i < pts.length; i++) {
        const k = 1 - i / pts.length;
        dot(ctx, pts[i], d, s * (0.06 + 0.07 * k), 0.4 + 0.6 * k);
      }
    }
    if (pull) {
      const sp = birdSprite(g.next, SHOT[g.next].r, s, d), a = aim ? clampTilt(aim.angle) * Math.min(1, aim.power * 3) : 0;
      ctx.setTransform(Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a), sx(pull.x) * d, sy(pull.y) * d);
      ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
    }
    for (const sh of g.shots) {
      // a bird looks where it flies and comes upright when it slows down; it does not roll with the physics' ball
      const sp = birdSprite(sh.kind, sh.r, s, d), p = sh.body.getPosition(), vel = sh.body.getLinearVelocity();
      const want = vel.x > 1.5 ? clampTilt(Math.atan2(vel.y, vel.x)) : 0, was = tilts.get(sh) ?? want, a = was + (want - was) * Math.min(1, dt * 12);
      tilts.set(sh, a);
      if (sh.kind === 'dash' && sh.used) streak(ctx, sh, p, vel, d, s, dt);
      // the puffin swells before the boom
      const z = sh.kind === 'bomb' && sh.fuse >= 0 ? 1.18 + 0.08 * Math.sin(time * 38) : 1, co = Math.cos(a) * z, si = Math.sin(a) * z;
      ctx.setTransform(co, -si, si, co, sx(p.x) * d, sy(p.y) * d);
      ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
      if ((sh.kind === 'triple' || sh.kind === 'bomb' || (sh.kind === 'dash' && !sh.touched)) && !sh.used) {   // tap me: a ring that keeps calling
        const k = (time * 2.2) % 1;
        ctx.strokeStyle = `rgba(255, 253, 246, ${0.95 * (1 - k)})`; ctx.lineWidth = Math.max(2, s * 0.07);
        ctx.beginPath(); ctx.arc(0, 0, sh.r * s * (1.35 + k * 0.9), 0, TAU); ctx.stroke();
      }
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (!pull) band(ctx, frontTip, { x: SLING.x, y: SLING.y - 0.05 }, '#d2524a', bandW * 0.8);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    {
      const sp = sprite(`sling|${s.toFixed(2)}`, 1.6 * s, 3 * s, (x) => { x.translate(0, 1.3 * s); paintSling(x, false, s, d); });
      ctx.drawImage(sp.cv, sx(FORK.x) * d - sp.hw, sy(1.3) * d - sp.hh);
    }
    // the queue: the next birds wait on the ground behind the sling
    // (two of them; the count is in the bar above)
    const wait = g.queue.slice(loaded ? 1 : 0, loaded ? 3 : 2);
    let x = SLING.x - 0.16;   // close to the post: both fit in a phone held upright
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const kind of wait) {
      const r = SHOT[kind].r * 0.72, sp = birdSprite(kind, r, s, d);
      x -= r;
      ctx.drawImage(sp.cv, sx(x) * d - sp.hw, sy(r) * d - sp.hh);
      x -= r + 0.1;
    }
    drawParts(ctx, d);
    // the boom: a burst of paper, orange with a light middle
    if (flash > 0 && flashAt) {
      const x = sx(flashAt.x) * d, y = sy(flashAt.y) * d, r = flashAt.r * s * (1 - flash * flash * 0.65);
      ctx.globalAlpha = Math.min(1, flash * 1.6);
      for (const [k, col] of [[0.8, '#f3b23c'], [0.48, '#fff6e6']]) {
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = 0; i < 22; i++) { const a = i * TAU / 22 + 0.1, q = r * k * (i % 2 ? 0.68 : 1); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      flash = Math.max(0, flash - dt * 3.2);
    }
    if (hint && g.state === 'aim') drawHint(ctx, d, time);
  }
  function drawRopes(ctx, g, d, s) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const r of g.ropes || []) {
      if (r.dead || r.o.dead) {   // a load broken or gone off the field: the rope snaps off it, as when cut
        const was = ropeAt.get(r.id);
        if (was) cutRope({ id: r.id, x: was.bx, y: was.by });
        continue;
      }
      const q = r.o.body.getWorldPoint({ x: r.lx, y: r.ly });
      ropeAt.set(r.id, { ax: r.ax, ay: r.ay, bx: q.x, by: q.y });
      paintRope(ctx, sx(r.ax) * d, sy(r.ay) * d, sx(q.x) * d, sy(q.y) * d, s, d);
      paintKnot(ctx, sx(q.x) * d, sy(q.y) * d, s);
    }
    for (const c of cuts) paintRope(ctx, sx(c.ax) * d, sy(c.ay) * d, sx(c.ax + Math.cos(c.a) * c.len) * d, sy(c.ay + Math.sin(c.a) * c.len) * d, s, d);
  }
  // behind a dashing bird: where it has just been, and speed lines
  function streak(ctx, sh, p, vel, d, s, dt) {
    const list = trails.get(sh) || [];
    trails.set(sh, list);
    if (dt > 0) { list.push({ x: p.x, y: p.y }); if (list.length > 14) list.shift(); }
    if (Math.hypot(vel.x, vel.y) < 6) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round';
    for (let i = 1; i < list.length; i++) {
      const k = i / list.length, a = list[i - 1], b = list[i];
      for (const [col, w] of [[`rgba(232, 130, 42, ${0.75 * k})`, sh.r * 1.7 * k], [`rgba(255, 246, 180, ${k})`, sh.r * 0.8 * k]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.beginPath(); ctx.moveTo(sx(a.x) * d, sy(a.y) * d); ctx.lineTo(sx(b.x) * d, sy(b.y) * d); ctx.stroke();
      }
    }
  }
  // a dot of the path: a white paper round with its shadow
  function dot(ctx, p, d, r, a) {
    const x = sx(p.x) * d, y = sy(p.y) * d;
    ctx.globalAlpha = a;
    ctx.fillStyle = `rgba(${SH},.3)`; ctx.beginPath(); ctx.arc(x, y + d * 0.8, r + d * 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // how to pull: a ghost finger draws the shot back and lets go
  function drawHint(ctx, d, time) {
    const k = (time % 2.4) / 2.4, pull = Math.min(1, k / 0.6), angle = 0.5;
    if (k > 0.8) return;
    const p = pullPoint(angle, 0.8 * pull), x = sx(p.x - 0.6) * d, y = sy(p.y - 0.9) * d, u = L.u * d;
    ctx.fillStyle = 'rgba(255, 253, 246, .7)';
    ctx.beginPath(); ctx.arc(x, y, u * 0.55, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(51, 80, 92, .45)'; ctx.lineWidth = Math.max(2, u * 0.06);
    ctx.beginPath(); ctx.arc(x, y, u * 0.55 + (k < 0.1 ? (0.1 - k) * 8 * u : 0), 0, TAU); ctx.stroke();
  }

  return {
    L, layout, setLevel, onEvents, draw, calm,
    get ropes() { return [...ropeAt.keys()]; },   // the ropes it last drew (for test/view.test.js)
    get busy() { return shake > 0 || flash > 0 || rings.length > 0 || pads.some((p) => p.t < 0.7) || cuts.some((c) => c.t < 3) || parts.some((p) => p.on); },
    // CSS px → world
    worldX: (x) => (x - L.ox) / L.u,
    worldY: (y) => (L.gy - y) / L.u,
    sx, sy,
  };
}

// a level's picture for the levels sheet: the pieces where they stand, no physics
export function paintThumb(cv, i, w, h, dpr, chapter = 0) {
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'), u = (w / 10) * dpr, ox = -2.7 * u, gy = h * dpr * 0.84, th = themeOf(chapter);
  ctx.fillStyle = th.page; ctx.fillRect(0, 0, cv.width, gy);
  ctx.fillStyle = th.ground; ctx.fillRect(0, gy, cv.width, cv.height - gy);
  const col = { wood: '#d9a066', stone: '#8d97a3', glass: '#8fd0e0', rock: th.rock, tnt: '#dc4436' };
  const dot = (r, c, y = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, y, r, 0, TAU); ctx.fill(); };
  for (const it of LEVELS[i].items) for (const p of it.hang || []) {
    ctx.strokeStyle = '#7a5132'; ctx.lineWidth = Math.max(1, 0.12 * u); ctx.beginPath(); ctx.moveTo(ox + p.x * u, gy - p.y * u); ctx.lineTo(ox + (it.x + (p.at || 0)) * u, gy - it.y * u); ctx.stroke();
  }
  for (const it of LEVELS[i].items) {
    const x = ox + it.x * u, y = gy - it.y * u;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-(it.a || 0));
    if (it.k === 'target') { dot(it.r * u, '#ee7f9b'); if (it.helmet) { ctx.fillStyle = '#5f6d45'; ctx.beginPath(); ctx.arc(0, -it.r * u * 0.25, it.r * u * 1.12, Math.PI, 0); ctx.fill(); } }
    else if (it.k === 'ball') dot(it.r * u, col[it.mat]);
    else if (it.k === 'pad') { ctx.fillStyle = '#ff5d8f'; ctx.fillRect(-it.w * u / 2, -0.22 * u, it.w * u, 0.44 * u); }
    else if (it.k === 'tri') {
      ctx.fillStyle = col[it.mat]; ctx.beginPath(); const hw = it.w * u / 2, hh = it.h * u / 2;
      ctx.moveTo(-hw, hh); ctx.lineTo(hw, hh); ctx.lineTo(it.flip ? hw : -hw, -hh); ctx.closePath(); ctx.fill();
    } else {
      const bw = it.w * u, bh = it.h * u;
      ctx.fillStyle = col[it.k === 'tnt' ? 'tnt' : it.mat]; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      if (it.k === 'tnt') { ctx.fillStyle = '#fff1cf'; ctx.fillRect(-bw / 2, -bh * 0.15, bw, bh * 0.3); }
    }
    ctx.restore();
  }
}
export { paintBlock };
