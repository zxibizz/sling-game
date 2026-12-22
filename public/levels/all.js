// All together: the levels of the last chapter, one comment above each — its idea.
import { box, ball, gem, rock, tnt, helmet, pad, hung, level, par, B, H, T, X, D } from './pieces.js';

export default [
  // Bomb on the roof: no need to get inside — a blast on the roof cuts both ropes through the rock and takes all four.
  par(1, level([X, B],
      rock(9.9, 0, 0.4, 3.4), rock(11.8, 3.4, 4.2, 0.4), hung(box("stone", 11.4, 1.9, 0.8, 0.6), [{ x: 11.4, y: 3.4, at: 0 }]), hung(box("stone", 12.7, 1.9, 0.8, 0.6), [{ x: 12.7, y: 3.4, at: 0 }]), helmet(11.4, 0), helmet(12.7, 0), helmet(10.7, 3.8), helmet(12.9, 3.8))),
  // TNT bridge: one bird cannot cut all three ropes and the bridge just hangs — split the triple one and it falls with the powder.
  par(1, level([T, B, B],
      hung(box("wood", 11.4, 3.45, 4.4, 0.25), [{ x: 9.5, y: 6.6, at: -1.9 }, { x: 11.4, y: 7.2, at: 0 }, { x: 13.3, y: 6.6, at: 1.9 }]), tnt(10.15, 3.7), tnt(12.65, 3.7), rock(11.4, 0, 0.4, 0.75), helmet(10.5, 0), helmet(12.3, 0), helmet(9.6, 0), helmet(13.2, 0))),
  // Dash through the window: thick shutters stop a plain bird; the dash goes through them and cuts both ropes inside.
  par(1, level([D, X],
      rock(10, 0, 1.4, 2.2), rock(11.9, 4.6, 5.2, 0.4), rock(14.3, 0, 0.4, 4.6), box("wood", 9.55, 2.2, 0.4, 2.3), box("wood", 10, 2.2, 0.4, 2.3), box("wood", 10.45, 2.2, 0.4, 2.3), hung(box("stone", 11.9, 2.2, 0.8, 0.8), [{ x: 11.9, y: 4.6, at: 0 }]), hung(box("stone", 13.2, 2.2, 0.8, 0.8), [{ x: 13.2, y: 4.6, at: 0 }]), helmet(11.9, 0), helmet(13.2, 0))),
  // Cannon: the ball off the pad knocks the piglets under the table, the same bird flies on to the hut on top.
  par(1, level([B, B],
      pad(8.3, 0.4864, 1.5, -0.7854), hung(ball("stone", 8.3, 3.9, 0.55), [{ x: 8.3, y: 7, at: 0 }]), box("stone", 10.4, 0, 0.3, 1.6), box("stone", 13.6, 0, 0.3, 1.6), box("stone", 12, 1.6, 3.5, 0.3), helmet(11.4, 0), helmet(12.4, 0), box("wood", 11.25, 1.9, 0.3, 1.2), box("wood", 12.75, 1.9, 0.3, 1.2), box("wood", 12, 3.1, 1.8, 0.3), gem(12, 1.9))),
  // Pinball: cut the rope — the ball jumps from pad to pad over the wall and takes the helmets.
  par(1, level([T, B],
      pad(7.8, 0.2201, 1.3, -0.3613), hung(ball("stone", 7.8, 4.65, 0.42), [{ x: 7.8, y: 7.3, at: 0 }]), rock(9.8, 0, 0.4, 2.05), pad(11.35, 0.2466, 1.4, -0.3761), rock(13.7, 0, 1.6, 1), helmet(13.3, 1), helmet(14.1, 1))),
  // Cellar behind doors: the bomb at the doors does not reach deep — the dash knocks them out and the bomb rolls in.
  par(2, level([D, X, B],
      rock(11.6, 1.7, 4.6, 0.5), rock(13.65, 0, 0.5, 1.7), box("wood", 9.65, 0, 0.3, 1.6), box("wood", 10.35, 0, 0.3, 1.6), helmet(11.85, 0), helmet(12.8, 0), box("glass", 11.35, 2.2, 0.3, 1.2), box("glass", 12.85, 2.2, 0.3, 1.2), box("wood", 12.1, 3.4, 1.8, 0.3), gem(12.1, 2.2))),
  // One heavy bird: it cuts the TNT rope and knocks the lid off the well, and the pad puts the powder inside.
  par(1, level([H, B],
      pad(7.65, 0.18, 1.3, -0.2906), hung(tnt(7.65, 3.9), [{ x: 7.65, y: 7.4, at: 0 }]), rock(11.6, 0, 0.4, 2.2), rock(13.9, 0, 0.4, 2.2), box("stone", 12.75, 2.2, 2.7, 0.3), helmet(12.3, 0), helmet(13.2, 0))),
  // Its own fuse: open the well with the heavy bird — the piglet drops onto the TNT and the blast takes the neighbours through the walls.
  par(2, level([H, B, B],
      rock(10.325, 0, 0.35, 1.55), rock(11.875, 0, 0.35, 1.55), tnt(11.1, 0), box("stone", 11.1, 1.55, 1.9, 0.3), hung(helmet(11.1, 3.3), [{ x: 11.1, y: 7, at: 0 }]), helmet(9.68, 0), helmet(12.52, 0))),
  // Not all at once: first send the pendulum to knock the lid off, only then drop the stone.
  par(2, level([B, B, T],
      hung(ball("stone", 7.8, 2.9813, 0.6), [{ x: 7.25, y: 5.6813, at: 0 }, { x: 10.8, y: 7.4, at: 0 }]), rock(11.175, 0, 0.35, 1.75), rock(12.525, 0, 0.35, 1.75), box("stone", 11.85, 1.75, 1.66, 0.4), helmet(11.85, 0), hung(box("stone", 11.85, 3.75, 0.8, 0.9), [{ x: 11.85, y: 6.6, at: 0 }]))),
  // TNT by post: cut the rope at once and it blows at the shutters; the dash opens the house and the pad posts the TNT under the roof.
  par(2, level([D, B, B],
      pad(8.15, 0.2867, 1.3, -0.4869), hung(tnt(8.15, 4.35), [{ x: 8.15, y: 7.2, at: 0 }]), rock(12.5, 0, 4, 0.35), rock(12.5, 2.75, 4, 0.4), rock(14.3, 0.35, 0.4, 2.4), box("wood", 10.7, 0.35, 0.3, 2.3), box("wood", 11.15, 0.35, 0.3, 2.3), box("wood", 11.6, 0.35, 0.3, 2.3), helmet(12.7, 0.35), helmet(13.6, 0.35))),
  // Hut on a pad: the light bird knocks the hut off, the triple one breaks the floor and cuts the rope — the ball jumps to the helmets.
  par(2, level([B, T, B],
      pad(8.5, 0.2378, 1.3, -0.3936), rock(7.5, 0, 0.4, 1.15), rock(9.5, 0, 0.4, 1.15), box("wood", 8.5, 1.15, 2.4, 0.35), box("wood", 7.825, 1.5, 0.25, 0.9), box("wood", 9.175, 1.5, 0.25, 0.9), box("wood", 8.5, 2.4, 1.6, 0.25), gem(8.5, 1.5), hung(ball("stone", 8.5, 4.4, 0.45), [{ x: 8.5, y: 7.3, at: 0 }]), rock(12.9, 0, 2.8, 1.45), helmet(12.3, 1.45), helmet(13.3, 1.45))),
  // Ball on a tray: dash the shutters open, then cut only the right rope — the ball rolls onto the pad and flies in at the window.
  par(2, level([D, B, B],
      hung(box("stone", 8.15, 4.75, 2.4, 0.25), [{ x: 7.15, y: 7.3, at: -1 }, { x: 9.15, y: 7.3, at: 1 }]), ball("stone", 8.45, 5, 0.5), pad(9.7, 0.2186, 1.5, -0.3054), rock(13, 0, 3.6, 1.2), rock(14.625, 1.2, 0.35, 1.8), box("wood", 11.46, 1.2, 0.42, 2), box("wood", 11.96, 1.2, 0.42, 2), box("wood", 12.46, 1.2, 0.42, 2), helmet(13.1, 1.2), helmet(14, 1.2))),
  // Gun in a cave: the dash cuts the rope inside, the ball hits the pad and the lower ones; keep the bomb for the roof.
  par(2, level([D, X, B],
      rock(9.7, 0, 1, 2.2), rock(11.9, 4.6, 5.4, 0.4), rock(14.4, 0, 0.4, 4.6), box("wood", 9.375, 2.2, 0.25, 2.3), box("wood", 9.705, 2.2, 0.25, 2.3), box("wood", 10.035, 2.2, 0.25, 2.3), pad(11.1, 0.3052, 1, -0.7679), hung(ball("stone", 11.1, 2.35, 0.42), [{ x: 11.1, y: 4.6, at: 0 }]), helmet(12.6, 0), helmet(13.5, 0), helmet(10.9, 5), helmet(13.1, 5))),
  // TNT on a pendulum: let go at once and it blows at the shutters; clear the ledge with the dash, then cut the short guy rope.
  par(2, level([D, B, B],
      hung(tnt(7.35, 5.7782), [{ x: 6.75, y: 7.45, at: 0 }, { x: 11.1, y: 7.45, at: 0 }]), rock(12.75, 2, 3.7, 0.4), rock(12.6, 0, 1.2, 2), rock(14.425, 2.4, 0.35, 1.5), box("wood", 11.11, 2.4, 0.32, 1.8), box("wood", 11.51, 2.4, 0.32, 1.8), box("wood", 11.91, 2.4, 0.32, 1.8), helmet(12.85, 2.4), helmet(13.75, 2.4))),
  // Stone floor: the dash drops both stones onto the slab; send the heavy bird into the same window to crack it.
  par(2, level([D, H, B],
      rock(9.925, 0, 1.65, 1.3), rock(11.9, 4.7, 5.6, 0.4), rock(14.5, 0, 0.4, 4.7), rock(12.5, 0, 0.3, 1.3), box("wood", 9.36, 1.3, 0.42, 3.3), box("wood", 9.84, 1.3, 0.42, 3.3), box("wood", 10.32, 1.3, 0.42, 3.3), box("stone", 12.5, 1.3, 3.5, 0.3), helmet(11.55, 0), helmet(13.45, 0), hung(box("stone", 11.55, 2.75, 0.65, 0.65), [{ x: 11.55, y: 4.7, at: 0 }]), hung(box("stone", 13.45, 2.75, 0.65, 0.65), [{ x: 13.45, y: 4.7, at: 0 }]))),
  // Pincers: the dash opens the doors on both sides, one arc cuts both ropes and the balls close in.
  par(2, level([D, B, D],
      pad(7.5, 0.3534, 1.2, -0.706), pad(14.5, 0.3177, 1.2, 0.6126), hung(ball("stone", 7.5, 3.8, 0.45), [{ x: 7.5, y: 6.25, at: 0 }]), hung(ball("stone", 14.5, 3.8, 0.45), [{ x: 14.5, y: 6.3, at: 0 }]), box("wood", 9.2, 0, 0.5, 2.2), box("wood", 12.7, 0, 0.5, 2.2), rock(10.95, 0, 0.3, 0.9), helmet(10.3, 0), helmet(11.6, 0))),
  // Two floors: the dash knocks the doors out, the bomb deep inside takes the lower pair — and its blast cuts the ropes above.
  par(2, level([D, X, B],
      rock(11.6, 1.7, 5.8, 0.4), rock(14.3, 0, 0.4, 1.7), rock(14.3, 2.1, 0.4, 2.9), rock(12.55, 5, 3.9, 0.35), box("wood", 8.95, 0, 0.3, 1.6), box("wood", 9.45, 0, 0.3, 1.6), box("wood", 9.95, 0, 0.3, 1.6), helmet(12.7, 0), helmet(13.6, 0), helmet(11.55, 2.1), helmet(12.95, 2.1), hung(box("stone", 11.55, 3.3, 0.6, 0.6), [{ x: 11.55, y: 5, at: 0 }]), hung(box("stone", 12.95, 3.3, 0.6, 0.6), [{ x: 12.95, y: 5, at: 0 }]))),
  // Two dashes: one into the window, one into the double deck over the pad, and only then cut the rope.
  par(3, level([D, D, B, B],
      pad(8.35, 0.203, 1.3, -0.3307), rock(7.375, 0, 0.35, 1.05), rock(9.325, 0, 0.35, 1.05), box("wood", 8.35, 1.05, 2.3, 0.28), box("wood", 8.35, 1.33, 2.3, 0.28), hung(ball("stone", 8.35, 4.3, 0.5), [{ x: 8.35, y: 7, at: 0 }]), rock(12.6, 0, 3.8, 1.55), rock(14.3, 1.55, 0.4, 1.6), box("wood", 10.885, 1.55, 0.27, 1.7), box("wood", 11.285, 1.55, 0.27, 1.7), box("wood", 11.685, 1.55, 0.27, 1.7), helmet(12.7, 1.55), helmet(13.6, 1.55))),
  // Cannon and safe: the dash clears the doors for the ball; only the heavy bird takes the helmet in the safe.
  par(3, level([D, B, H, B],
      pad(8.2, 0.3823, 1.2, -0.7915), hung(ball("stone", 8.2, 3.75, 0.55), [{ x: 8.2, y: 7, at: 0 }]), rock(11.2, 1.9, 3.4, 0.35), rock(13.9, 0, 2, 3.1), box("wood", 9.75, 0, 0.3, 1.8), box("wood", 10.25, 0, 0.3, 1.8), box("wood", 10.75, 0, 0.3, 1.8), helmet(12.1, 0), rock(13.025, 3.1, 0.25, 1), rock(14.775, 3.1, 0.25, 1), helmet(13.9, 3.1), box("stone", 13.9, 4.1, 2, 0.3), gem(13.9, 4.4))),
  // Post and cellar: the TNT off the pad takes the upper ones once the dash has opened the shutters; the bomb is needed below, not above.
  par(3, level([D, B, X, B],
      pad(7.9, 0.2034, 1.3, -0.3316), hung(tnt(7.9, 4.4), [{ x: 7.9, y: 7.3, at: 0 }]), rock(12.2, 1.45, 4.2, 0.35), rock(14.1, 0, 0.4, 1.45), rock(14.1, 1.8, 0.4, 1.3), box("wood", 10.29, 1.8, 0.28, 1.6), box("wood", 10.74, 1.8, 0.28, 1.6), box("wood", 11.19, 1.8, 0.28, 1.6), helmet(12.4, 1.8), helmet(13.4, 1.8), helmet(12.6, 0), helmet(13.45, 0))),
  // Three locks: the doors for the dash, the cellar for the bomb, the roof for the stone on the rope.
  par(3, level([D, X, B, B],
      rock(11.4, 1.8, 5.8, 0.4), rock(14.1, 0, 0.4, 1.8), box("wood", 8.75, 0, 0.3, 1.7), box("wood", 9.35, 0, 0.3, 1.7), box("wood", 9.95, 0, 0.3, 1.7), helmet(12.6, 0), helmet(13.45, 0), helmet(9.4, 2.2), helmet(10.4, 2.2), hung(box("stone", 9.9, 4.5, 2, 0.7), [{ x: 9.9, y: 7.4, at: 0 }]))),
  // The castle, finale: the dash knocks out the cellar doors, one arc cuts both ropes; save the heavy bird for the safe on the roof.
  par(3, level([D, B, H, B, T],
      pad(7.85, 0.3747, 1.2, -0.7679), hung(ball("stone", 7.85, 3.7, 0.55), [{ x: 7.85, y: 7, at: 0 }]), rock(12, 1.8, 4.6, 0.4), rock(14.1, 0, 0.4, 1.8), box("wood", 9.95, 0, 0.3, 1.7), box("wood", 10.55, 0, 0.3, 1.7), box("wood", 11.15, 0, 0.3, 1.7), helmet(12.1, 0), helmet(13.1, 0), helmet(10.3, 2.2), helmet(11.2, 2.2), hung(box("stone", 10.75, 3.7, 1.8, 0.7), [{ x: 10.75, y: 7.2, at: 0 }]), rock(12.3, 2.2, 0.24, 1), rock(14.18, 2.2, 0.24, 1), helmet(13.24, 2.2), box("stone", 13.24, 3.2, 2.12, 0.3))),
];
