// Trampolines: the levels of the chapter, one comment above each — its idea.
import { box, gem, helmet, tnt, ball, pad, hung, level, par, B, H, T, X, D, DX } from './pieces.js';

// these were placed in the game's own coordinates: back() undoes the shift level() makes
const back = (it) => ({ ...it, x: it.x - DX, ...(it.hang && { hang: it.hang.map((h) => ({ ...h, x: h.x - DX })) }) });
const lv = (shots, ...items) => level(shots, ...items.flat(Infinity).map(back));
// a bar by its edges, x0 to x1 and y0 to y1: stone, wood, glass, rock
const by = (mat) => (x0, x1, y0, y1) => box(mat, (x0 + x1) / 2, y0, x1 - x0, y1 - y0);
const S = by('stone'), W = by('wood'), G = by('glass');
const R = (x0, x1, y0, y1) => ({ k: 'rock', mat: 'rock', x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 });
// a pad: its middle x, width, degrees (45 — faces up and left, -45 — up and right, 90 — left), height of the lower edge
const P = (x, w, deg, y0 = 0) => { const a = deg * Math.PI / 180; return pad(x, y0 + w / 2 * Math.abs(Math.sin(a)) + 0.15 * Math.abs(Math.cos(a)) - 0.15, w, Math.round(a * 1e4) / 1e4); };
// the same by the height of its middle
const PM = (x, w, deg, y) => ({ ...P(x, w, deg), y });
// a frame: posts pw wide and a slab th thick
const fr = (p, t, x, y, w, h, pw = 0.3, th = 0.3) => [box(p, x - w / 2 + pw / 2, y, pw, h), box(p, x + w / 2 - pw / 2, y, pw, h), box(t, x, y + h, w, th)];

export default [
  // A tower behind a wall: fly over, and the pad sends the bird back into the tower.
  par(1, lv([B, B, B],
      R(6, 6.7, 0, 4.6), fr('wood', 'wood', 9, 0, 2, 1.5), fr('wood', 'wood', 9, 1.8, 2, 1.5), fr('wood', 'stone', 9, 3.6, 2, 1.2, 0.3, 0.6), gem(9, 0), gem(9, 1.8), gem(9, 3.6), P(11.9, 4.6, 80))),
  // Delivery: cut the rope, the TNT drops on the pad and flies to the piglets by itself.
  par(1, lv([B, B],
      R(4.8, 5.6, 0, 2.6), hung(tnt(7, 3.4), 2.8), P(7.1, 2, -45), R(9.4, 11.3, 1.6, 2.1), R(11.3, 12.3, 0, 2.1), gem(10, 0), gem(10.85, 0), gem(11.7, 2.1))),
  // A fuse from the back: the pad throws the bird onto the TNT under the roof.
  par(1, lv([B, B, B],
      R(5.4, 10.2, 1.6, 2), R(5.4, 6, 0, 1.6), helmet(6.7, 0), tnt(7.9, 0), gem(7.9, 2), P(11.9, 3.2, 67))),
  // Underground: drop behind the wall, the pad sends the bird into the prop of the stone roof.
  par(1, lv([B, B, B],
      R(5.2, 5.8, 0, 2.4), W(8.7, 8.95, 0, 1.7), S(8.5, 12.3, 1.7, 2.5), R(11.7, 12.3, 0, 1.7), P(7.2, 2.4, -30), gem(9.6, 0), gem(10.45, 0), gem(11.25, 0))),
  // A springboard under the floor: low into the pad, then up through the glass.
  par(1, lv([B, B],
      R(10.4, 11, 0, 5.1), R(6.5, 10.4, 4.7, 5.1), R(6.5, 7, 2.4, 4.7), R(7, 7.3, 2.4, 2.8), R(10.1, 10.4, 0, 2.8), G(7.05, 10.35, 2.8, 3.05), gem(7.8, 3.05), gem(8.7, 3.05), gem(9.6, 3.05), P(8.6, 2.6, 37))),
  // A dive: the pad under the ceiling throws the bird down through the table. Meet the dash.
  par(1, lv([D, B, B],
      R(11.6, 12.2, 0, 6), PM(11, 2.2, 132, 4.9), R(8.8, 9.4, 0, 3.7), W(9.5, 11.5, 2.6, 2.9), W(9.5, 9.8, 0, 2.6), W(11.2, 11.5, 0, 2.6), gem(10.5, 0), gem(10.5, 2.9))),
  // Bouncing helmets: the pad saves them from a fall, then throws them both over the edge.
  par(1, lv([B, B],
      R(5.4, 9.4, 0, 2.8), P(7.3, 1.8, -35, 2.8), hung(helmet(7.2, 5), 1.7), hung(helmet(8.1, 5), 1.7))),
  // A ball in a shaft: cut the rope, the ball lands on the pad and rolls to the helmet.
  par(1, lv([B, B],
      R(5.4, 6, 0, 3.4), R(7.3, 11.1, 1.7, 3.4), R(11.1, 12.3, 0, 3.4), hung(ball('stone', 6.65, 3.2, 0.5), 2.6), P(6.75, 1.4, -38), helmet(8.7, 0), gem(11.5, 3.4))),
  // A slot: lob onto the pad, and only then tap, so that the dash goes in at the door.
  par(1, lv([D, B, D],
      R(5, 5.6, 0, 3.6), P(4.55, 3.3, 72), R(8, 12.2, 0, 2.4), W(8.1, 8.4, 2.4, 4), R(11.6, 12.2, 2.4, 4), S(7.9, 12.2, 4, 4.9), gem(9.1, 2.4), gem(10, 2.4), gem(10.9, 2.4))),
  // A ball over the wall: push it off, and the pad throws it across to the helmet.
  par(1, lv([B, B, B],
      R(5, 6.1, 0, 4.2), ball('stone', 5.7, 4.2, 0.45), P(7.4, 2.6, -20), R(9, 9.5, 0, 1.9), R(11.7, 12.4, 0, 3.4), helmet(10.6, 0))),
  // Knock it down backwards: fly over the column and the pad hits it from behind.
  par(1, lv([B, B],
      helmet(6.9, 0), helmet(8, 0), S(9.4, 9.9, 0, 3.8), P(11.9, 4.2, 76))),
  // Armour of pads: two of them are traps, the back one leads the bird under the roof.
  par(1, lv([B, B, T],
      R(6.9, 7.4, 0, 2.4), P(6.4, 2.5, 72), R(6.9, 9.6, 2.4, 2.8), P(8.2, 2.7, 0, 2.8), gem(7.9, 0), gem(8.8, 0), P(11.9, 3.6, 66))),
  // A shaft and a niche: the dash goes through the shaft, the pad leads into the niche.
  par(2, lv([D, B, B, D],
      R(6, 6.6, 0, 3.4), R(8.8, 9.4, 0, 3.4), R(9.4, 10.6, 1.7, 2.1), fr('wood', 'wood', 7.7, 0, 2, 1.3), fr('wood', 'wood', 7.7, 1.6, 2, 1.3), gem(7.7, 0), gem(7.7, 1.6), gem(9.95, 0), P(12, 3.4, 68))),
  // A lid on the shaft: only the heavy bird pushes it off and drops into the tunnel.
  par(1, lv([H, B, B],
      R(5.2, 5.9, 0, 2.4), R(8.6, 11.6, 1.7, 2.4), R(11.6, 12.3, 0, 2.4), S(5.3, 8.9, 2.4, 3.1), P(7.3, 2.5, -30), gem(9.4, 0), gem(10.25, 0), gem(11.1, 0))),
  // Shelves from the back: split the triple bird and the pad fans it out, one to a floor.
  par(1, lv([T, B, T],
      R(6.4, 7, 0, 4.4), R(7, 8.2, 1.9, 2.15), gem(7.6, 0, 0.5), gem(7.6, 2.15, 0.5), P(11.6, 4.8, 70))),
  // A lift for the bomb: the pad raises it right under the floor of the stone bag.
  par(2, lv([B, X, B, X],
      R(10.4, 11.3, 0, 5.6), R(7, 10.4, 5, 5.6), R(7, 7.4, 2.6, 5), R(7.4, 7.7, 2.6, 2.9), R(10.1, 10.4, 0, 2.9), S(7.45, 10.35, 2.9, 3.3), helmet(8.4, 3.3), helmet(9.4, 3.3), P(8.9, 2.6, 38), gem(10.85, 5.6))),
  // The heavy one goes underground: only off the pad does it break the helmets in the tunnel.
  par(2, lv([B, H, B, B],
      R(5.2, 5.8, 0, 2.4), R(8.6, 11.2, 1.7, 2.3), R(11.2, 12.3, 0, 2.3), P(7.2, 2.6, -30), helmet(9.4, 0), helmet(10.4, 0), S(9.9, 10.5, 2.3, 3.4), gem(11.6, 2.3))),
  // A rocket: keep the dash for the pad, it breaks both wooden floors from below.
  par(2, lv([D, B, B, D],
      R(10.4, 11.2, 0, 5.2), R(6.5, 10.4, 4.8, 5.2), R(6.5, 7, 2.2, 4.8), R(7, 7.3, 2.2, 2.55), R(10.1, 10.4, 0, 2.55), W(7.05, 10.35, 2.55, 2.85), gem(8.2, 2.85), gem(9.1, 2.85), W(7.05, 7.35, 2.85, 3.75), W(10.05, 10.35, 2.85, 3.75), W(7.05, 10.35, 3.75, 4), gem(8.2, 4), gem(9.1, 4), P(8.6, 2.5, 37), gem(10.8, 5.2))),
  // In from the back: over the roof, and the pad returns the bird to the planks at speed.
  par(1, lv([D, B, D],
      R(5.8, 6.4, 0, 2), R(5.8, 9.4, 2, 2.5), W(7.9, 8.15, 0, 1.9), W(9.1, 9.35, 0, 1.9), gem(7.2, 0, 0.5), gem(8.6, 0), P(11.7, 3.4, 65))),
  // Up and sideways: two pads, two different jumps.
  par(2, lv([B, B, B, T],
      R(8, 8.6, 0, 4.1), R(4.8, 9.8, 3.7, 4.1), R(4.8, 5.2, 2.3, 3.7), R(5.2, 5.5, 2.3, 2.6), R(7.7, 8, 0, 2.6), G(5.25, 7.95, 2.6, 2.8), gem(6.2, 2.8), gem(7.1, 2.8), P(6.8, 2.3, 38), P(12, 4, 72), gem(9.1, 0))),
  // A tower on the roof: drop one helmet with its table, reach the other two off the pad.
  par(2, lv([B, B, H, B],
      R(5.6, 6.2, 0, 1.9), R(5.6, 9.6, 1.9, 2.5), gem(8.2, 0), gem(7.2, 0), S(6.6, 7, 2.5, 3.9), S(8.2, 8.6, 2.5, 3.9), S(6.4, 8.8, 3.9, 4.4), helmet(7.6, 4.4), P(11.9, 3.4, 66))),
  // A castle: the dash knocks the door out, two pads lift the bird into the gallery.
  par(2, lv([D, H, B, D],
      W(6.2, 6.7, 0, 2.2), S(6.2, 6.7, 2.2, 4.45), R(6.2, 12.3, 4.5, 4.9), R(11.8, 12.3, 0, 4.5), R(9.2, 11.8, 2.5, 2.9), P(8, 2.4, 41), PM(7.75, 1.8, -135, 3.85), gem(9.7, 2.9), gem(10.55, 2.9), gem(11.35, 2.9), helmet(8.6, 4.9), helmet(9.7, 4.9))),
];
