// Finds a way through every level, shot by shot, and writes it to test/solutions.json (test/core.test.js replays it).
// Each shot: every aim on a grid (angle and power) is played from the start of the level; an aim scores by the
// targets broken, then the blocks; the score is smoothed with its neighbours on the grid, so the chosen aim is one a
// person can hit — not a single lucky pixel. Levels run in parallel workers.
//   node tools/solve.mjs [level numbers, from 1]      e.g. node tools/solve.mjs 3 7      (JOBS=2: two workers)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { cpus } from 'node:os';

const OUT = new URL('../test/solutions.json', import.meta.url);
const ANGLES = []; for (let a = -10; a <= 77.5; a += 2.5) ANGLES.push(a);
const POWERS = []; for (let p = 0.4; p <= 1.0001; p += 0.05) POWERS.push(Math.round(p * 100) / 100);
const TAPS = { triple: [0.45], dash: [-1, 0.15, 0.3, 0.45, 0.6] };   // seconds after the launch

async function solveLevel(i) {
  const { Game, SHOT } = await import('../public/core.js');
  const done = [];
  const run = (shots) => {
    const g = new Game(i);
    for (const [a, p, s] of shots) g.play(a * Math.PI / 180, p, s);
    return g;
  };
  const score = (g) => (g.targetsAll - g.targets) * 1000 + g.broken * 10 + g.objs.reduce((n, o) => n + (o.max - o.hp), 0) + (g.state === 'won' ? 5000 : 0);
  for (let k = 0; k < run([]).total; k++) {
    const kind = run(done).next;
    let best = null;
    for (const tap of TAPS[kind] || [-1]) {   // the dash: when to tap is a part of the aim
      const grid = ANGLES.map((a) => POWERS.map((p) => score(run([...done, [a, p, tap]]))));
      for (let x = 0; x < ANGLES.length; x++) for (let y = 0; y < POWERS.length; y++) {
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => grid[x + dx]?.[y + dy]).filter((v) => v !== undefined);
        const s = grid[x][y] * 0.5 + 0.5 * nb.reduce((m, v) => m + v, 0) / nb.length;
        if (!best || s > best.s) best = { s, a: ANGLES[x], p: POWERS[y], tap };
      }
    }
    done.push([best.a, best.p, best.tap]);
    const g = run(done);
    if (g.state === 'won') return { shots: done, stars: g.stars, total: g.total };
  }
  const g = run(done);
  return { shots: done, stars: 0, total: g.total, left: g.targets };
}

if (isMainThread) {
  const { LEVELS } = await import('../public/levels.js');
  const want = process.argv.slice(2).map(Number).filter(Boolean);
  const list = want.length ? want.map((n) => n - 1) : LEVELS.map((_, i) => i);
  const out = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  let next = 0, running = 0, failed = false;
  await new Promise((resolve) => {
    const spawn = () => {
      if (next >= list.length) { if (!running) resolve(); return; }
      const i = list[next++]; running++;
      const w = new Worker(new URL(import.meta.url), { workerData: i });
      w.on('message', (r) => {
        if (r.stars) out[i + 1] = r.shots;   // a level not won keeps its old solution (and the run fails)
        else failed = true;
        console.log(`level ${i + 1}: ${r.stars ? `won, ${r.stars} stars, ${r.shots.length}/${r.total} shots` : `NOT won, ${r.left} targets left`}  ${JSON.stringify(r.shots)}`);
      });
      w.on('exit', () => { running--; spawn(); });
    };
    for (let k = 0; k < (Number(process.env.JOBS) || Math.max(1, cpus().length - 1)); k++) spawn();
  });
  const sorted = Object.fromEntries(Object.entries(out).sort((a, b) => a[0] - b[0]));
  writeFileSync(OUT, JSON.stringify(sorted, null, 0).replace(/\],"/g, '],\n"') + '\n');
  if (failed) process.exitCode = 1;
} else parentPort.postMessage(await solveLevel(workerData));
