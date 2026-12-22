// The new things, cut from paper like the rest: the dynamite crate, the helmet, the springy pad, the rope and its
// hook. Sizes in device pixels; u — device px per CSS px.
import { sheet, SH } from './paper.js';

const TAU = Math.PI * 2;
function box(x, y, w, h, r) {
  const P = new Path2D();
  P.moveTo(x + r, y); P.arcTo(x + w, y, x + w, y + h, r); P.arcTo(x + w, y + h, x, y + h, r);
  P.arcTo(x, y + h, x, y, r); P.arcTo(x, y, x + w, y, r); P.closePath();
  return P;
}
// where the tip of the fuse is, from the middle of a crate w × h
export const fuseTip = (w, h) => ({ x: w * 0.32, y: -h * 0.8 });

// a red paper crate with "TNT" on a cream label and a fuse curling out of its top
export function paintTnt(g, w, h, u) {
  const top = -h / 2;
  g.lineCap = 'round';
  const fuse = () => { const t = fuseTip(w, h); g.beginPath(); g.moveTo(0, top + h * 0.04); g.bezierCurveTo(-w * 0.02, top - h * 0.3, w * 0.24, top - h * 0.02, t.x, t.y); g.stroke(); };
  g.strokeStyle = '#fffdf6'; g.lineWidth = w * 0.16; fuse();
  g.strokeStyle = '#4a3b35'; g.lineWidth = w * 0.09; fuse();
  sheet(g, box(-w / 2, -h / 2, w, h, w * 0.1), '#dc4436', 2, u);
  sheet(g, box(-w / 2, -h / 2, w, h * 0.14, w * 0.06), '#a92c28', 0.6, u);
  sheet(g, box(-w / 2, h * 0.36, w, h * 0.14, w * 0.06), '#a92c28', 0.6, u);
  sheet(g, box(-w * 0.46, -h * 0.2, w * 0.92, h * 0.4, w * 0.04), '#fff1cf', 1, u);
  g.fillStyle = '#3a2a2a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${h * 0.34}px system-ui, sans-serif`;
  g.fillText('TNT', 0, h * 0.02, w * 0.84);
  sheet(g, box(-w * 0.13, top - h * 0.05, w * 0.26, h * 0.1, w * 0.03), '#5a4a44', 0.6, u);
}
// sparks at the tip of a burning fuse
export function sparks(g, x, y, r, time, seed) {
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + seed + Math.floor(time * 18) * 2.4, q = r * (0.55 + 0.45 * Math.abs(Math.sin(i * 7.1 + time * 31)));
    g.strokeStyle = i % 2 ? '#ffb52e' : '#fff6c9'; g.lineWidth = r * 0.17;
    g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke();
  }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.22, 0, TAU); g.fill();
}

// a steel helmet over the top of a head of radius r at the origin
export function paintHelmet(g, r, u) {
  const dome = new Path2D();
  dome.moveTo(-r * 1.04, -r * 0.36);
  dome.bezierCurveTo(-r * 1.04, -r * 1.42, r * 1.04, -r * 1.42, r * 1.04, -r * 0.36);
  dome.closePath();
  sheet(g, dome, '#7b8a5c', 1.6, u, 0.5);
  sheet(g, box(-r * 1.22, -r * 0.5, r * 2.44, r * 0.22, r * 0.11), '#5f6d45', 1, u);
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath(); g.ellipse(-r * 0.45, -r * 0.89, r * 0.23, r * 0.1, -0.6, 0, TAU); g.fill();
  g.fillStyle = '#e9e4cf'; g.beginPath(); g.arc(r * 0.04, -r * 0.8, r * 0.11, 0, TAU); g.fill();
}

// the pad: a bright springy strip on a dark base, its middle at the origin, the top face up; bend — px the middle sags
export function paintPad(g, w, h, bend, u) {
  const base = box(-w / 2, h * 0.12, w, h * 0.38, h * 0.18);
  sheet(g, base, '#3f4a66', 2, u);
  // the springs between the base and the strip
  g.strokeStyle = '#59627c'; g.lineWidth = Math.max(2, h * 0.11); g.lineJoin = 'round';
  const n = Math.max(2, Math.round(w / (h * 1.6)));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n, k = 1 - ((2 * x) / w) ** 2, y0 = -h * 0.14 + bend * k, y1 = h * 0.16;
    g.beginPath(); g.moveTo(x - h * 0.2, y0);
    for (let j = 1; j <= 3; j++) g.lineTo(x + (j % 2 ? h * 0.2 : -h * 0.2), y0 + (y1 - y0) * j / 3);
    g.stroke();
  }
  const strip = new Path2D(), q = bend * 2;   // a quadratic curve reaches half of its control point
  strip.moveTo(-w / 2, -h * 0.5); strip.quadraticCurveTo(0, -h * 0.5 + q, w / 2, -h * 0.5);
  strip.lineTo(w / 2, -h * 0.08); strip.quadraticCurveTo(0, -h * 0.08 + q, -w / 2, -h * 0.08); strip.closePath();
  sheet(g, strip, '#ff5d8f', 1.4, u, 0.6);
  g.save(); g.clip(strip); g.fillStyle = '#ffe14d';
  const step = h * 0.9;
  for (let x = -w / 2 + step * 0.4; x < w / 2; x += step) { g.beginPath(); g.moveTo(x, -h); g.lineTo(x + step * 0.45, -h); g.lineTo(x + step * 0.15, h); g.lineTo(x - step * 0.3, h); g.closePath(); g.fill(); }
  g.restore();
  for (const s of [-1, 1]) sheet(g, box(s * w / 2 - h * 0.2, -h * 0.62, h * 0.4, h * 1.12, h * 0.2), '#3f4a66', 1.4, u);
}

// a twisted cord from a to b
export function paintRope(g, ax, ay, bx, by, s, u) {
  const w = Math.max(3 * u, 0.1 * s);
  g.lineCap = 'round';
  const line = (col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); };
  line(`rgba(${SH},.25)`, w + 2 * u);
  line('#7a5132', w);
  g.setLineDash([w * 0.55, w * 1.1]); line('#d8ae74', w * 0.6); g.setLineDash([]);
}
// the hook a rope hangs from: a round wooden plate with a nail and a curled iron tongue; x, y — where the rope starts
export function paintHook(g, x, y, s, u) {
  const P = new Path2D(); P.arc(x, y - s * 0.24, s * 0.21, 0, TAU);
  sheet(g, P, '#a9754a', 2, u);
  g.lineCap = 'round';
  const hook = () => { g.beginPath(); g.moveTo(x, y - s * 0.24); g.lineTo(x, y - s * 0.02); g.arc(x - s * 0.08, y - s * 0.02, s * 0.08, 0, Math.PI * 0.95); g.stroke(); };
  g.strokeStyle = '#3f4652'; g.lineWidth = Math.max(2 * u, s * 0.085); hook();
  g.fillStyle = '#e8e4da'; g.beginPath(); g.arc(x, y - s * 0.26, s * 0.06, 0, TAU); g.fill();
}
// a knot where the cord is tied to what hangs
export function paintKnot(g, x, y, s) {
  g.fillStyle = '#5e3d26'; g.beginPath(); g.arc(x, y, s * 0.09, 0, TAU); g.fill();
}
