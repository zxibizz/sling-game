// Ropes: the levels of the chapter, one comment above each — its idea.
import { box, ball, gem, rock, tnt, helmet, hung, level, par, B, H, T, X } from './pieces.js';

export default [
  // A chandelier: cut the rope and the stone block brings the whole tower down.
  par(1, level([B, B],
      box('wood', 11.05, 0, 0.3, 1.2), box('wood', 12.75, 0, 0.3, 1.2), box('wood', 11.9, 1.2, 2, 0.3), gem(11.9, 0), box('wood', 11.05, 1.5, 0.3, 1.2), box('wood', 12.75, 1.5, 0.3, 1.2), box('wood', 11.9, 2.7, 2, 0.3), gem(11.9, 1.5), box('wood', 11.05, 3, 0.3, 1.2), box('wood', 12.75, 3, 0.3, 1.2), box('wood', 11.9, 4.2, 2, 0.3), gem(11.9, 3), hung(box('stone', 11.9, 5.1, 2, 1.05), [{ x: 11.9, y: 7.4, at: 0 }]))),
  // A garland: a stone hangs over every helmet; one flat shot cuts all four ropes.
  par(1, level([B, B],
      helmet(8.95, 0), hung(box('stone', 8.95, 2.55, 0.8, 0.8), [{ x: 8.95, y: 6.25, at: 0 }]), helmet(10.7, 0), hung(box('stone', 10.7, 2.55, 0.8, 0.8), [{ x: 10.7, y: 6.25, at: 0 }]), helmet(12.45, 0), hung(box('stone', 12.45, 2.55, 0.8, 0.8), [{ x: 12.45, y: 6.25, at: 0 }]), helmet(14.2, 0), hung(box('stone', 14.2, 2.55, 0.8, 0.8), [{ x: 14.2, y: 6.25, at: 0 }]))),
  // A ram: cut the short guy rope and the ball swings into the glass house.
  par(1, level([B, B],
      rock(12.5, 0, 3.2, 1.2), box('glass', 11, 1.2, 0.3, 1.2), box('glass', 12.3, 1.2, 0.3, 1.2), box('glass', 11.65, 2.4, 1.6, 0.3), box('glass', 12.75, 1.2, 0.3, 1.2), box('glass', 14.05, 1.2, 0.3, 1.2), box('glass', 13.4, 2.4, 1.6, 0.3), gem(11.65, 1.2), gem(13.4, 1.2), gem(11.65, 2.7), gem(13.4, 2.7), hung(ball('stone', 7.55, 3.85, 0.75), [{ x: 10.05, y: 5.75, at: 0 }, { x: 7.05, y: 7.4, at: 0 }]))),
  // A lift: helmets ride a slab above other piglets; cut both ropes at once.
  par(1, level([T, B],
      helmet(10.9, 0), helmet(12.3, 0), hung(box('stone', 11.6, 3.5, 3.2, 0.35), [{ x: 10.25, y: 7.2, at: -1.35 }, { x: 12.95, y: 7.2, at: 1.35 }]), helmet(11, 3.85), helmet(12.2, 3.85))),
  // Pincers: one high shot cuts both guy ropes and the two balls meet on the piglets.
  par(1, level([B, B],
      rock(11.4, 0, 2.2, 2), rock(11.4, 2, 0.35, 1), helmet(10.75, 2), hung(ball('stone', 8.65, 4.6, 0.55), [{ x: 10.9, y: 5.9, at: 0 }, { x: 8.05, y: 7.3, at: 0 }]), helmet(12.05, 2), hung(ball('stone', 14.15, 4.6, 0.55), [{ x: 11.9, y: 5.9, at: 0 }, { x: 14.75, y: 7.3, at: 0 }]))),
  // A catapult: drop the weight on the far end of the plank and the helmet flies.
  par(1, level([B, T],
      rock(11.55, 0, 0.4, 1), rock(9.85, 0, 0.6, 1), box('stone', 11.45, 1, 4.2, 0.3), helmet(9.95, 1.3), hung(box('stone', 13.05, 3.4, 1.2, 1), [{ x: 13.05, y: 7.2, at: 0 }]))),
  // TNT over a well: do not hit it, cut its rope so that it goes off at the bottom.
  par(1, level([B, B, B],
      rock(10.2, 0, 0.6, 3), rock(13.2, 0, 0.6, 3), helmet(11.1, 0), helmet(12.3, 0), hung(tnt(11.7, 4), [{ x: 11.7, y: 7.3, at: 0 }]))),
  // A tray of balls: cut the far rope, not the near one, and they pour onto the piglets.
  par(1, level([B, B],
      hung(box('stone', 10.4, 3.3, 3, 0.3), [{ x: 9, y: 7, at: -1.4 }, { x: 11.8, y: 7, at: 1.4 }]), ball('stone', 9.95, 3.6, 0.4), ball('stone', 10.85, 3.6, 0.4), helmet(11.65, 0), helmet(12.8, 0))),
  // A stair of ropes behind a rock: one lob coming down cuts all three.
  par(1, level([B, B, B],
      rock(9.3, 0, 0.6, 3), helmet(11, 0), hung(box('stone', 11, 4.5, 0.8, 0.8), [{ x: 11, y: 6.5, at: 0 }]), helmet(12.5, 0), hung(box('stone', 12.5, 3.5, 0.8, 0.8), [{ x: 12.5, y: 5.5, at: 0 }]), helmet(14, 0), hung(box('stone', 14, 2.5, 0.8, 0.8), [{ x: 14, y: 4.5, at: 0 }]))),
  // A hammer: the TNT in the pipe is out of reach, drop the stone onto it.
  par(1, level([B, B, B],
      rock(10.98, 0, 0.4, 2.5), rock(12.42, 0, 0.4, 2.5), tnt(11.7, 0), helmet(10.34, 0), helmet(13.06, 0), hung(box('stone', 11.7, 2.1, 0.85, 1.1), [{ x: 11.7, y: 6, at: 0 }]))),
  // A drawbridge: cut the far end and the slab with its stones comes down as a ramp.
  par(1, level([B, T, B],
      rock(8.5, 0, 1.2, 4), hung(box('stone', 10.6, 4, 3.8, 0.3), [{ x: 12.25, y: 7.2, at: 1.65 }]), box('stone', 9.7, 4.3, 0.8, 0.8), box('stone', 10.9, 4.3, 0.8, 0.8), helmet(11.65, 0), helmet(13.45, 0))),
  // Behind the wall: the weight and its rope can only be reached by a lob.
  par(1, level([B, T, B],
      rock(9.6, 0, 0.8, 4.1), helmet(11.35, 0), helmet(12.45, 0), hung(box('stone', 11.9, 2.65, 2, 0.7), [{ x: 11.9, y: 5.3, at: 0 }]))),
  // A decoy: the hanging ball hits nothing; pass under it and knock out the stone prop.
  par(1, level([B, B],
      hung(ball('stone', 10, 2.6, 0.7), [{ x: 10, y: 7, at: 0 }]), box('stone', 11.575, 0, 0.45, 1.3), box('stone', 13.025, 0, 0.45, 1.3), box('stone', 12.3, 1.3, 1.9, 0.3), helmet(12.3, 0), box('stone', 11.575, 1.6, 0.45, 1.3), box('stone', 13.025, 1.6, 0.45, 1.3), box('stone', 12.3, 2.9, 1.9, 0.3), helmet(12.3, 1.6), box('stone', 12.3, 3.2, 1.2, 0.7))),
  // A swinging beam: cut one of the two ropes and the beam sweeps the piglets off the cliff.
  par(1, level([B, T, B],
      rock(12.05, 0, 1.9, 1.45), helmet(11.6, 1.45), helmet(12.5, 1.45), hung(box('stone', 9.65, 3.7, 2.75, 0.5), [{ x: 8.4, y: 7.2, at: -1.25 }, { x: 10.9, y: 7.2, at: 1.25 }]))),
  // The far rope: the near one is the pendulum's pivot, cut the far one.
  par(1, level([B, B, B],
      rock(8.3, 0, 0.6, 3.7), rock(10.1, 0, 2, 1.8), helmet(9.65, 1.8), helmet(10.6, 1.8), hung(ball('stone', 13.6, 4.2, 0.7), [{ x: 11, y: 5.8, at: 0 }, { x: 14.35, y: 7.3, at: 0 }]))),
  // A fan: three ropes at three heights; split the triple bird, one rope each.
  par(1, level([T, B, B],
      helmet(9.15, 0), hung(ball('stone', 9.15, 2.55, 0.4), [{ x: 9.15, y: 4.75, at: 0 }]), helmet(11, 0), hung(ball('stone', 11, 4.5, 0.4), [{ x: 11, y: 6.75, at: 0 }]), helmet(12.85, 0), hung(ball('stone', 12.85, 2, 0.4), [{ x: 12.85, y: 4.05, at: 0 }]))),
  // Stone first, then TNT: cut both ropes together so that the stone opens the lid.
  par(1, level([T, B, B],
      rock(10.45, 0, 0.5, 2.9), rock(13.65, 0, 0.5, 2.9), helmet(11.25, 0), helmet(12.85, 0), box('wood', 12.05, 2.9, 3.4, 0.3), hung(box('stone', 11.45, 4.6, 0.8, 0.9), [{ x: 11.45, y: 7.4, at: 0 }]), hung(tnt(12.65, 4.1), [{ x: 12.65, y: 6.3, at: 0 }]))),
  // A low cradle: cutting its ropes is no use, reach the piglets with the ram.
  par(1, level([B, T, B],
      hung(ball('stone', 7.25, 4.5, 0.65), [{ x: 10.7, y: 5.05, at: 0 }, { x: 6.85, y: 7.2, at: 0 }]), hung(box('wood', 13.65, 1.5, 2.6, 0.3), [{ x: 12.5, y: 7, at: -1.15 }, { x: 14.8, y: 7, at: 1.15 }]), helmet(13.05, 1.8), helmet(14.05, 1.8))),
  // An umbrella: take the hanging plank away by its right rope so the stone can fall.
  par(1, level([B, B, T],
      helmet(12, 0), hung(box('wood', 11.375, 2.9, 2.75, 0.35), [{ x: 10.15, y: 4.35, at: -1.225 }, { x: 12.6, y: 4.35, at: 1.225 }]), hung(box('stone', 12.25, 5.2, 1.2, 0.75), [{ x: 12.25, y: 7.5, at: 0 }]))),
  // Through the wall: drop the weight with a light bird, keep the bomb for the hidden rope.
  par(2, level([B, X, B],
      helmet(8.35, 0), hung(box('stone', 8.35, 2.35, 1, 0.8), [{ x: 8.35, y: 5.1, at: 0 }]), rock(12, 0, 2.1, 1.65), rock(12.85, 1.65, 0.4, 4.25), rock(14.35, 0, 0.4, 5.9), helmet(13.6, 0), hung(box('stone', 13.6, 2.55, 0.9, 0.9), [{ x: 13.6, y: 4.5, at: 0 }]))),
  // A bridge for the ball: first set the slab free of its ropes, then roll the ball along.
  par(2, level([B, B, B],
      rock(7.9, 0, 1.6, 2), rock(8.95, 0, 0.5, 1.7), rock(12.5, 0, 0.5, 1.7), rock(13.75, 0, 2, 1.9), ball('stone', 8, 2, 0.55), hung(box('stone', 10.725, 2.85, 3.95, 0.3), [{ x: 9.2, y: 6.8, at: -1.525 }, { x: 12.25, y: 6.8, at: 1.525 }]), helmet(13.4, 1.9), helmet(14.25, 1.9))),
  // A hanging shield: clear the block with the first bird, send the heavy one into the cave.
  par(2, level([B, H, B],
      rock(12.7, 0, 4, 1.7), rock(12.7, 3.1, 4, 0.5), helmet(12.1, 1.7), helmet(13.3, 1.7), hung(box('stone', 9.95, 1.35, 1.2, 2.15), [{ x: 9.95, y: 6.6, at: 0 }]))),
  // A job for each bird: the light one cuts behind the rock, the heavy one swings the block.
  par(2, level([B, H, B],
      rock(11, 0, 2, 1.7), helmet(10.55, 1.7), helmet(11.45, 1.7), hung(box('stone', 8.9, 1.4, 1.3, 1.4), [{ x: 8.9, y: 7, at: 0 }]), rock(12.5, 0, 0.5, 3.7), helmet(13.6, 0), hung(box('stone', 13.6, 2.5, 1.1, 0.8), [{ x: 13.6, y: 5.5, at: 0 }]))),
  // Pears and a ram: drop the hanging piglets, reach the ones on the cliff with the ram.
  par(2, level([B, T, B],
      rock(11.35, 0, 2, 1.55), helmet(10.9, 1.55), helmet(11.8, 1.55), hung(ball('stone', 7.55, 4.15, 0.65), [{ x: 9.85, y: 5.15, at: 0 }, { x: 7.1, y: 7.2, at: 0 }]), hung(helmet(13, 3.5), [{ x: 13, y: 7.2, at: 0 }]), hung(helmet(14.35, 3), [{ x: 14.35, y: 7.2, at: 0 }]))),
  // A castle on chains: drop the lift, then send the hammer down the pipe onto the TNT.
  par(2, level([B, T, B, B],
      rock(8.43, 0, 0.4, 2.2), rock(9.87, 0, 0.4, 2.2), tnt(9.15, 0), helmet(7.79, 0), helmet(10.51, 0), hung(box('stone', 9.15, 1.8, 0.85, 1.1), [{ x: 9.15, y: 4.6, at: 0 }]), helmet(13.1, 0), hung(box('stone', 13.1, 4.9, 3, 0.35), [{ x: 11.8, y: 7.5, at: -1.3 }, { x: 14.4, y: 7.5, at: 1.3 }]), helmet(12.5, 5.25), helmet(13.7, 5.25))),
];
