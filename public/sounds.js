// The game's sounds: recordings (CC0, OpenGameArt; sources in CREDITS.md), public/sfx/*.wav, loaded once on the first
// sound and played through the kit's effects bus; until they are loaded (or offline before the first load) the kit's
// notes and knocks stand in. Breaks of the same material close together are one sound, so a falling tower does not
// crackle; a little low-pass keeps the glass from cutting (the owner on Bounce, 2026-12-08: "too high, they cut").
import { note, knock, vary, haptic, live, fxBus } from './kit/audio.js';

const FILES = ['wood1', 'wood2', 'wood3', 'glass1', 'glass2', 'glass3', 'stone1', 'stone2', 'woodhit1', 'woodhit2', 'glasshit1', 'glasshit2',
  'stonehit', 'thud', 'boom', 'pop', 'twang', 'whoosh', 'split', 'star', 'won', 'fail'];
const bufs = {};
let loading = false, failedAt = -1e9;
function loadAll(ctx) {
  if (loading || performance.now() - failedAt < 30000) return;
  loading = true;
  const decode = (ab) => new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); });   // old Safari: callbacks only
  Promise.all(FILES.map((id) => fetch(`sfx/${id}.wav`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(decode).then((b) => { bufs[id] = b; })))
    .catch(() => { failedAt = performance.now(); loading = false; });
}
let tone = null, toneCtx = null;
function bus(ctx) {
  if (toneCtx !== ctx) {
    const lp = ctx.createBiquadFilter(), low = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5;
    low.type = 'lowshelf'; low.frequency.value = 200; low.gain.value = 3;
    lp.connect(low); low.connect(fxBus());
    tone = lp; toneCtx = ctx;
  }
  return tone;
}
// a recording, if it is here: rate — its pitch, vol — 0..1; false — not loaded yet (the caller stands in)
function play(id, { rate = 1, vol = 0.6, delay = 0 } = {}) {
  const ctx = live();
  if (!ctx) return true;
  if (!bufs[id]) { loadAll(ctx); return false; }
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = bufs[id]; src.playbackRate.value = rate;
  g.gain.value = vol;
  src.connect(g); g.connect(bus(ctx));
  src.start(ctx.currentTime + delay);
  return true;
}
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const now = () => performance.now() / 1000;
const last = {};
function gate(key, min) { const t = now(); if (t - (last[key] || 0) < min) return false; last[key] = t; return true; }

const BREAK = { wood: ['wood1', 'wood2', 'wood3'], glass: ['glass1', 'glass2', 'glass3'], stone: ['stone1', 'stone2'] };
const HIT = { wood: ['woodhit1', 'woodhit2'], glass: ['glasshit1', 'glasshit2'], stone: ['stonehit'], rock: ['thud'], gem: ['glasshit1'], tnt: ['woodhit1', 'woodhit2'] };

export const sfx = {
  tap() { if (!play('woodhit2', { rate: 1.5, vol: 0.3 })) note(440, { type: 'triangle', vol: 0.12, dur: 0.1, lp: 1800 }); },
  launch(power) {
    if (!play('twang', { rate: 0.8 + power * 0.25, vol: 0.7 })) knock(0.5, { f: 200 });
    play('whoosh', { rate: 0.75 + power * 0.2, vol: 0.25 * power + 0.1, delay: 0.03 });
  },
  hit(mat, k) {
    if (!gate('hit' + mat, 0.07)) return;
    if (!play(pick(HIT[mat] || HIT.rock), { rate: vary(0.08), vol: 0.2 + k * 0.5 })) knock(0.2 + k * 0.5, { f: 160 });
  },
  break(mat) {
    if (!gate('br' + mat, mat === 'glass' ? 0.06 : 0.05)) return;
    if (!play(pick(BREAK[mat] || BREAK.wood), { rate: vary(0.07), vol: mat === 'stone' ? 0.75 : 0.6 })) knock(0.6, { f: 120 });
    if (mat === 'stone') haptic(14);
  },
  pop() {
    if (!gate('pop', 0.05)) return;
    if (!play('pop', { rate: vary(0.04), vol: 0.6 })) note(660, { type: 'triangle', vol: 0.18, dur: 0.25, to: 990 });
    play('glass2', { rate: 1.3, vol: 0.25 });
    haptic(20);
  },
  split() { if (!play('split', { vol: 0.5 })) note(700, { type: 'triangle', vol: 0.14, dur: 0.12 }); },
  boom() {
    if (!play('boom', { rate: 0.8, vol: 0.9 })) knock(1, { f: 70 });
    play('thud', { rate: 0.6, vol: 0.8 });
    haptic([30, 30, 40]);
  },
  poof() { play('thud', { rate: 1.3, vol: 0.15 }); },
  star(k) { if (!play('star', { rate: 1 + k * 0.19, vol: 0.55 })) note(660 * (1 + k * 0.25), { type: 'triangle', vol: 0.16, dur: 0.3 }); },
  won() { if (!play('won', { vol: 0.6 })) note(523, { type: 'triangle', vol: 0.16, dur: 0.4, to: 784 }); },
  failed() { if (play('fail', { vol: 0.55 })) return; note(392, { type: 'triangle', vol: 0.14, dur: 0.25, lp: 1600 }); note(294, { type: 'triangle', vol: 0.14, dur: 0.4, delay: 0.22, lp: 1400 }); },
  // the new things: the same recordings at another pitch
  clang() { if (!gate('clang', 0.08)) return; if (!play('stonehit', { rate: 2.1, vol: 0.5 })) note(880, { type: 'triangle', vol: 0.16, dur: 0.18 }); play('glasshit2', { rate: 0.65, vol: 0.45 }); haptic(14); },
  pad(k = 1) { if (!gate('pad', 0.08)) return; if (!play('twang', { rate: 1.7, vol: 0.3 + 0.3 * Math.min(1, k) })) note(300, { type: 'triangle', vol: 0.14, dur: 0.18, to: 700 }); },
  cut() { if (!gate('cut', 0.05)) return; if (!play('split', { rate: 1.6, vol: 0.45 })) note(900, { type: 'triangle', vol: 0.12, dur: 0.08 }); play('twang', { rate: 2.2, vol: 0.2 }); },
  dash() { if (!play('whoosh', { rate: 1.7, vol: 0.7 })) note(500, { type: 'triangle', vol: 0.14, dur: 0.2, to: 1100 }); },
  ready() { play('woodhit1', { rate: 1.4, vol: 0.18 }); },
};
