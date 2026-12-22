// Powder Town: the levels of the chapter, one comment above each — its idea.
import { box, ball, gem, rock, tnt, level, par, B, H, T, X } from './pieces.js';

export default [
  // TNT in the heart of a tower: hit almost anywhere and it all goes up.
  par(1, level([B,B,B],
      box('wood', 10.75, 0, 0.3, 1.5), box('wood', 12.65, 0, 0.3, 1.5), box('wood', 11.7, 1.5, 2.2, 0.3), tnt(11.7, 0), gem(11.7, 1.8), gem(10, 0), gem(13.4, 0), box('glass', 11.05, 1.8, 0.3, 1.1), box('glass', 12.35, 1.8, 0.3, 1.1), box('glass', 11.7, 2.9, 1.6, 0.3), gem(11.7, 3.2))),
  // First bomb: a blast near the powder cellar brings three floors down.
  par(1, level([X,B,B],
      box('stone', 10.3, 0, 0.8, 1.6), box('stone', 13.5, 0, 0.8, 1.6), tnt(11.9, 0), box('wood', 11.9, 1.6, 4, 0.3), box('wood', 10.4, 1.9, 0.3, 1.35), box('wood', 11.9, 1.9, 0.3, 1.35), box('wood', 13.4, 1.9, 0.3, 1.35), gem(11.15, 1.9), gem(12.65, 1.9), box('wood', 11.9, 3.25, 3.4, 0.3), box('glass', 11.1, 3.55, 0.3, 1.1), box('glass', 12.7, 3.55, 0.3, 1.1), box('glass', 11.9, 4.65, 1.9, 0.3), gem(11.9, 3.55))),
  // The front wall holds; the powder lies behind, so lob over the roof.
  par(1, level([B,B],
      box('stone', 9.3, 0, 0.9, 2.55), box('stone', 11.1, 1.1, 2.6, 0.4), box('stone', 10.05, 0, 0.4, 1.1), box('stone', 12.15, 0, 0.4, 1.1), gem(11.1, 0), tnt(12.8, 0), box('stone', 14.2, 0, 0.8, 2.05), box('wood', 10.25, 1.5, 0.3, 1.2), box('wood', 11.95, 1.5, 0.3, 1.2), box('wood', 11.1, 2.7, 2, 0.3), gem(11.1, 1.5), gem(11.1, 3))),
  // TNT high on glass legs: the triple cuts both legs at once.
  par(1, level([T,B],
      box('stone', 9.5, 0.95, 2.4, 0.5), rock(8.55, 0, 0.5, 0.95), box('stone', 10.45, 0, 0.5, 0.95), gem(9.5, 0), box('glass', 9.5, 1.45, 0.4, 1.9), box('wood', 9.5, 3.35, 1.5, 0.3), tnt(9.5, 3.65), box('stone', 13.35, 0.95, 2.4, 0.5), rock(12.4, 0, 0.5, 0.95), box('stone', 14.3, 0, 0.5, 0.95), gem(13.35, 0), box('glass', 13.35, 1.45, 0.4, 2.5), box('wood', 13.35, 3.95, 1.5, 0.3), tnt(13.35, 4.25))),
  // A far town, two shots: TNT on the hill throws stone balls into the glass.
  par(1, level([B,B],
      rock(9, 0, 3.4, 2.45), rock(7.6, 2.45, 0.6, 1.5), tnt(8.3, 2.45), ball('stone', 9.1, 2.45, 0.38), ball('stone', 9.86, 2.45, 0.38), box('stone', 8.3, 3.25, 0.8, 0.5), box('glass', 13.15, 1.2, 3, 0.3), box('stone', 11.85, 0, 0.4, 1.2), box('stone', 14.45, 0, 0.4, 1.2), gem(12.65, 0), gem(13.65, 0), gem(12.45, 1.5), gem(13.85, 1.5))),
  // Both piglets deep under rock: one TNT in the middle fires two balls, one each way.
  par(1, level([B,B],
      tnt(11.6, 0), ball('stone', 10.78, 0, 0.38), ball('stone', 12.42, 0, 0.38), rock(9.45, 1, 2.7, 0.65), rock(13.75, 1, 2.7, 0.5), box('stone', 8.2, 0, 0.6, 0.97), box('stone', 15, 0, 0.6, 0.97), gem(9, 0), gem(14.2, 0))),
  // The wall knocks the bird down: break the plank hatch and fall onto the powder.
  par(1, level([B,B,B],
      rock(8.8, 0, 1.4, 2), box('stone', 11.25, 0, 1.1, 3.5), box('wood', 9.85, 2, 1.7, 0.4), tnt(10.1, 0), box('stone', 12.15, 0, 0.3, 1), box('stone', 13.45, 0, 0.3, 1), gem(12.8, 0), box('stone', 12.8, 1, 1.8, 0.4), box('glass', 12.15, 1.4, 0.3, 1.1), box('glass', 13.45, 1.4, 0.3, 1.1), box('glass', 12.8, 2.5, 1.6, 0.3), gem(12.8, 1.4), gem(12.8, 2.8))),
  // One bomb, two cellars: burst it between them, after the triple clears the posts.
  par(2, level([T,X,B],
      rock(11.75, 1, 5.4, 0.5), box('stone', 11.75, 0, 1.2, 0.97), rock(9.3, 0, 0.5, 1), box('stone', 14.2, 0, 0.5, 0.97), gem(10.15, 0), gem(13.35, 0), box('glass', 10.2, 1.5, 0.5, 1.4), gem(10.2, 2.9), box('glass', 11.75, 1.5, 0.5, 1.1), gem(11.75, 2.6), box('glass', 13.3, 1.5, 0.5, 0.8), gem(13.3, 2.3))),
  // Break the glass table so the TNT drops and opens the pit, then finish the bottom.
  par(2, level([B,B,B],
      rock(9.85, 0, 1.2, 1.6), rock(13.65, 0, 1.2, 1.6), box('stone', 11.75, 1.6, 3.6, 0.4), gem(11.25, 0), gem(12.25, 0), box('glass', 11, 2, 0.3, 1.85), box('glass', 12.5, 2, 0.3, 1.85), box('wood', 11.75, 3.85, 2.1, 0.3), tnt(11.75, 4.15), gem(11.75, 2))),
  // Triple: one bird takes the posts, another cuts the legs of the TNT table.
  par(1, level([T,B,B],
      box('stone', 13.25, 0.95, 3, 0.5), rock(12, 0, 0.5, 0.95), box('stone', 14.5, 0, 0.5, 0.95), gem(12.8, 0), gem(13.7, 0), box('wood', 12.55, 1.45, 0.3, 2.3), box('wood', 13.95, 1.45, 0.3, 2.3), box('wood', 13.25, 3.75, 2, 0.3), tnt(13.25, 4.05), box('stone', 13.25, 4.85, 1.2, 0.4), box('stone', 8.6, 0, 0.5, 0.8), gem(8.6, 0.8), box('stone', 9.65, 0, 0.5, 1.6), gem(9.65, 1.6), box('stone', 10.7, 0, 0.5, 2.4), gem(10.7, 2.4))),
  // Cannon: bounce into the barrel to light the powder and send the ball down it.
  par(2, level([B,B,B],
      rock(8.45, 0, 0.5, 1.9), tnt(9.17, 0), ball('stone', 9.99, 0, 0.38), rock(12.1, 1, 3.8, 0.5), rock(10.45, 1.5, 0.5, 1.8), box('stone', 14.1, 0, 0.6, 0.97), gem(13.2, 0), box('wood', 11.75, 1.5, 0.3, 1.2), box('wood', 13.45, 1.5, 0.3, 1.2), box('wood', 12.6, 2.7, 2, 0.3), gem(12.6, 1.5))),
  // Drop the TNT onto the awning and save the bomb for the stone cellar.
  par(2, level([B,X,B],
      rock(8.3, 0, 0.6, 2.05), rock(10.05, 0.95, 2.9, 0.5), gem(9.8, 0), box('glass', 9.5, 1.45, 0.3, 2.05), box('glass', 10.7, 1.45, 0.3, 2.05), box('wood', 10.1, 3.5, 1.9, 0.3), tnt(10.1, 3.8), box('stone', 13.05, 0, 0.5, 1.5), box('stone', 14.65, 0, 0.5, 1.5), box('stone', 13.85, 1.5, 2.3, 1.1), gem(13.85, 0))),
  // Two tiers behind a rock: bounce off the far wall into the slot onto the powder.
  par(2, level([B,B,B],
      rock(9.25, 0, 0.5, 2.9), box('stone', 10.95, 0, 0.4, 1.2), box('stone', 9.7, 0, 0.4, 1.2), box('stone', 10.33, 1.2, 1.64, 0.3), box('stone', 10.95, 1.5, 0.4, 1.1), box('stone', 9.7, 1.5, 0.4, 1.1), box('stone', 10.33, 2.6, 1.64, 0.4), gem(10.33, 0), gem(10.33, 1.5), box('stone', 11.825, 0, 1.25, 0.8), tnt(11.825, 0.8), rock(12.8, 0, 0.6, 4.2), box('wood', 13.35, 0, 0.3, 1.3), box('wood', 14.65, 0, 0.3, 1.3), box('wood', 14, 1.3, 1.6, 0.3), gem(14, 1.6))),
  // A weight on glass over powder: break the glass and the stone falls on the TNT.
  par(2, level([B,B,B],
      rock(9.25, 0, 0.9, 2.8), box('stone', 11, 0, 0.5, 2.8), box('glass', 10.05, 2.8, 2.4, 0.3), box('stone', 10.2, 3.1, 0.9, 0.8), tnt(10.2, 0), rock(12.17, 1.1, 1.8, 0.5), gem(11.75, 0), box('stone', 13.4, 0, 0.6, 1.6), box('stone', 11.75, 1.6, 0.5, 1.25), box('glass', 12.3, 1.6, 0.3, 1.1), box('glass', 13.5, 1.6, 0.3, 1.1), box('glass', 12.9, 2.7, 1.5, 0.3), gem(12.9, 1.6))),
  // A lid covers the well: knock it off, then send the bomb to the bottom.
  par(2, level([B,X,B],
      rock(9.55, 1.1, 2.2, 1.7), rock(13.45, 1.1, 2.2, 1.7), box('stone', 8.65, 0, 0.4, 1.07), gem(9.75, 0), gem(13.25, 0), box('wood', 11.5, 2.8, 2.9, 0.35), box('stone', 10.9, 3.15, 0.3, 1.1), box('stone', 12.1, 3.15, 0.3, 1.1), box('stone', 11.5, 4.25, 1.8, 0.3), gem(11.5, 3.15))),
  // A stone ball plugs the chimney: drop it on the glass house, then shoot into the open pipe.
  par(2, level([B,B,B],
      rock(9.25, 0, 1.2, 1.85), rock(11.25, 0, 0.9, 1.85), tnt(10.325, 0), ball('stone', 10.325, 1.644, 0.65), rock(12.55, 1.1, 1.7, 0.5), gem(12.15, 0), box('stone', 13.7, 0, 0.6, 1.6), box('glass', 12.45, 1.6, 0.3, 1), box('glass', 13.75, 1.6, 0.3, 1), box('glass', 13.1, 2.6, 1.6, 0.3), gem(13.1, 1.6), gem(13.1, 2.9))),
  // Two towers: tip the TNT into the well on the left, open the hatch on the right.
  par(2, level([B,B,B],
      rock(8, 0, 0.9, 3.3), box('stone', 10.65, 0, 0.9, 3.3), box('glass', 9.1, 3.3, 3, 0.3), tnt(9.1, 3.6), gem(9.3, 0), box('stone', 10.85, 3.3, 0.5, 1.55), box('stone', 11.7, 0, 0.5, 1.7), box('stone', 12.5, 0, 1, 0.6), tnt(12.5, 0.6), box('stone', 13.35, 0, 0.6, 1.7), box('wood', 12.35, 1.7, 1.65, 0.5), box('stone', 14.85, 0, 0.4, 1.7), box('stone', 14.2, 1.7, 1.7, 0.3), box('stone', 13.55, 2, 0.4, 1.2), box('stone', 14.85, 2, 0.4, 1.2), box('stone', 14.2, 3.2, 1.7, 0.3), box('stone', 13.6, 3.5, 0.5, 1.4), gem(14.15, 0), gem(14.2, 2))),
  // TNT on glass over a well: hit the glass, not the TNT; the bomb goes through the cellar roof.
  par(2, level([B,X,B],
      rock(8.7, 0, 1.2, 3), box('stone', 11.3, 0, 1.2, 3), box('glass', 9.7, 3, 3, 0.3), tnt(10, 3.3), gem(10, 0), box('stone', 11.6, 3, 0.5, 1.05), box('stone', 12.65, 0, 0.5, 1.5), box('stone', 14.15, 0, 0.5, 1.5), box('stone', 13.4, 1.5, 2.1, 0.95), gem(13.4, 0))),
  // Three birds, three jobs in order: post, stone tower, then the bomb between the cellars.
  par(3, level([B,H,X,B],
      rock(11.5, 1, 5.4, 0.5), box('stone', 11.5, 0, 1.2, 0.97), rock(9.05, 0, 0.5, 1), gem(10, 0), gem(13, 0), box('stone', 11.5, 1.5, 1.2, 1.1), box('stone', 11.5, 2.6, 1, 1), box('stone', 13.4, 1.5, 0.5, 1.6), gem(13.4, 3.1), box('glass', 9.6, 1.5, 0.5, 1.2), gem(9.6, 2.7))),
  // Great chain: bird into the pipe, TNT, ball down the barrel, TNT, and the castle flies.
  par(2, level([B,B,B],
      rock(7.9, 0, 0.5, 1.9), tnt(8.62, 0), ball('stone', 9.44, 0, 0.38), rock(12.2, 1, 4.8, 0.4), rock(10.1, 1.4, 0.6, 1.55), tnt(12.05, 0), box('stone', 14.3, 0, 0.5, 0.97), gem(13.5, 0), box('stone', 11.75, 1.4, 0.3, 1.25), box('stone', 13.65, 1.4, 0.3, 1.25), box('stone', 12.7, 2.65, 2.2, 0.3), gem(12.7, 1.4), box('wood', 11.95, 2.95, 0.3, 1.1), box('wood', 13.45, 2.95, 0.3, 1.1), box('wood', 12.7, 4.05, 1.8, 0.3), gem(12.7, 2.95), gem(12.7, 4.35))),
];
