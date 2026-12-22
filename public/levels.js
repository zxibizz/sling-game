// The levels: one file per chapter in levels/ (built by hand from the pieces of levels/pieces.js), here the chapters and
// the flat list the game plays by number. shots: the queue, first to last; par: shots for three stars.
// test/levels-*.test.js check that nothing falls by itself and that the way through each (test/solutions.json) works.
import valley from './levels/valley.js';
import powder from './levels/powder.js';
import stone from './levels/stone.js';
import ropes from './levels/ropes.js';
import pads from './levels/pads.js';
import all from './levels/all.js';

// id, its levels, the stars in all that open it
const LIST = [
  ['valley', valley, 0],
  ['powder', powder, 15],
  ['stone', stone, 30],
  ['ropes', ropes, 45],
  ['pads', pads, 60],
  ['all', all, 75],
];

export const LEVELS = LIST.flatMap(([, levels]) => levels);
// the chapters of the list: from — the first level (from 0), size — how many, need — stars in all to open it
export const CHAPTERS = LIST.map(([id, levels, need], i) => ({ id, from: LIST.slice(0, i).reduce((n, c) => n + c[1].length, 0), size: levels.length, need }));

// the pieces, for the tests
export { box, post, slab, crate, ball, gem, rock, wedge, frame, tnt, helmet, pad, hung, level, par } from './levels/pieces.js';
