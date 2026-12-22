// Green Valley: the levels of the chapter, one comment above each — its idea.
import { box, ball, gem, rock, tnt, level, par, B, H, T } from './pieces.js';

export default [
  // A safe on a leg: the stone box holds, the thin leg under it does not.
  par(1, level([B, B, B],
      box('wood', 11.5, 0, 0.5, 2.8), box('stone', 11.5, 2.8, 2.4, 0.3), box('stone', 10.6, 3.1, 0.5, 1), box('stone', 12.4, 3.1, 0.5, 1), box('stone', 11.5, 4.1, 2.4, 0.3), gem(11.5, 3.1))),
  // A stone column: push the giant over and it flattens the roof of the little house.
  par(1, level([B, B],
      box('stone', 8.8, 0, 0.6, 4.6), box('stone', 11.3, 0, 0.8, 0.8), box('stone', 13.1, 0, 0.8, 0.8), box('wood', 12.2, 0.8, 2.6, 0.5), gem(12.2, 0))),
  // Piglets between dominoes: tip the first plank and the rest follow.
  par(1, level([B, B],
      box('wood', 8.6, 0, 0.35, 2.2), box('wood', 10, 0, 0.35, 2.7), box('wood', 11.4, 0, 0.35, 3.2), box('wood', 12.8, 0, 0.35, 3.7), gem(9.3, 0), gem(10.7, 0), gem(12.1, 0), gem(13.9, 0))),
  // Bowling alley: roll the stone ball into the row; the plank at the end keeps them in.
  par(1, level([B, T],
      rock(11.2, 0, 6.4, 1.2), ball('stone', 8.6, 1.2, 0.45), gem(9.9, 1.2), gem(11, 1.2), gem(12.1, 1.2), box('wood', 13.2, 1.2, 0.4, 2.6))),
  // A tower behind a rock: hit its top and the whole tower comes down.
  par(1, level([B, B],
      rock(9.6, 0, 0.8, 2.6), box('wood', 11.15, 0, 0.3, 1.6), box('wood', 12.85, 0, 0.3, 1.6), box('wood', 12, 1.6, 2, 0.3), gem(12, 0), box('wood', 11.15, 1.9, 0.3, 1.6), box('wood', 12.85, 1.9, 0.3, 1.6), box('wood', 12, 3.5, 2, 0.3), gem(12, 1.9), box('stone', 11.15, 3.8, 0.3, 1.2), box('stone', 12.85, 3.8, 0.3, 1.2), box('stone', 12, 5, 2, 0.3), gem(12, 3.8))),
  // Stairs behind a rock: knock the balls loose and they roll down over everybody.
  par(1, level([B, B, B],
      rock(9, 0, 1.8, 3.2), rock(10.8, 0, 1.8, 2.1), rock(12.6, 0, 1.8, 1), ball('stone', 8.7, 3.2, 0.38), ball('stone', 9.5, 3.2, 0.38), gem(10.9, 2.1), gem(12.7, 1), gem(14.3, 0))),
  // Stone press: take out the support and the heavy roof drops on the piglets behind the rock.
  par(1, level([B, B],
      rock(9.2, 0, 0.8, 1.7), box('wood', 10.2, 0, 0.3, 2.4), box('wood', 13, 0, 0.3, 2.4), box('stone', 11.6, 2.4, 3.3, 0.8), gem(11, 0), gem(12.2, 0), gem(11.6, 3.2))),
  // Trapdoor: break the lid and the TNT inside gets both piglets.
  par(1, level([B, T],
      rock(8.8, 0, 0.5, 1.3), rock(9.45, 1.3, 1.8, 0.5), gem(9.6, 0), tnt(11.2, 0), box('wood', 11.2, 1.8, 2.1, 0.3), box('stone', 11.2, 2.1, 0.7, 0.7), rock(12.95, 1.3, 1.8, 0.5), gem(12.8, 0))),
  // Planks on a cliff: push the end one and the row pours down into the pit.
  par(1, level([B, B],
      rock(9.8, 0, 3.6, 2.2), box('wood', 8.6, 2.2, 0.3, 1.5), box('wood', 9.5, 2.2, 0.3, 1.5), box('wood', 10.4, 2.2, 0.3, 1.5), box('wood', 11.3, 2.2, 0.3, 1.5), gem(12.3, 0), rock(13.6, 0, 1.4, 3))),
  // Ricochet: hit the tall rock behind and the bird drops onto the piglet in the pit.
  par(1, level([B, B],
      rock(10.4, 0, 1.2, 3), rock(13.2, 0, 1.2, 5), gem(11.8, 0))),
  // Fuse: drop a plank onto the first TNT, which lights the second.
  par(1, level([B, B, B],
      rock(8.6, 0, 0.8, 2.2), box('wood', 8.6, 2.2, 0.4, 1.2), tnt(9.6, 0), tnt(11.5, 0), gem(13.1, 0), rock(12.2, 1.2, 3.7, 0.5), gem(12.2, 1.7))),
  // Press and nest: clear the rock for the far support, bounce into the nest off its own high wall.
  par(2, level([B, B, T],
      rock(8.6, 0, 0.8, 3), box('wood', 9.7, 0, 0.3, 2), box('wood', 12.1, 0, 0.3, 2), box('stone', 10.9, 2, 2.9, 0.8), gem(10.4, 0), gem(11.4, 0), rock(13.7, 0, 1.8, 2.4), rock(12.95, 2.4, 0.3, 1.9), gem(13.7, 2.4), rock(14.45, 2.4, 0.3, 3))),
  // Round the corner: a ricochet off the far rock rolls the bird in under the awning.
  par(1, level([B, B, B],
      rock(9.4, 0, 0.6, 2.4), rock(10.6, 2.4, 3, 0.5), gem(10.2, 0), rock(14.2, 0, 0.8, 5))),
  // Gazebo on a slab: spend the light bird on the gazebo, keep the heavy one to drop the slab.
  par(2, level([B, H, B],
      rock(10.04, 0, 1, 2.6), rock(12.84, 0, 1, 2.6), box('stone', 11.44, 2.6, 2.7, 0.9), gem(11.44, 3.5), box('wood', 10.44, 3.5, 0.3, 1.6), box('wood', 12.44, 3.5, 0.3, 1.6), box('wood', 11.44, 5.1, 2.6, 0.3), gem(11.44, 0))),
  // Piston and pit: the crate shoves one piglet, a ricochet off the back rock reaches the other.
  par(2, level([B, T, B],
      rock(9.8, 0, 4, 2.2), rock(10.42, 3.2, 3.2, 0.5), box('wood', 8.4, 2.2, 0.8, 0.8), gem(9.7, 2.2), box('stone', 10.55, 2.2, 0.8, 0.8), gem(12.3, 0), rock(13.35, 0, 1.2, 4.49))),
  // Fuse and corner: the blast reaches one piglet through the rock, only a ricochet reaches the other.
  par(2, level([B, T, B],
      rock(7.9, 0, 0.6, 1.8), box('wood', 7.9, 1.8, 0.4, 1.2), tnt(8.75, 0), rock(9.5, 0, 0.5, 2.2), gem(10.25, 0), rock(11.2, 2.2, 3.9, 0.6), rock(11, 0, 0.6, 2.2), gem(11.8, 0), rock(14.7, 0, 0.6, 5))),
  // Planks and slab: the light bird breaks into the first pit, only the heavy one moves the second lid.
  par(2, level([B, H, B],
      rock(9, 0, 3, 2), box('wood', 8, 2, 0.3, 1.4), box('wood', 8.9, 2, 0.3, 1.7), box('wood', 9.8, 2, 0.3, 2), gem(11.1, 0), rock(12.1, 0, 0.8, 3.2), box('stone', 13.1, 3.2, 2.7, 0.6), gem(13.1, 0), rock(14.2, 0, 0.8, 3.2))),
  // House on an awning: crush the upper piglet with its own house, bounce in to the lower one.
  par(2, level([B, B, B],
      rock(8.5, 0, 0.6, 2.2), rock(10, 2.2, 3.6, 0.5), gem(9.3, 0), box('stone', 9.1, 2.7, 0.5, 1.4), box('stone', 11.1, 2.7, 0.5, 1.4), box('stone', 10.1, 4.1, 2.8, 0.3), gem(10.1, 2.7), rock(14.29, 0, 0.8, 5.53))),
  // Cliff tower and stone hut: a collapse buries one piglet, only the lobbed triple gets into the hut.
  par(2, level([B, T, B],
      rock(8.8, 0, 2, 1.8), box('wood', 8.05, 1.8, 0.3, 1.4), box('wood', 9.55, 1.8, 0.3, 1.4), box('wood', 8.8, 3.2, 1.8, 0.3), gem(8.8, 1.8), box('wood', 8.15, 3.5, 0.3, 1.2), box('wood', 9.45, 3.5, 0.3, 1.2), box('wood', 8.8, 4.7, 1.6, 0.3), box('stone', 8.8, 5, 0.8, 0.8), rock(10.6, 0, 0.6, 2.4), box('stone', 11.5, 0, 0.8, 0.8), box('stone', 13.5, 0, 0.8, 0.8), box('stone', 12.5, 0.8, 3, 0.3), gem(12.5, 0), gem(12.5, 1.1))),
  // Two-storey bowling: one bird and one ball for each floor.
  par(2, level([B, B, B],
      rock(11.59, 0, 5.4, 0.8), ball('stone', 9.17, 0.8, 0.42), gem(11.09, 0.8), gem(12.09, 0.8), gem(13.09, 0.8), rock(12.29, 2, 4, 0.5), ball('stone', 10.79, 2.5, 0.42), gem(12.19, 2.5), gem(13.19, 2.5), rock(12.89, 3.6, 2.8, 0.5))),
  // Castle: open the trapdoor for the TNT, then take both upper towers with one shot.
  par(2, level([B, B, B],
      rock(8.4, 0, 0.5, 1.3), rock(9.3, 1.3, 2.3, 0.4), gem(9.3, 0), box('wood', 9, 1.7, 0.4, 1.4), box('stone', 9, 3.1, 2, 0.3), box('stone', 8.25, 3.4, 0.45, 1), box('stone', 9.75, 3.4, 0.45, 1), box('stone', 9, 4.4, 2, 0.3), gem(9, 3.4), tnt(10.95, 0), box('wood', 10.95, 1.7, 1.5, 0.3), rock(11.55, 0, 0.3, 1.7), rock(12.05, 0, 0.7, 3.4), rock(13.2, 3, 1.8, 0.4), box('stone', 12.5, 3.4, 0.3, 1.2), box('stone', 13.9, 3.4, 0.3, 1.2), box('stone', 13.2, 4.6, 1.7, 0.3), gem(13.2, 3.4), gem(13, 0))),
];
