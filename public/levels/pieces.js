// The pieces levels are built from (public/levels/<chapter>.js). Every piece is placed by the middle of its bottom edge
// (x, y), so a piece on top of another starts at the other's top; the ground is y = 0, the sling stands at x = 1.5 and
// the screen shows x from 0 to 12.4.

export const box = (mat, x, y, w, h) => ({ k: 'block', mat, x, y: y + h / 2, w, h });
export const post = (mat, x, y, h = 1.6) => box(mat, x, y, 0.3, h);
export const slab = (mat, x, y, w = 2.2) => box(mat, x, y, w, 0.3);
export const crate = (mat, x, y, s = 0.8) => box(mat, x, y, s, s);
export const ball = (mat, x, y, r = 0.38) => ({ k: 'ball', mat, x, y: y + r, r });
export const gem = (x, y, r = 0.42) => ({ k: 'target', x, y: y + r * Math.sqrt(3) / 2, r });
export const rock = (x, y, w, h) => ({ k: 'rock', mat: 'rock', x, y: y + h / 2, w, h });
export const wedge = (mat, x, y, w, h, flip = false) => ({ k: 'tri', mat, x, y: y + h / 2, w, h, flip });
// two posts and a slab on them: its top is y + h + 0.3
export const frame = (mat, x, y, w = 2.2, h = 1.6, top = mat) => [post(mat, x - w / 2 + 0.15, y, h), post(mat, x + w / 2 - 0.15, y, h), slab(top, x, y + h, w)];
export const GEM = 0.42 * Math.sqrt(3);   // a gem's height
export const F = 1.9;                     // a frame's height (posts 1.6 and the slab)

// TNT: a crate that goes off when it breaks; a target in a helmet; a pad that throws back what lands on it (tilted by
// a, radians; its middle is 0.15 above y)
export const tnt = (x, y) => ({ k: 'tnt', x, y: y + 0.4, w: 0.8, h: 0.8 });
export const helmet = (x, y, r = 0.42) => ({ ...gem(x, y, r), helmet: true });
export const pad = (x, y, w = 1.6, a = 0) => ({ k: 'pad', x, y: y + 0.15, w, a });
// a piece on ropes, placed as ever; a number — one rope of that length straight up, or a list of the fixed points
// { x, y, at } the ropes go from (at — where on the piece's top, from its middle)
export const hung = (item, rope) => {
  const top = item.y + (item.k === 'ball' ? item.r : item.k === 'target' ? item.r * Math.sqrt(3) / 2 : item.h / 2);
  return { ...item, hang: typeof rope === 'number' ? [{ x: item.x, y: top + rope, at: 0 }] : rope.map(({ x, y, at = 0 }) => ({ x, y, at })) };
};
// three stars for this many shots (without it: the queue less two)
export const par = (n, lvl) => ({ ...lvl, par: n });

export const B = 'ball', H = 'heavy', T = 'triple', X = 'bomb', D = 'dash';
// (the pieces were first placed for a sling at x = 2.2; DX moves them all nearer, so everything is bigger on a phone)
export const DX = -2.7;
export const moved = (p) => ({ ...p, x: Math.round((p.x + DX) * 1000) / 1000 });
export const level = (shots, ...items) => ({ shots, items: items.flat(Infinity).map((it) => ({ ...moved(it), ...(it.hang && { hang: it.hang.map(moved) }) })) });
