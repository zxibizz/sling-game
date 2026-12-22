// Which levels may be played and where "next" leads. No page here: test/progress.test.js runs it in node.
// chapters: [{ id, from, size, need }] (levels.js); stars: the best of every level by its number (0 — not passed).
export const AHEAD = 3;   // in an open chapter: every passed level and the first three not passed

export const starsOf = (stars, i) => stars[i] || 0;
export const totalStars = (stars) => stars.reduce((a, b) => a + (b || 0), 0);
export const chapterOf = (chapters, i) => Math.max(0, chapters.findIndex((c) => i >= c.from && i < c.from + c.size));
export const chapterOpen = (chapters, stars, c) => totalStars(stars) >= (chapters[c].need || 0);

// what is passed stays open for good, whatever its chapter asks for
export function unlocked(chapters, stars, i) {
  if (starsOf(stars, i) > 0) return true;
  const c = chapterOf(chapters, i), { from, size } = chapters[c];
  if (i < from || i >= from + size || !chapterOpen(chapters, stars, c)) return false;
  let before = 0;
  for (let k = from; k < i; k++) if (!starsOf(stars, k)) before++;
  return before < AHEAD;
}
// the first level of a chapter still to be passed and open to play, or -1
export function firstToPlay(chapters, stars, c) {
  const { from, size } = chapters[c];
  for (let i = from; i < from + size; i++) if (!starsOf(stars, i)) return unlocked(chapters, stars, i) ? i : -1;
  return -1;
}
// where "next" leads from a passed level: a level's number, or -1 — to the levels screen
export function nextAfter(chapters, stars, i) {
  const c = chapterOf(chapters, i), last = chapters[c].from + chapters[c].size - 1;
  if (i < last) return unlocked(chapters, stars, i + 1) ? i + 1 : -1;
  if (c + 1 >= chapters.length || !chapterOpen(chapters, stars, c + 1)) return -1;
  const k = firstToPlay(chapters, stars, c + 1);
  return k < 0 ? chapters[c + 1].from : k;
}

// the level still to be passed that the play button goes to from a passed level i: the next one, else the first open one
// of the chapters in turn; -1 — there is none
export function freshAfter(chapters, stars, i) {
  const next = nextAfter(chapters, stars, i);
  if (next >= 0 && !starsOf(stars, next)) return next;
  for (let c = 0; c < chapters.length; c++) { const k = firstToPlay(chapters, stars, c); if (k >= 0) return k; }
  return -1;
}

// a save as the game can use it, whatever was stored: count — how many levels there are. Stars that make sense are
// kept, anything else reads as not passed; what else the save holds stays.
export function cleanSave(raw, count) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    ...s,
    stars: Array.isArray(s.stars) ? Array.from(s.stars.slice(0, count), (n) => (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0)) : [],
    at: Number.isInteger(s.at) && s.at >= 0 && s.at < count ? s.at : 0,
    seen: Array.isArray(s.seen) ? s.seen.filter((k) => typeof k === 'string') : [],
  };
}
