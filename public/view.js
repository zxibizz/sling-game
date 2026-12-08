// The drawing: the layout of the world on the screen, the background (its own canvas, under the game's, drawn when the
// size or the level changes), the blocks (sprites cached per size, material and crack stage, turned per frame), the
// sling, the shots, the aim, the shards and dust of every break.
//
// The world's y points up; on the screen x = ox + x·u, y = gy − y·u (CSS px). The screen always shows the world from
// x = 0 to VW; on a phone held upright the ground lies two thirds down and the earth below it is where the thumb
// pulls. Breaks shake the screen a little (both canvases move together, so the blocks stay on the ground).
import { VW, SLING, G, MAT, SHOT, preview, pullPoint } from './core.js';
import { LEVELS } from './levels.js';

const TAU = Math.PI * 2;
const PAL = {
  wood: { hi: '#ffd08a', a: '#f2b263', b: '#c77b38', edge: '#6d3a16', grain: 'rgba(120, 58, 18, .32)', bits: ['#f4b96c', '#d08640', '#9a5826'] },
  stone: { hi: '#eef3f8', a: '#c3ccd8', b: '#7f8b9b', edge: '#454e5c', grain: 'rgba(60, 70, 85, .28)', bits: ['#c6cfdb', '#98a3b2', '#6b7584'] },
  glass: { hi: '#ffffff', a: 'rgba(196, 240, 255, .62)', b: 'rgba(110, 196, 240, .5)', edge: 'rgba(40, 130, 190, .9)', grain: 'rgba(255, 255, 255, .55)', bits: ['#e8fbff', '#a6e2ff', '#ffffff'] },
  gem: { bits: ['#ff6fc0', '#ffd1ec', '#ffe26b'] },
};
const SHOT_COL = {
  ball: ['#ffb0a0', '#ff4a3d', '#a8101c', '#5c0710'],
  heavy: ['#f4f7fb', '#8d97a6', '#3a424e', '#1b2028'],
  triple: ['#c7ecff', '#3fa9ff', '#1351c4', '#0a2a6b'],
  bomb: ['#9aa0b4', '#4a4f62', '#1c1e28', '#07080c'],
};

// a fixed random for the looks (cracks, grain, speckles): the same block looks the same every frame
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function rnd(seed) { let i = 0; return () => hash(seed * 7919 + i++); }

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hexPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? ctx.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
  ctx.closePath();
}

// ---------- sprites ----------
// A block in its own frame: the middle at the canvas's middle, device pixels. The light comes from the top left of the
// block itself (it turns with it).
function shapePath(ctx, o, s) {
  if (o.k === 'ball') { ctx.beginPath(); ctx.arc(0, 0, o.r * s, 0, TAU); return; }
  if (o.k === 'target') { hexPath(ctx, o.r * s); return; }
  const w = o.w * s, h = o.h * s;
  if (o.k === 'tri') {
    ctx.beginPath();
    if (!o.flip) { ctx.moveTo(-w / 2, h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, -h / 2); }
    else { ctx.moveTo(-w / 2, h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(w / 2, -h / 2); }
    ctx.closePath(); return;
  }
  if (o.mat === 'stone') {   // chipped corners
    const c = Math.min(w, h) * 0.16;
    ctx.beginPath(); ctx.moveTo(-w / 2 + c, -h / 2); ctx.lineTo(w / 2 - c, -h / 2); ctx.lineTo(w / 2, -h / 2 + c); ctx.lineTo(w / 2, h / 2 - c);
    ctx.lineTo(w / 2 - c, h / 2); ctx.lineTo(-w / 2 + c, h / 2); ctx.lineTo(-w / 2, h / 2 - c); ctx.lineTo(-w / 2, -h / 2 + c); ctx.closePath(); return;
  }
  rr(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * (o.mat === 'glass' ? 0.12 : 0.18));
}
function sizeOf(o) { return o.k === 'ball' || o.k === 'target' ? [o.r * 2, o.r * 2] : [o.w, o.h]; }

function paintBlock(ctx, o, s, crack, seed) {
  const P = PAL[o.mat], [bw, bh] = sizeOf(o), w = bw * s, h = bh * s, lw = Math.max(1, s * 0.035);
  const R = rnd(seed);
  shapePath(ctx, o, s);
  if (o.k === 'ball') {
    const g = ctx.createRadialGradient(-w * 0.18, -h * 0.22, w * 0.05, 0, 0, w * 0.55);
    g.addColorStop(0, P.hi); g.addColorStop(0.35, P.a); g.addColorStop(1, P.b);
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(-w * 0.3, -h / 2, w * 0.3, h / 2);
    g.addColorStop(0, P.a); g.addColorStop(1, P.b);
    ctx.fillStyle = g;
  }
  ctx.fill();
  ctx.save(); shapePath(ctx, o, s); ctx.clip();
  // the grain: wood — wavy lines along the long side; stone — speckles; glass — two glints
  if (o.mat === 'wood') {
    ctx.strokeStyle = P.grain; ctx.lineWidth = Math.max(1, s * 0.025);
    const along = w >= h, len = along ? w : h, across = along ? h : w, n = Math.max(2, Math.round(across / (s * 0.17)));
    for (let i = 0; i < n; i++) {
      const off = -across / 2 + (i + 0.5 + (R() - 0.5) * 0.5) * across / n, amp = s * 0.03 * (0.5 + R()), ph = R() * TAU;
      ctx.beginPath();
      for (let t = 0; t <= 12; t++) {
        const p = -len / 2 + (t / 12) * len, q = off + Math.sin(ph + t * 0.9) * amp;
        along ? (t ? ctx.lineTo(p, q) : ctx.moveTo(p, q)) : (t ? ctx.lineTo(q, p) : ctx.moveTo(q, p));
      }
      ctx.stroke();
    }
    if (o.k === 'ball') { ctx.beginPath(); ctx.arc(0, 0, w * 0.22, 0, TAU); ctx.arc(0, 0, w * 0.36, 0, TAU); ctx.stroke(); }
    else if (Math.max(w, h) > s * 1.2) {   // nails at the ends of a plank
      ctx.fillStyle = 'rgba(80, 40, 15, .55)';
      const along2 = w >= h, e = (along2 ? w : h) / 2 - s * 0.14;
      for (const d of [-e, e]) { ctx.beginPath(); ctx.arc(along2 ? d : 0, along2 ? 0 : d, s * 0.035, 0, TAU); ctx.fill(); }
    }
  } else if (o.mat === 'stone') {
    const n = Math.round(w * h / (s * s) * 26) + 4;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = R() < 0.5 ? 'rgba(60, 70, 85, .22)' : 'rgba(255, 255, 255, .22)';
      ctx.beginPath(); ctx.arc((R() - 0.5) * w, (R() - 0.5) * h, s * (0.015 + R() * 0.03), 0, TAU); ctx.fill();
    }
  } else if (o.mat === 'glass') {
    ctx.fillStyle = 'rgba(255, 255, 255, .5)';
    const d = Math.max(w, h);
    for (const [x, ww] of [[-0.18, 0.12], [0.08, 0.05]]) {
      ctx.beginPath(); ctx.moveTo((x - 0.5) * d, d * 0.6); ctx.lineTo((x - 0.5 + ww) * d, d * 0.6); ctx.lineTo((x + 0.5 + ww) * d, -d * 0.6); ctx.lineTo((x + 0.5) * d, -d * 0.6); ctx.closePath(); ctx.fill();
    }
  }
  // the bevel: light along the top and left, shade along the bottom and right
  const bev = Math.max(1.5, s * 0.07);
  ctx.lineWidth = bev * 2;
  ctx.strokeStyle = o.mat === 'glass' ? 'rgba(255, 255, 255, .55)' : 'rgba(0, 0, 0, .2)';
  ctx.save(); ctx.translate(-bev * 0.6, -bev * 0.6); shapePath(ctx, o, s); ctx.restore();
  ctx.stroke();
  ctx.strokeStyle = o.mat === 'glass' ? 'rgba(255, 255, 255, .8)' : 'rgba(255, 246, 225, .55)';
  ctx.save(); ctx.translate(bev * 0.7, bev * 0.7); shapePath(ctx, o, s); ctx.restore();
  ctx.lineWidth = bev; ctx.stroke();
  // cracks
  if (crack > 0) {
    ctx.strokeStyle = o.mat === 'glass' ? 'rgba(255, 255, 255, .95)' : 'rgba(40, 20, 10, .6)';
    ctx.lineWidth = Math.max(1, s * (o.mat === 'glass' ? 0.022 : 0.03));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const C = rnd(seed + 99), n = crack * 2 + (o.mat === 'glass' ? 1 : 0);
    for (let i = 0; i < n; i++) {
      let x = (C() - 0.5) * w * 0.7, y = (C() - 0.5) * h * 0.7, a = C() * TAU;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) { a += (C() - 0.5) * 1.4; const l = Math.min(w, h) * (0.15 + C() * 0.2); x += Math.cos(a) * l; y += Math.sin(a) * l; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  ctx.restore();
  shapePath(ctx, o, s);
  ctx.strokeStyle = P.edge; ctx.lineWidth = lw; ctx.stroke();
}

function paintGem(ctx, r) {
  hexPath(ctx, r);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#ff8fd0'); g.addColorStop(0.5, '#f03d9e'); g.addColorStop(1, '#a3126f');
  ctx.fillStyle = g; ctx.fill();
  // facets: an inner hexagon and spokes, the top ones lit
  const ri = r * 0.52, pt = (rad, i) => [Math.cos(i * Math.PI / 3) * rad, -Math.sin(i * Math.PI / 3) * rad];
  for (let i = 0; i < 6; i++) {
    const [ax, ay] = pt(r, i), [bx, by] = pt(r, i + 1), [cx, cy] = pt(ri, i + 1), [dx, dy] = pt(ri, i);
    const up = (ay + by) / 2 < 0;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.lineTo(dx, dy); ctx.closePath();
    ctx.fillStyle = up ? (i === 1 ? 'rgba(255, 255, 255, .42)' : 'rgba(255, 220, 240, .22)') : 'rgba(90, 0, 60, .2)';
    ctx.fill();
  }
  hexPath(ctx, ri);
  const gi = ctx.createLinearGradient(-ri, -ri, ri, ri);
  gi.addColorStop(0, '#ffc2e6'); gi.addColorStop(1, '#ff4fae');
  ctx.fillStyle = gi; ctx.fill();
  // a sparkle
  ctx.fillStyle = '#fff';
  ctx.beginPath(); const sx = -r * 0.22, sy = -r * 0.24, k = r * 0.2;
  ctx.moveTo(sx, sy - k); ctx.quadraticCurveTo(sx, sy, sx + k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + k); ctx.quadraticCurveTo(sx, sy, sx - k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - k); ctx.fill();
  hexPath(ctx, r);
  ctx.strokeStyle = '#6e0a4c'; ctx.lineWidth = Math.max(1, r * 0.09); ctx.stroke();
}
function paintShot(ctx, kind, r) {
  const c = SHOT_COL[kind];
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.05);
  g.addColorStop(0, c[0]); g.addColorStop(0.3, c[1]); g.addColorStop(0.85, c[2]); g.addColorStop(1, c[3]);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = g; ctx.fill();
  if (kind === 'heavy') {   // a band around a stone ball
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(20, 24, 30, .5)'; ctx.lineWidth = r * 0.16;
    ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 1.02, r * 0.32, -0.35, 0, TAU); ctx.stroke(); ctx.restore();
  } else if (kind === 'triple') {
    ctx.fillStyle = 'rgba(255, 255, 255, .85)';
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42 + r * 0.08, r * 0.15, 0, TAU); ctx.fill(); }
  } else if (kind === 'bomb') {
    ctx.strokeStyle = '#ff9a1f'; ctx.lineWidth = r * 0.2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, -0.4, 0.4 + Math.PI); ctx.stroke();
    ctx.fillStyle = '#c9cfdc'; rr(ctx, -r * 0.22, -r * 1.12, r * 0.44, r * 0.3, r * 0.06); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, .75)';
  ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.24, r * 0.14, -0.7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.strokeStyle = 'rgba(0, 0, 0, .45)'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.stroke();
}

const sprites = new Map();
function sprite(key, wPx, hPx, paint) {
  let sp = sprites.get(key);
  if (sp) return sp;
  const pad = 4, cv = document.createElement('canvas');
  cv.width = Math.ceil(wPx + pad * 2); cv.height = Math.ceil(hPx + pad * 2);
  const ctx = cv.getContext('2d');
  ctx.translate(cv.width / 2, cv.height / 2);
  paint(ctx);
  sp = { cv, hw: cv.width / 2, hh: cv.height / 2 };
  if (sprites.size > 400) sprites.clear();
  sprites.set(key, sp);
  return sp;
}
const crackOf = (o) => (o.k === 'target' ? 0 : o.hp / o.max > 0.66 ? 0 : o.hp / o.max > 0.33 ? 1 : 2);
function blockSprite(o, s) {
  const crack = crackOf(o), [bw, bh] = sizeOf(o);
  const key = `${o.k}|${o.mat}|${bw}|${bh}|${o.flip ? 1 : 0}|${crack}|${s.toFixed(2)}|${o.id % 3}`;
  return sprite(key, bw * s, bh * s, (ctx) => (o.k === 'target' ? paintGem(ctx, o.r * s) : paintBlock(ctx, o, s, crack, (o.id % 3) + bw * 31 + bh * 17)));
}
const shotSprite = (kind, r, s) => sprite(`shot|${kind}|${r}|${s.toFixed(2)}`, r * 2 * s, r * 2 * s, (ctx) => paintShot(ctx, kind, r * s));

// ---------- particles ----------
const MAXP = 500;
const parts = [];
for (let i = 0; i < MAXP; i++) parts.push({ on: false });
function spawn(p) {
  for (const q of parts) if (!q.on) { Object.assign(q, { on: true, t: 0, va: 0, a: 0, grav: 1, bounce: 0.35, ...p }); return q; }
  return null;
}

export function createView() {
  const L = { u: 20, ox: 0, gy: 0, w: 0, h: 0, top: 0, dpr: 1 };
  let shake = 0, shakeT = 0, flash = 0, flashAt = null, backDirty = true, backC = null, frontC = null, levelDef = null;
  const rings = [];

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
  function setLevel(def) { levelDef = def; backDirty = true; for (const p of parts) p.on = false; rings.length = 0; shake = 0; }

  // ---------- the background ----------
  function paintBack() {
    const c = backC, ctx = c.ctx, d = c.dpr;
    backDirty = false;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const W = L.w, H = L.h, gy = L.gy, u = L.u;
    const sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, '#2f7fd8'); sky.addColorStop(0.55, '#7cc4f5'); sky.addColorStop(1, '#d9f3ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy + 2);
    // the sun's glow, no disc
    const sun = ctx.createRadialGradient(W * 0.82, gy * 0.22, 0, W * 0.82, gy * 0.22, Math.max(W, gy) * 0.6);
    sun.addColorStop(0, 'rgba(255, 246, 210, .85)'); sun.addColorStop(0.25, 'rgba(255, 236, 190, .35)'); sun.addColorStop(1, 'rgba(255, 236, 190, 0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, gy);
    // long thin clouds, faint
    const R = rnd(7);
    for (let i = 0; i < 6; i++) {
      const cx = R() * W, cy = gy * (0.12 + R() * 0.45), cw = u * (3 + R() * 5), ch = u * (0.35 + R() * 0.3);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, cw);
      g.addColorStop(0, 'rgba(255, 255, 255, .55)'); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ch / cw); ctx.translate(-cx, -cy);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, cw, 0, TAU); ctx.fill(); ctx.restore();
    }
    // far mountains, then near hills
    const ridge = (base, amp, seed, colTop, colBot, step) => {
      const Rr = rnd(seed);
      const ph = [Rr() * TAU, Rr() * TAU, Rr() * TAU];
      ctx.beginPath(); ctx.moveTo(0, gy);
      for (let x = 0; x <= W + step; x += step) {
        const k = x / u;
        const y = base - amp * (0.55 * Math.sin(k * 0.21 + ph[0]) + 0.3 * Math.sin(k * 0.53 + ph[1]) + 0.15 * Math.sin(k * 1.31 + ph[2]));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, gy); ctx.closePath();
      const g = ctx.createLinearGradient(0, base - amp, 0, gy);
      g.addColorStop(0, colTop); g.addColorStop(1, colBot);
      ctx.fillStyle = g; ctx.fill();
    };
    ridge(gy - u * 4.2, u * 2.2, 3, '#9cc3e6', '#c9e6f7', 6);
    ridge(gy - u * 2.2, u * 1.4, 5, '#8fcf7a', '#b9e3a2', 5);
    ridge(gy - u * 0.9, u * 0.8, 9, '#6fbd5c', '#93d27a', 4);
    // the ground: grass on top, earth below
    const earth = ctx.createLinearGradient(0, gy, 0, H);
    earth.addColorStop(0, '#9a6235'); earth.addColorStop(0.25, '#7a4a28'); earth.addColorStop(1, '#4a2c18');
    ctx.fillStyle = earth; ctx.fillRect(0, gy, W, H - gy);
    const E = rnd(11);
    for (let i = 0; i < 4; i++) {   // strata
      ctx.strokeStyle = 'rgba(40, 20, 8, .18)'; ctx.lineWidth = Math.max(1, u * 0.08);
      const y0 = gy + u * (1.1 + i * 1.3) + E() * u * 0.4;
      ctx.beginPath(); for (let x = 0; x <= W + 8; x += 8) { const y = y0 + Math.sin(x / u * 0.6 + i * 2) * u * 0.15; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    }
    for (let i = 0; i < W * (H - gy) / (u * u) * 0.9; i++) {   // pebbles
      const x = E() * W, y = gy + u * 0.5 + E() * (H - gy), r = u * (0.06 + E() * 0.12);
      ctx.fillStyle = E() < 0.5 ? 'rgba(40, 22, 10, .3)' : 'rgba(255, 220, 170, .14)';
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, E() * 3, 0, TAU); ctx.fill();
    }
    const grass = ctx.createLinearGradient(0, gy - u * 0.12, 0, gy + u * 0.42);
    grass.addColorStop(0, '#a6ec6a'); grass.addColorStop(0.45, '#5fbf3c'); grass.addColorStop(1, '#3d8f2a');
    ctx.fillStyle = grass;
    ctx.beginPath(); ctx.moveTo(0, gy + u * 0.42);
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, gy + u * 0.36 + Math.sin(x * 0.7) * u * 0.05 + (E() - 0.5) * u * 0.06);
    ctx.lineTo(W, gy - u * 0.02); ctx.lineTo(0, gy - u * 0.02); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220, 255, 170, .55)'; ctx.fillRect(0, gy - u * 0.02, W, Math.max(1, u * 0.06));
    // the rocks of the level
    if (levelDef) for (const it of levelDef.items) if (it.k === 'rock') paintRock(ctx, it);
    // the sling's back arm
    paintSling(ctx, true);
  }
  function paintRock(ctx, it) {
    const u = L.u, x = sx(it.x - it.w / 2), y = sy(it.y + it.h / 2), w = it.w * u, h = it.h * u;
    const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, '#8d96a3'); g.addColorStop(1, '#4b525d');
    rr(ctx, x, y, w, h, u * 0.22); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, u * 0.22); ctx.clip();
    const R = rnd(Math.round(it.x * 13 + it.w * 7));
    for (let i = 0; i < w * h / (u * u) * 3; i++) {
      ctx.fillStyle = R() < 0.5 ? 'rgba(20, 24, 32, .18)' : 'rgba(255, 255, 255, .12)';
      ctx.beginPath(); ctx.ellipse(x + R() * w, y + R() * h, u * (0.1 + R() * 0.25), u * (0.06 + R() * 0.12), R() * 3, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, .22)'; ctx.fillRect(x + w - u * 0.18, y, u * 0.18, h);
    ctx.fillStyle = 'rgba(255, 255, 255, .18)'; ctx.fillRect(x, y, u * 0.12, h);
    // moss on top
    const m = ctx.createLinearGradient(0, y, 0, y + u * 0.4);
    m.addColorStop(0, '#a6ec6a'); m.addColorStop(1, '#4e9f35');
    ctx.fillStyle = m; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k <= 10; k++) ctx.lineTo(x + w * k / 10, y + u * (0.22 + (k % 2) * 0.12));
    ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
    ctx.restore();
    rr(ctx, x, y, w, h, u * 0.22); ctx.strokeStyle = '#2f343c'; ctx.lineWidth = Math.max(1, u * 0.05); ctx.stroke();
  }
  // the sling: a wooden fork; back = the far arm (on the background), else the near arm and the post
  const FORK = { x: SLING.x, base: 0, top: SLING.y + 0.25, spread: 0.36 };
  function paintSling(ctx, back) {
    const u = L.u, lw = u * 0.2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const armX = back ? FORK.x + FORK.spread : FORK.x - FORK.spread;
    const wood = (w, col) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
    ctx.beginPath();
    if (back) { ctx.moveTo(sx(FORK.x), sy(1.25)); ctx.quadraticCurveTo(sx(armX), sy(1.45), sx(armX), sy(FORK.top)); }
    else { ctx.moveTo(sx(FORK.x), sy(0)); ctx.lineTo(sx(FORK.x), sy(1.25)); ctx.quadraticCurveTo(sx(armX), sy(1.45), sx(armX), sy(FORK.top)); }
    wood(lw + Math.max(2, u * 0.06), '#4d2a12');
    wood(lw, back ? '#9a5a2a' : '#c47a3c');
    ctx.save(); ctx.translate(-lw * 0.18, 0); wood(lw * 0.3, back ? 'rgba(255, 210, 150, .25)' : 'rgba(255, 220, 160, .55)'); ctx.restore();
    // a strap at the arm's top
    ctx.fillStyle = back ? '#5a2f20' : '#6e3524';
    rr(ctx, sx(armX) - lw * 0.62, sy(FORK.top) + lw * 0.2, lw * 1.24, lw * 0.6, lw * 0.2); ctx.fill();
  }
  function band(ctx, from, to, col, w) {
    ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(sx(from.x), sy(from.y)); ctx.lineTo(sx(to.x), sy(to.y)); ctx.stroke();
  }

  // ---------- events → effects ----------
  function onEvents(events, time) {
    for (const e of events) {
      if (e.type === 'break') breakFx(e, false);
      else if (e.type === 'pop') breakFx(e, true);
      else if (e.type === 'boom') {
        flash = 1; flashAt = { x: e.x, y: e.y, r: e.r };
        rings.push({ x: e.x, y: e.y, t: 0, max: e.r * 1.1, col: '255, 170, 60', w: 0.22 });
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 4 + Math.random() * 7; spawn({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.4, size: 0.1, col: Math.random() < 0.5 ? '#ffd35a' : '#ff7a2a', grav: 0.3 }); }
        for (let i = 0; i < 9; i++) { const a = Math.random() * TAU; spawn({ kind: 'dust', x: e.x + Math.cos(a) * 0.6, y: e.y + Math.sin(a) * 0.6, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 + 0.6, life: 0.9 + Math.random() * 0.5, size: 0.7 + Math.random() * 0.5, col: '120, 110, 100', grav: -0.05 }); }
        kick(1);
      } else if (e.type === 'poof') {
        for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; spawn({ kind: 'dust', x: e.x, y: e.y, vx: Math.cos(a) * 0.9, vy: Math.abs(Math.sin(a)) * 0.9, life: 0.6, size: 0.35, col: '255, 255, 255', grav: -0.1 }); }
      } else if (e.type === 'split') {
        rings.push({ x: e.x, y: e.y, t: 0, max: 0.9, col: '120, 200, 255', w: 0.1 });
      } else if (e.type === 'hit' && e.k > 0.5) kick(e.k * 0.25);
    }
  }
  function kick(k) { shake = Math.min(1, Math.max(shake, k)); }
  function breakFx(e, gem) {
    const P = PAL[e.mat], [bw, bh] = e.k === 'ball' || gem ? [e.r * 2, e.r * 2] : [e.w, e.h];
    const area = bw * bh, ca = Math.cos(e.a), sa = Math.sin(e.a);
    const n = Math.round(Math.min(22, Math.max(7, area * (e.mat === 'glass' ? 30 : 18))));
    for (let i = 0; i < n; i++) {
      const lx = (Math.random() - 0.5) * bw, ly = (Math.random() - 0.5) * bh;
      const x = e.x + lx * ca - ly * sa, y = e.y + lx * sa + ly * ca;
      const dir = Math.atan2(y - e.y, x - e.x) + (Math.random() - 0.5), v = 1.5 + Math.random() * (gem ? 5 : 3.5);
      const size = (e.mat === 'glass' ? 0.08 + Math.random() * 0.12 : 0.1 + Math.random() * 0.16) * (e.mat === 'stone' ? 1.25 : 1);
      spawn({ kind: e.mat === 'wood' && Math.random() < 0.5 ? 'splinter' : 'shard', x, y, vx: e.vx * 0.35 + Math.cos(dir) * v, vy: e.vy * 0.35 + Math.sin(dir) * v + 1.5, a: Math.random() * TAU, va: (Math.random() - 0.5) * 18,
        life: 1.1 + Math.random() * 0.9, size, col: P.bits[i % 3], glass: e.mat === 'glass' });
    }
    if (e.mat !== 'glass') for (let i = 0; i < (gem ? 0 : 3 + Math.round(area * 2)); i++) {
      spawn({ kind: 'dust', x: e.x + (Math.random() - 0.5) * bw, y: e.y + (Math.random() - 0.5) * bh, vx: (Math.random() - 0.5) * 1.2, vy: 0.3 + Math.random() * 0.6, life: 0.8 + Math.random() * 0.6, size: 0.3 + Math.random() * 0.35, col: e.mat === 'stone' ? '190, 196, 205' : '214, 170, 120', grav: -0.04 });
    }
    if (gem) {
      rings.push({ x: e.x, y: e.y, t: 0, max: 1.5, col: '255, 120, 200', w: 0.14 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = 3 + Math.random() * 3; spawn({ kind: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, life: 0.6 + Math.random() * 0.4, size: 0.13, col: ['#ffffff', '#ffe26b', '#ff8fd0'][i % 3], grav: 0.25 }); }
      kick(0.45);
    } else kick(e.mat === 'stone' ? 0.5 : e.mat === 'wood' ? 0.25 : 0.15);
  }

  function stepParts(dt) {
    for (const p of parts) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.life) { p.on = false; continue; }
      p.vy -= G * p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.kind === 'dust') { p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5; }
      if (p.bounce && p.y < p.size * 0.4 && p.vy < 0 && p.kind !== 'dust') {
        p.y = p.size * 0.4; p.vy *= -p.bounce; p.vx *= 0.6; p.va *= 0.5;
        if (Math.abs(p.vy) < 0.5) { p.vy = 0; p.va = 0; }
      }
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
      } else if (p.kind === 'spark') {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = al; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.3, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.3, y); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y + s * 0.3); ctx.lineTo(x + s, y); ctx.lineTo(x, y - s * 0.3); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        const c = Math.cos(-p.a), sn = Math.sin(-p.a);
        ctx.setTransform(c, sn, -sn, c, x, y);
        ctx.globalAlpha = al * (p.glass ? 0.85 : 1);
        ctx.fillStyle = p.col;
        if (p.kind === 'splinter') ctx.fillRect(-s, -s * 0.18, s * 2, s * 0.36);
        else { ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(s, -s * 0.2); ctx.lineTo(-s * 0.2, s * 0.8); ctx.closePath(); ctx.fill(); }
        if (!p.glass) { ctx.strokeStyle = 'rgba(0, 0, 0, .25)'; ctx.lineWidth = Math.max(1, s * 0.15); ctx.stroke(); }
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
  // opts: time; aim — { angle, power } while pulled; hint — show how to pull; dim — the home screen's shade
  function draw(c, g, { time, dt = 0, aim = null, hint = false, dim = 0, shakeOn = true }) {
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
      ctx.fillStyle = 'rgba(255, 255, 255, .7)';
      for (let i = 0; i < sh.trail.length; i++) { const p = sh.trail[i]; ctx.beginPath(); ctx.arc(sx(p.x) * d, sy(p.y) * d, s * (i % 2 ? 0.05 : 0.08), 0, TAU); ctx.fill(); }
    }
    // the gems' glow
    for (const o of g.objs) {
      if (o.k !== 'target') continue;
      const p = o.body.getPosition(), x = sx(p.x) * d, y = sy(p.y) * d, r = o.r * s * (1.9 + 0.15 * Math.sin(time * 3 + o.id));
      const gl = ctx.createRadialGradient(x, y, 0, x, y, r);
      gl.addColorStop(0, 'rgba(255, 120, 210, .5)'); gl.addColorStop(1, 'rgba(255, 120, 210, 0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    // the blocks and gems
    for (const o of g.objs) {
      const sp = blockSprite(o, s), p = o.body.getPosition(), a = o.body.getAngle(), co = Math.cos(a), si = Math.sin(a);
      ctx.setTransform(co, -si, si, co, sx(p.x) * d, sy(p.y) * d);
      ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
      if (o.knock > 0.05) {   // a flash where it was hit
        ctx.globalAlpha = Math.min(o.mat === 'glass' ? 0.5 : 0.3, o.knock); ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // a marker over each gem: a small bobbing arrow
    for (const o of g.objs) {
      if (o.k !== 'target') continue;
      const p = o.body.getPosition(), x = sx(p.x) * d, y = (sy(p.y + o.r) - u * (0.45 + 0.12 * Math.sin(time * 4 + o.id))) * d, k = u * 0.2 * d;
      ctx.fillStyle = 'rgba(255, 255, 255, .92)'; ctx.strokeStyle = 'rgba(150, 10, 100, .7)'; ctx.lineWidth = Math.max(1, d * 1.5);
      ctx.beginPath(); ctx.moveTo(x - k, y - k * 0.9); ctx.lineTo(x + k, y - k * 0.9); ctx.lineTo(x, y + k * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // the sling: back band, the shot in it, front band, the near arm
    const backTip = { x: FORK.x + FORK.spread, y: FORK.top }, frontTip = { x: FORK.x - FORK.spread, y: FORK.top };
    const loaded = g.state === 'aim' && g.next;
    const pull = loaded ? (aim ? pullPoint(aim.angle, aim.power) : { x: SLING.x, y: SLING.y }) : null;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const bandW = Math.max(2, u * 0.13);
    if (pull) band(ctx, backTip, pull, '#7a1e1e', bandW);
    else band(ctx, backTip, { x: SLING.x, y: SLING.y - 0.05 }, '#7a1e1e', bandW * 0.8);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // the aim: the first stretch of the flight
    if (aim && loaded) {
      const pts = preview(aim.angle, aim.power, 9, 0.62);
      for (let i = 0; i < pts.length; i++) {
        const k = 1 - i / pts.length;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + 0.6 * k})`;
        ctx.beginPath(); ctx.arc(sx(pts[i].x) * d, sy(pts[i].y) * d, s * (0.06 + 0.07 * k), 0, TAU); ctx.fill();
      }
    }
    if (pull) {
      const kind = g.next, r = SHOT[kind].r, sp = shotSprite(kind, r, s);
      ctx.drawImage(sp.cv, sx(pull.x) * d - sp.hw, sy(pull.y) * d - sp.hh);
    }
    for (const sh of g.shots) {
      const sp = shotSprite(sh.kind, sh.r, s), p = sh.body.getPosition(), a = sh.body.getAngle(), co = Math.cos(a), si = Math.sin(a);
      ctx.setTransform(co, -si, si, co, sx(p.x) * d, sy(p.y) * d);
      ctx.drawImage(sp.cv, -sp.hw, -sp.hh);
      if ((sh.kind === 'triple' || sh.kind === 'bomb') && !sh.used) {   // tap me: a ring that keeps calling
        const k = (time * 2.2) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * (1 - k)})`; ctx.lineWidth = Math.max(2, s * 0.06);
        ctx.beginPath(); ctx.arc(0, 0, sh.r * s * (1.25 + k * 0.9), 0, TAU); ctx.stroke();
      }
      if (sh.kind === 'bomb' && (!sh.used || sh.fuse >= 0)) {   // the fuse's spark
        const fl = 0.7 + 0.3 * Math.sin(time * 40);
        ctx.fillStyle = `rgba(255, 220, 90, ${fl})`; ctx.beginPath(); ctx.arc(0, -sh.r * s * 1.2, sh.r * s * (sh.fuse >= 0 ? 0.45 : 0.28) * fl, 0, TAU); ctx.fill();
      }
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (pull) band(ctx, frontTip, pull, '#a83232', bandW);
    else band(ctx, frontTip, { x: SLING.x, y: SLING.y - 0.05 }, '#a83232', bandW * 0.8);
    paintSling(ctx, false);
    // the queue: the next shots wait on the ground behind the sling
    // (two of them; the count is in the bar above)
    const wait = g.queue.slice(loaded ? 1 : 0, loaded ? 3 : 2);
    let x = SLING.x - 0.62;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const kind of wait) {
      const r = SHOT[kind].r * 0.72, sp = shotSprite(kind, r, s);
      x -= r;
      ctx.drawImage(sp.cv, sx(x) * d - sp.hw, sy(r) * d - sp.hh);
      x -= r + 0.06;
    }
    drawParts(ctx, d);
    // the bomb's flash
    if (flash > 0 && flashAt) {
      const x = sx(flashAt.x) * d, y = sy(flashAt.y) * d, r = flashAt.r * s * (1.2 - flash * 0.4);
      const gl = ctx.createRadialGradient(x, y, 0, x, y, r);
      gl.addColorStop(0, `rgba(255, 255, 230, ${flash})`); gl.addColorStop(0.4, `rgba(255, 190, 80, ${flash * 0.7})`); gl.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      flash = Math.max(0, flash - dt * 4);
    }
    if (hint && g.state === 'aim') drawHint(ctx, d, time);
    if (dim > 0) { ctx.fillStyle = `rgba(8, 24, 48, ${dim})`; ctx.fillRect(0, 0, c.W, c.H); }
  }
  // how to pull: a ghost finger draws the shot back and lets go
  function drawHint(ctx, d, time) {
    const k = (time % 2.4) / 2.4, pull = Math.min(1, k / 0.6), angle = 0.5;
    if (k > 0.8) return;
    const p = pullPoint(angle, 0.8 * pull), x = sx(p.x - 0.6) * d, y = sy(p.y - 0.9) * d, u = L.u * d;
    ctx.fillStyle = 'rgba(255, 255, 255, .5)';
    ctx.beginPath(); ctx.arc(x, y, u * 0.55, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, .9)'; ctx.lineWidth = Math.max(2, u * 0.08);
    ctx.beginPath(); ctx.arc(x, y, u * 0.55 + (k < 0.1 ? (0.1 - k) * 8 * u : 0), 0, TAU); ctx.stroke();
  }

  return {
    L, layout, setLevel, onEvents, draw, calm,
    get busy() { return shake > 0 || flash > 0 || rings.length > 0 || parts.some((p) => p.on); },
    // CSS px → world
    worldX: (x) => (x - L.ox) / L.u,
    worldY: (y) => (L.gy - y) / L.u,
    sx, sy,
  };
}

// a level's picture for the levels sheet: the pieces where they stand, no physics
export function paintThumb(cv, i, w, h, dpr) {
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'), u = (w / 9.6) * dpr, ox = -2.7 * u, gy = h * dpr * 0.84;
  const sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, '#5aa6ea'); sky.addColorStop(1, '#d6f1ff');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, cv.width, gy);
  ctx.fillStyle = '#5fbf3c'; ctx.fillRect(0, gy, cv.width, cv.height - gy);
  const col = { wood: '#e19a52', stone: '#9aa5b4', glass: 'rgba(150, 220, 255, .8)', rock: '#626a76' };
  for (const it of LEVELS[i].items) {
    const x = ox + it.x * u, y = gy - it.y * u;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-(it.a || 0));
    if (it.k === 'target') { ctx.fillStyle = '#f03d9e'; hexPath(ctx, it.r * u); ctx.fill(); }
    else if (it.k === 'ball') { ctx.fillStyle = col[it.mat]; ctx.beginPath(); ctx.arc(0, 0, it.r * u, 0, TAU); ctx.fill(); }
    else if (it.k === 'tri') {
      ctx.fillStyle = col[it.mat]; ctx.beginPath(); const hw = it.w * u / 2, hh = it.h * u / 2;
      ctx.moveTo(-hw, hh); ctx.lineTo(hw, hh); ctx.lineTo(it.flip ? hw : -hw, -hh); ctx.closePath(); ctx.fill();
    } else { ctx.fillStyle = col[it.mat]; ctx.fillRect(-it.w * u / 2, -it.h * u / 2, it.w * u, it.h * u); }
    ctx.restore();
  }
}
export { MAT, paintBlock, paintGem, paintShot };
