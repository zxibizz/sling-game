// The levels, built by hand from a few pieces. Every piece is placed by the middle of its bottom edge (x, y), so a
// piece on top of another starts at the other's top; the ground is y = 0, the sling stands at x = 1.5 and the screen
// shows x from 0 to 12.4. shots: the queue, first to last; the stars are for shots left (2 or more — three stars).
// test/core.test.js checks that nothing falls by itself and that tools/solve.mjs's way through each still works.

const box = (mat, x, y, w, h) => ({ k: 'block', mat, x, y: y + h / 2, w, h });
const post = (mat, x, y, h = 1.6) => box(mat, x, y, 0.3, h);
const slab = (mat, x, y, w = 2.2) => box(mat, x, y, w, 0.3);
const crate = (mat, x, y, s = 0.8) => box(mat, x, y, s, s);
const ball = (mat, x, y, r = 0.38) => ({ k: 'ball', mat, x, y: y + r, r });
const gem = (x, y, r = 0.42) => ({ k: 'target', x, y: y + r * Math.sqrt(3) / 2, r });
const rock = (x, y, w, h) => ({ k: 'rock', mat: 'rock', x, y: y + h / 2, w, h });
const wedge = (mat, x, y, w, h, flip = false) => ({ k: 'tri', mat, x, y: y + h / 2, w, h, flip });
// two posts and a slab on them: its top is y + h + 0.3
const frame = (mat, x, y, w = 2.2, h = 1.6, top = mat) => [post(mat, x - w / 2 + 0.15, y, h), post(mat, x + w / 2 - 0.15, y, h), slab(top, x, y + h, w)];
const GEM = 0.42 * Math.sqrt(3);   // a gem's height
const F = 1.9;                     // a frame's height (posts 1.6 and the slab)

// TNT: a crate that goes off when it breaks; a target in a helmet; a pad that throws back what lands on it (tilted by
// a, radians; its middle is 0.15 above y)
const tnt = (x, y) => ({ k: 'tnt', x, y: y + 0.4, w: 0.8, h: 0.8 });
const helmet = (x, y, r = 0.42) => ({ ...gem(x, y, r), helmet: true });
const pad = (x, y, w = 1.6, a = 0) => ({ k: 'pad', x, y: y + 0.15, w, a });
// a piece on ropes, placed as ever; a number — one rope of that length straight up, or a list of the fixed points
// { x, y, at } the ropes go from (at — where on the piece's top, from its middle)
const hung = (item, rope) => {
  const top = item.y + (item.k === 'ball' ? item.r : item.k === 'target' ? item.r * Math.sqrt(3) / 2 : item.h / 2);
  return { ...item, hang: typeof rope === 'number' ? [{ x: item.x, y: top + rope, at: 0 }] : rope.map(({ x, y, at = 0 }) => ({ x, y, at })) };
};
// three stars for this many shots (without it: the queue less two)
const par = (n, lvl) => ({ ...lvl, par: n });

const B = 'ball', H = 'heavy', T = 'triple', X = 'bomb', D = 'dash';
// (the pieces were first placed for a sling at x = 2.2; DX moves them all nearer, so everything is bigger on a phone)
const DX = -2.7;
const moved = (p) => ({ ...p, x: Math.round((p.x + DX) * 1000) / 1000 });
const level = (shots, ...items) => ({ shots, items: items.flat(Infinity).map((it) => ({ ...moved(it), ...(it.hang && { hang: it.hang.map(moved) }) })) });

export const LEVELS = [
  // 1 — a glass tower of two floors
  level([B, B, B], frame('glass', 11, 0), gem(11, 0), frame('glass', 11, F), gem(11, 2 * F)),
  // 2 — crates and a glass frame
  level([B, B, B], crate('wood', 9, 0), crate('wood', 9, 0.8), gem(9, 1.6), frame('glass', 12, 0), gem(12, 0)),
  // 3 — a gem on a wooden frame
  level([B, B, B], frame('wood', 10.5, 0), gem(10.5, F)),
  // 4 — two wooden houses
  level([B, B, B, B], frame('wood', 9.5, 0), gem(9.5, 0), gem(9.5, F), frame('wood', 12.5, 0), gem(12.5, 0), crate('glass', 12.5, F), gem(12.5, F + 0.8)),
  // 5 — a pyramid of crates
  level([B, B, B],
    [0, 1, 2, 3].map((i) => crate('wood', 9.8 + i * 0.8, 0)), [0, 1, 2].map((i) => crate('wood', 10.2 + i * 0.8, 0.8)),
    [0, 1].map((i) => crate('glass', 10.6 + i * 0.8, 1.6)), crate('glass', 11, 2.4), gem(11, 3.2), gem(13.8, 0)),
  // 6 — a rock shelf
  level([B, B, B, B], rock(12, 0, 3.4, 2), frame('glass', 12, 2), gem(12, 2), post('wood', 9.6, 0, 2.4), gem(8.9, 0)),
  // 7 — stone: the heavy ball
  level([H, H, B], frame('stone', 11, 0), gem(11, 0), crate('wood', 11, F), gem(11, F + 0.8)),
  // 8 — a stone wall in front
  level([H, H, B, B], [0, 1, 2].map((i) => crate('stone', 9.5, i * 0.8)), frame('wood', 11.5, 0), gem(11.5, 0), gem(11.5, F)),
  // 9 — a tall tower
  level([B, H, B, B], frame('stone', 11, 0, 2.4), gem(11, 0), frame('wood', 11, F, 2.4), gem(11, F), frame('glass', 11, 2 * F, 1.6, 1.2), gem(11, 2 * F + 1.5)),
  // 10 — a bridge on two rocks, stones on it
  level([B, H, B, B], rock(9.5, 0, 1.2, 2.4), rock(13, 0, 1.2, 2.4), slab('wood', 11.25, 2.4, 4.6),
    ball('stone', 10.2, 2.7), gem(11.25, 2.7), ball('stone', 12.3, 2.7), gem(11.25, 0)),
  // 11 — three little glass towers: the triple
  level([T, T, B], frame('glass', 8.5, 0, 1.4, 1.2), gem(8.5, 1.5), frame('glass', 10.8, 0, 1.4, 2), gem(10.8, 2.3), frame('glass', 13.1, 0, 1.4, 1.2), gem(13.1, 1.5)),
  // 12 — glass rows on a plateau
  level([T, T, B, B], rock(11.5, 0, 5, 1.2),
    [9.6, 11.5, 13.4].map((x) => [frame('glass', x, 1.2, 1.5, 1.2), gem(x, 1.2)]), slab('glass', 11.5, 2.7, 5)),
  // 13 — round stones over a house
  level([B, B, H, B], frame('wood', 11, 0, 2.6, 1.6), gem(11, 0), slab('wood', 11, F, 3.2),
    ball('stone', 10.2, F + 0.3, 0.4), ball('stone', 11.8, F + 0.3, 0.4), gem(11, F + 0.3), gem(13.6, 0)),
  // 14 — a house with a pointed roof
  level([B, T, H, B], frame('wood', 11, 0, 2.6, 1.8), gem(11, 0), wedge('wood', 10.35, 2.1, 1.3, 1.1, true), wedge('wood', 11.65, 2.1, 1.3, 1.1),
    crate('glass', 8.8, 0), crate('glass', 8.8, 0.8), gem(8.8, 1.6)),
  // 15 — stone, wood and glass
  level([H, B, T, B], frame('stone', 11.2, 0, 3, 1.4), gem(10.6, 0), gem(11.8, 0), frame('wood', 11.2, 1.7, 2.4, 1.4), gem(11.2, 1.7), frame('glass', 11.2, 3.4, 1.6, 1.2), gem(11.2, 4.9)),
  // 16 — a stone hut: the bomb
  level([X, X, B, B], crate('stone', 10.1, 0), crate('stone', 10.1, 0.8), crate('stone', 11.9, 0), crate('stone', 11.9, 0.8), slab('stone', 11, 1.6, 2.6), gem(11, 0), gem(11, 1.9)),
  // 17 — two stone huts
  level([X, H, X, B], [9.3, 12.6].map((x) => [crate('stone', x - 0.8, 0), crate('stone', x + 0.8, 0), slab('stone', x, 0.8, 2.4), gem(x, 0), crate('wood', x, 1.1), gem(x, 1.9)])),
  // 18 — a stone tower
  level([X, H, T, B], frame('stone', 11, 0, 2, 1.6), gem(11, 0), frame('stone', 11, F, 2, 1.6), gem(11, F), frame('wood', 11, 2 * F, 2, 1.6), gem(11, 3 * F)),
  // 19 — behind a wall on a hill
  level([B, B, H, B], rock(12.3, 0, 4.4, 2.6), [0, 1, 2].map((i) => crate('wood', 10.6, 2.6 + i * 0.8)), gem(11.8, 2.6), gem(13.3, 2.6), crate('glass', 13.3, 2.6 + GEM)),
  // 20 — a castle: two towers and a wall
  level([H, B, X, T, B], frame('stone', 9.4, 0, 1.6, 2.2), gem(9.4, 0), crate('glass', 9.4, 2.5), gem(9.4, 3.3),
    box('wood', 11.2, 0, 1.6, 1.2), gem(11.2, 1.2),
    frame('stone', 13, 0, 1.6, 2.2), gem(13, 0), crate('glass', 13, 2.5), gem(13, 3.3)),
  // 21 — a glass town
  level([T, T, T, B], [8.4, 10, 11.6, 13.2].map((x, i) => [frame('glass', x, 0, 1.2, 0.9 + (i % 2) * 0.8), gem(x, 1.2 + (i % 2) * 0.8)])),
  // 22 — dominoes
  level([B, B, B], [8, 8.9, 9.8, 10.7, 11.6].map((x) => post('wood', x, 0, 2.4)), rock(13.2, 0, 2.2, 0.6), post('glass', 12.35, 0.6, 1.4), gem(12.95, 0.6), gem(13.85, 0.6)),
  // 23 — a tall rock with a glass case
  level([B, H, T, B], rock(11.5, 0, 1.6, 4), frame('glass', 11.5, 4, 1.6, 1.1), gem(11.5, 4), gem(11.5, 5.4), crate('wood', 9.4, 0), gem(9.4, 0.8)),
  // 24 — the big castle
  level([H, X, T, B, B],
    frame('stone', 9.4, 0, 1.8, 1.8), gem(9.4, 0), frame('wood', 9.4, 2.1, 1.8, 1.4), gem(9.4, 2.1),
    rock(11.8, 0, 2, 1), frame('glass', 11.8, 1, 1.8, 1.4), gem(11.8, 1), slab('wood', 11.8, 2.7, 2.6), gem(11.8, 3),
    frame('stone', 14, 0, 1.6, 2.4), gem(14, 0), wedge('stone', 13.6, 2.7, 0.8, 0.8, true), wedge('stone', 14.4, 2.7, 0.8, 0.8)),
];

// the chapters of the list: from — the first level (from 0), size — how many, need — stars in all to open it
export const CHAPTERS = [
  { id: 'valley', from: 0, size: 24, need: 0 },
];

// the pieces, for the tests
export { box, post, slab, crate, ball, gem, rock, wedge, frame, tnt, helmet, pad, hung, level, par };
