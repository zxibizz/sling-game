// The birds in the sling and the piglets they fly at, cut from paper: real birds and pink farm piglets of our own.
// ball — a robin, heavy — an owl, triple — a canary, bomb — a puffin, dash — an oriole, sharp all over. Every bird looks right, its body is the circle of
// the physics; the beak, the tail and the crest stick out (up to 1.6 r).
import { grain, SH } from './paper.js';
import { paintHelmet } from './things.js';

const C = {
  eye: '#2b2a33', beak: '#f0a63a', belly: '#fff6e6', robin: '#9c7458', robinWing: '#7d5a44', breast: '#e8693f',
  owl: '#8586ab', owlWing: '#66678f', canary: '#f5c945', canaryWing: '#dda32c', puffin: '#3b4252', puffinWing: '#566075',
  oriole: '#ffd21f', orioleWing: '#33303d', orioleBeak: '#e8532f',
  pig: '#f39ab0', pigDark: '#dd7791', snout: '#fbc3cf', nostril: '#b9506b',
};
// lays a piece of paper given in radii: a shadow z deep (canvas shadows ignore the scale, so it is in pixels), the
// colour, the grain, the lit edge
const piece = (g, r, u) => (p, col, z) => {
  const q = (r / 24) * z;
  g.save(); g.shadowColor = `rgba(${SH},.38)`; g.shadowBlur = 3 * q; g.shadowOffsetY = 1.3 * q; g.fillStyle = col; g.fill(p); g.restore();
  g.save(); g.clip(p); g.scale(1 / r, 1 / r); g.fillStyle = grain(g, u); g.fillRect(-2 * r, -2 * r, 4 * r, 4 * r); g.restore();
  g.save(); g.clip(p); g.lineWidth = 0.1; g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke(p); g.restore();
};

const TAU = Math.PI * 2;
const E = (x, y, a, b = a, t = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, t, 0, TAU); return p; };
const poly = (...a) => { const p = new Path2D(); a.forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); return p; };
const wing = (x, y, s) => { const p = new Path2D(); p.moveTo(x + 0.3 * s, y - 0.3 * s); p.bezierCurveTo(x + 0.45 * s, y + 0.35 * s, x - 0.2 * s, y + 0.5 * s, x - 0.75 * s, y + 0.2 * s); p.bezierCurveTo(x - 0.5 * s, y - 0.1 * s, x - 0.2 * s, y - 0.5 * s, x + 0.3 * s, y - 0.3 * s); return p; };
// r — the body's radius, u — the pixels of the canvas in one CSS px
export function paintBird(g, kind, r, u) {
  const put = piece(g, r, u);
  g.save(); g.scale(r, r); g.lineJoin = 'round';
  const eye = (x, y, s = 0.15) => { g.fillStyle = C.eye; g.fill(E(x, y, s)); g.fillStyle = '#fff'; g.fill(E(x + s * 0.32, y - s * 0.36, s * 0.34)); };
  const inBody = (f) => { g.save(); g.clip(E(0, 0, 1)); f(); g.restore(); };
  const flat = (p, c) => { g.fillStyle = c; g.fill(p); };
  if (kind === 'ball') {
    put(poly([-0.7, -0.1], [-1.55, -0.42], [-1.42, 0.02], [-0.75, 0.4]), C.robinWing, 1);
    put(poly([0.8, -0.38], [1.36, -0.14], [0.8, 0.08]), C.beak, 1);
    put(E(0, 0, 1), C.robin, 2); inBody(() => { flat(E(0.62, 0.12, 0.74, 0.78), C.breast); flat(E(0.1, 0.98, 0.72, 0.42), C.belly); });
    put(wing(-0.28, 0.12, 0.85), C.robinWing, 1); eye(0.42, -0.3, 0.17);
  } else if (kind === 'heavy') {
    put(poly([-0.86, -0.4], [-0.82, -1.22], [-0.1, -0.8]), C.owlWing, 1); put(poly([0.86, -0.4], [0.82, -1.22], [0.1, -0.8]), C.owlWing, 1);
    put(E(0, 0, 1), C.owl, 2); inBody(() => { flat(E(0, 0.78, 0.6, 0.62), C.belly); flat(E(-1.02, 0.35, 0.34, 0.62, 0.2), C.owlWing); flat(E(1.02, 0.35, 0.34, 0.62, -0.2), C.owlWing); });
    put(E(-0.36, -0.2, 0.39), C.belly, 0.6); put(E(0.36, -0.2, 0.39), C.belly, 0.6); eye(-0.31, -0.18, 0.2); eye(0.31, -0.18, 0.2);
    put(poly([-0.15, 0.02], [0.15, 0.02], [0, 0.36]), C.beak, 0.6);
  } else if (kind === 'triple') {
    put(poly([-0.7, 0], [-1.6, -0.2], [-1.6, 0.22], [-0.8, 0.45]), C.canaryWing, 1);
    for (const [x, y, t] of [[-0.3, -1.08, -0.5], [0.02, -1.2, 0], [0.32, -1.08, 0.5]]) put(E(x, y, 0.13, 0.34, t), C.canaryWing, 0.6);
    put(poly([0.84, -0.3], [1.36, -0.06], [0.84, 0.16]), C.beak, 1);
    put(E(0, 0, 1), C.canary, 2); inBody(() => flat(E(0.3, 0.86, 0.75, 0.5), C.belly));
    put(wing(-0.28, 0.16, 0.85), C.canaryWing, 1); eye(0.44, -0.26, 0.18);
  } else if (kind === 'dash') {
    // a swept-back crest, a forked dark tail, a long beak and a black mask: an arrow among the round birds
    put(poly([-0.6, -0.2], [-1.62, -0.5], [-1.15, 0.02], [-1.6, 0.46], [-0.6, 0.38]), C.orioleWing, 1);
    put(poly([0.1, -0.88], [-1.25, -1.2], [-0.55, -0.55]), C.oriole, 1);
    put(poly([0.78, -0.34], [1.6, -0.02], [0.8, 0.22]), C.orioleBeak, 1);
    put(E(0, 0, 1), C.oriole, 2); inBody(() => { flat(E(0.2, 0.9, 0.75, 0.45), C.belly); flat(poly([1.1, -0.42], [-0.35, -0.55], [0.2, -0.08], [1.1, -0.04]), C.orioleWing); });
    put(poly([0.2, 0.02], [-1.3, 0.26], [-0.2, 0.62]), C.orioleWing, 1); eye(0.48, -0.28, 0.17);
    g.strokeStyle = C.orioleWing; g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.22, -0.62); g.lineTo(0.78, -0.44); g.stroke();
  } else {
    put(poly([-0.7, 0.1], [-1.4, 0.1], [-1.3, 0.5], [-0.6, 0.62]), C.puffin, 1);
    { const p = new Path2D(); p.moveTo(0.72, -0.62); p.quadraticCurveTo(1.5, -0.62, 1.56, 0.08); p.quadraticCurveTo(1.1, 0.12, 0.74, 0.14); p.closePath(); put(p, C.breast, 1); flat(poly([0.98, -0.6], [1.12, -0.57], [1.12, 0.11], [0.98, 0.12]), C.canary); }
    put(E(0, 0, 1), C.puffin, 2); inBody(() => { flat(E(0.5, 0.82, 0.8, 0.72), C.belly); flat(E(0.52, -0.22, 0.46, 0.44), C.belly); });
    put(wing(-0.32, 0.2, 0.8), C.puffinWing, 1); eye(0.5, -0.26, 0.17);
  }
  g.restore();
}
// the target: a pink piglet, ears, snout, two eyes; bottom at 0.866 like the hexagon of the physics
export function paintPig(g, r, u, blink = false, helmet = false) {
  const put = piece(g, r, u);
  g.save(); g.scale(r, r); g.lineJoin = 'round';
  put(poly([-0.8, -0.3], [-0.92, -1.06], [-0.2, -0.76]), C.pigDark, 1); put(poly([0.8, -0.3], [0.92, -1.06], [0.2, -0.76]), C.pigDark, 1);
  put(E(0, 0, 1, 0.87), C.pig, 2);
  put(E(0, 0.2, 0.44, 0.31), C.snout, 0.8);
  g.fillStyle = C.nostril; g.fill(E(-0.16, 0.2, 0.075, 0.12)); g.fill(E(0.16, 0.2, 0.075, 0.12));
  if (blink) {
    g.strokeStyle = C.eye; g.lineWidth = 0.08; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.5 - 0.13, -0.18); g.quadraticCurveTo(s * 0.5, -0.11, s * 0.5 + 0.13, -0.18); g.stroke(); }
  } else for (const s of [-1, 1]) { g.fillStyle = C.eye; g.fill(E(s * 0.5, -0.2, 0.135)); g.fillStyle = '#fff'; g.fill(E(s * 0.5 + 0.045, -0.25, 0.046)); }
  g.restore();
  if (helmet) paintHelmet(g, r, u);
}
