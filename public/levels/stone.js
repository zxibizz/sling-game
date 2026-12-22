// Stone Hills: the levels of the chapter, one comment above each — its idea.
import { box, ball, gem, rock, tnt, helmet, level, par, B, H, T, X } from './pieces.js';

export default [
  // A glass and wood tower with helmets: the heavy bird goes right through.
  par(1, level([H, H, B],
      box('glass', 9.55, 0, 0.3, 1.5), box('glass', 11.65, 0, 0.3, 1.5), box('glass', 10.6, 1.5, 2.4, 0.3), helmet(10.6, 0), box('wood', 9.75, 1.8, 0.3, 1.2), box('wood', 11.45, 1.8, 0.3, 1.2), box('glass', 10.6, 3, 2, 0.3), helmet(10.6, 1.8), gem(10.6, 3.3))),
  // Three helmets on a bridge between towers: break the bridge.
  par(1, level([B, B, B],
      box('stone', 9, 0, 1.2, 3), box('stone', 13.8, 0, 1.2, 3), box('wood', 11.4, 3, 4.4, 0.3), helmet(10.4, 3.3), helmet(11.4, 3.3), helmet(12.4, 3.3))),
  // Piglets in a well under a shelf of balls: bring the shelf down.
  par(1, level([B, B, B],
      box('stone', 9.6, 0, 1.2, 2.7), box('stone', 13.2, 0, 1.2, 2.7), box('wood', 11.4, 2.7, 3.4, 0.3), box('stone', 10, 3, 0.4, 1), box('stone', 12.8, 3, 0.4, 1), ball('stone', 10.75, 3, 0.45), ball('stone', 11.75, 3, 0.45), helmet(10.9, 0), helmet(12, 0))),
  // Two bridges, one above the other: the upper load breaks through the lower and both helmets fall.
  par(1, level([B, B, B],
      rock(9.2, 0, 1, 4.1), rock(9.9, 0, 0.4, 2.4), rock(13.2, 0, 1, 4.1), rock(12.5, 0, 0.4, 2.4), box('wood', 11.2, 2.4, 2.8, 0.3), helmet(10.7, 2.7), helmet(11.7, 2.7), box('wood', 11.2, 4.1, 3.8, 0.3), box('stone', 10.7, 4.4, 0.9, 0.9), box('stone', 11.7, 4.4, 0.9, 0.9))),
  // A helmet in a stone yard: roll the ball off the beam onto it.
  par(1, level([B, B, B],
      box('stone', 9, 0, 1, 2.8), box('stone', 12, 0, 1, 2.8), box('wood', 10.5, 2.8, 4, 0.3), ball('stone', 9.2, 3.1, 0.5), helmet(13.3, 0), box('stone', 14.6, 0, 0.8, 3))),
  // A slab scale with two stones: knock one off and the other tips it all onto both helmets.
  par(1, level([B, B, B],
      rock(11.3, 0, 1, 2.5), box('stone', 11.3, 2.5, 5, 0.3), box('stone', 9.4, 2.8, 1, 1), box('stone', 13.2, 2.8, 1, 1), helmet(9.7, 0), helmet(13, 0))),
  // Two crypts with TNT on their roofs: the triple lights both at once.
  par(1, level([T, B, B],
      box('stone', 9.05, 0, 0.6, 1.15), box('stone', 10.75, 0, 0.6, 1.15), box('stone', 9.9, 1.15, 2.5, 0.3), tnt(9.9, 1.45), helmet(9.9, 0), box('stone', 12.15, 0, 0.6, 1.15), box('stone', 13.85, 0, 0.6, 1.15), box('stone', 13, 1.15, 2.5, 0.3), tnt(13, 1.45), helmet(13, 0))),
  // One bomb for two: only the gap between the crypts reaches both.
  par(1, level([X, B, B],
      box('stone', 10.53, 0, 0.4, 1.7), box('stone', 8.95, 0, 0.8, 1.7), box('stone', 9.6, 1.7, 2.1, 0.8), helmet(9.85, 0), box('stone', 12.07, 0, 0.4, 1.7), box('stone', 13.65, 0, 0.8, 1.7), box('stone', 13, 1.7, 2.1, 0.8), helmet(12.75, 0))),
  // Two helmets under stone, one heavy bird: the ball does one, the bird is needed on the right.
  par(2, level([B, H, B, B],
      box('stone', 8.4, 0, 1, 2.8), box('stone', 11.15, 0, 1, 2.8), box('wood', 9.7, 2.8, 3.6, 0.3), ball('stone', 8.4, 3.1, 0.5), helmet(9.7, 0), box('stone', 12.7, 0, 0.8, 2), box('stone', 13.6, 2, 2.6, 0.3), box('stone', 14.5, 0, 0.8, 2), helmet(13.6, 0))),
  // The light bird can drop the helmet off the mast; save the bomb for the stone crypt.
  par(2, level([B, X, B, B],
      box('stone', 8.8, 0, 1, 1.8), box('wood', 9.9, 0, 0.3, 2.6), box('wood', 9.9, 2.6, 1.2, 0.3), helmet(9.9, 2.9), box('stone', 12.4, 0, 0.8, 1.6), box('stone', 14.4, 0, 0.8, 1.6), box('stone', 13.4, 1.6, 3, 0.8), helmet(13.4, 0))),
  // Three on the steps take one triple; the heavy bird moves the well lid and drops in.
  par(2, level([T, H, B, B],
      box('stone', 8, 0, 0.9, 0.85), gem(8, 0.85), box('stone', 9.2, 0, 0.9, 1.75), gem(9.2, 1.75), box('stone', 10.4, 0, 0.9, 2.65), gem(10.4, 2.65), rock(12.1, 0, 0.6, 2.35), rock(14.3, 0, 0.6, 2.35), helmet(13.2, 0), box('stone', 13.2, 2.35, 2.6, 0.55))),
  // A slab held by a counterweight: knock it off; keep the heavy bird for the well behind.
  par(2, level([B, H, B, B],
      rock(9.2, 0, 1.2, 2.4), box('stone', 9.9, 2.4, 3.8, 0.3), box('stone', 8.5, 2.7, 1, 1), helmet(11.1, 0), rock(12.5, 0, 0.7, 1.9), rock(14.6, 0, 0.7, 2), helmet(13.55, 0))),
  // A well under a weighted lid: clear the weight first, then push the lid with the heavy bird.
  par(2, level([B, H, B, B],
      rock(10, 0, 0.8, 2), rock(12.4, 0, 0.8, 2), helmet(11.2, 0), box('stone', 11.2, 2, 2.6, 0.65), box('stone', 11.4, 2.65, 1, 1), gem(13.8, 0))),
  // A tunnel roof stops the lob: send the heavy bird along the ground.
  par(2, level([B, H, B, B],
      rock(10.7, 1.35, 4, 0.65), rock(13, 0, 0.6, 2), helmet(11.7, 0), box('stone', 9.4, 2, 1, 1.3), ball('stone', 9.4, 3.3, 0.5), helmet(14.2, 0))),
  // Two wells, two lids: the wooden one falls by itself, only the heavy bird moves the stone one.
  par(2, level([B, H, B, B],
      rock(8.7, 0, 0.8, 2.5), rock(11.1, 0, 0.8, 2.5), rock(13.7, 0, 0.8, 2.5), helmet(9.9, 0), helmet(12.4, 0), box('wood', 9.9, 2.5, 1.9, 0.3), box('stone', 9.9, 2.8, 1.1, 1.1), box('stone', 12.55, 2.5, 2.4, 0.8))),
  // The upper helmet tempts the heavy bird, but a light one will do: the heavy belongs in the tunnel.
  par(2, level([B, H, B, B],
      rock(12.3, 1.3, 3.8, 0.7), rock(14.5, 0, 0.6, 2.1), helmet(13, 0), box('stone', 12.3, 2.1, 1.2, 0.8999999999999999), box('wood', 12.3, 3, 1.8, 0.3), helmet(12.3, 3.3))),
  // A shelf of balls and a stone crypt: the order of birds decides where the bomb goes.
  par(3, level([B, X, B, B],
      box('stone', 8.2, 0, 1.1, 2.6), box('stone', 11.2, 0, 1.1, 2.6), box('wood', 9.7, 2.6, 3, 0.3), box('stone', 8.45, 2.9, 0.4, 1), box('stone', 10.95, 2.9, 0.4, 1), ball('stone', 9.2, 2.9, 0.43), ball('stone', 10.2, 2.9, 0.43), helmet(9.2, 0), helmet(10.2, 0), box('stone', 12.7, 0, 0.6, 1.7), box('stone', 14.6, 0, 0.6, 1.7), box('stone', 13.65, 1.7, 2.6, 0.8), helmet(13.65, 0))),
  // Nothing reaches the helmet under the rock, but the TNT beside it can be lit from below.
  par(2, level([B, B, B, B],
      rock(11.2, 1.4, 4.2, 0.6), tnt(11.6, 0), helmet(12.8, 0), rock(13.9, 0, 1.2, 2), box('stone', 10.7, 2, 1, 1.4), box('stone', 13.8, 2, 1, 1.4), helmet(12.2, 2), box('wood', 12.25, 3.4, 3.4, 0.3), box('stone', 12.2, 3.7, 1, 1))),
  // Counterweight and crypt: the light bird drops the slab, the bomb opens the crypt.
  par(3, level([B, X, B, B],
      rock(9.4, 0, 1.2, 2.4), box('stone', 10.1, 2.4, 3.8, 0.3), box('stone', 8.7, 2.7, 1, 1), helmet(11.3, 0), box('stone', 12.6, 0, 0.7, 2), box('stone', 14.6, 0, 0.7, 2), box('stone', 13.6, 2, 2.8, 0.7), helmet(13.6, 0))),
  // Three castles, three keys: light bird for the TNT, bomb for the crypt, heavy lob for the well.
  par(3, level([B, X, H, B],
      box('stone', 7.95, 0, 0.5, 1.1), box('stone', 9.45, 0, 0.5, 1.1), box('stone', 8.7, 1.1, 2, 0.3), tnt(8.7, 1.4), helmet(8.7, 0), box('stone', 10.6, 0, 0.5, 1.6), box('stone', 12.2, 0, 0.5, 1.6), box('stone', 11.4, 1.6, 2.1, 1), helmet(11.4, 0), rock(13.1, 0, 0.5, 2.3), rock(14.8, 0, 0.5, 2.4), helmet(13.95, 0))),
  // Stone fortress: the only heavy bird has to go low, into the tunnel.
  par(3, level([B, B, H, B],
      rock(11.5, 1.35, 5.6, 0.7), rock(14.6, 0, 0.6, 2.05), helmet(12.5, 0), box('stone', 9.6, 2.05, 0.9, 1.8), box('stone', 12.2, 2.05, 0.9, 1.8), box('wood', 10.9, 3.85, 2.6, 0.3), box('stone', 10.9, 4.15, 1, 1), helmet(10.9, 2.05), box('stone', 13.6, 2.05, 0.9, 2.5), helmet(13.6, 4.55))),
];
