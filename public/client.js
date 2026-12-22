// The page: screens and input; the rules are in core.js, the drawing in view.js. The shell (window, canvas, sound,
// saving, updates, languages, settings) comes from kit/.
//
// The pull: put a finger down anywhere on the field (the earth under the ground is the handiest place, it covers
// nothing) and draw it away from where the shot should go — the shot in the sling follows, the first stretch of its
// flight is shown; let go to shoot, or bring the finger back to where it started to call it off. A tap while a shot
// flies splits the triple and sets off the bomb. A mouse does the same; keys: arrows aim, Space shoots and taps.
import { IN_HUB } from './lang.js';   // first: it puts the words into the page
import { initNav, toHub } from './hubnav.js';
import { VERSION } from './version.js';
import { t } from './kit/i18n.js';
import { initShell, makeCanvas, loop, Quality, view as win, clamp } from './kit/shell.js';
import { initAudio } from './kit/audio.js';
import { load, save, loadSettings } from './kit/store.js';
import { initUpdate, home as updateHome } from './kit/update.js';
import { addIcons } from './kit/icons.js';
import { $, on, sheet, langSheet, settingsSheet, anySheetOpen, closeTopSheet, versionLabel } from './kit/ui.js';
import { perfStrip } from './kit/perf.js';
import { Game } from './core.js';
import { LEVELS, CHAPTERS } from './levels.js';
import { starsOf as starsIn, totalStars as sumStars, unlocked as isOpen, chapterOf as chapterIn, chapterOpen, nextAfter, freshAfter, cleanSave } from './progress.js';
import { createView, paintThumb, themeOf } from './view.js';
import { paintBird, paintPig } from './birds.js';
import { nameCanvas } from './paper.js';
import { sfx } from './sounds.js';

addIcons();
const SET_KEY = 'sling.settings', SAVE_KEY = 'sling.save';
const settings = loadSettings(SET_KEY, { vol: 0.6, music: 0.4, haptic: true });
// stars: the best of every level (0 — not passed); at: the level the play button starts; seen: shot kinds already shown
const progress = cleanSave(load(SAVE_KEY, 1, {}), LEVELS.length);
// a passed level under the play button (an update brought new ones): go on to a level still to be passed
if (progress.stars[progress.at]) { const at = freshAfter(CHAPTERS, progress.stars, progress.at); if (at >= 0) progress.at = at; }
const saveSettings = () => save(SET_KEY, settings);
const saveProgress = () => save(SAVE_KEY, progress);
initAudio(settings);
const query = new URLSearchParams(location.search);
const WON_CARD = 1.9, FAILED_CARD = 0.9;   // seconds from the end to the card
const MIN_POWER = 0.14;                   // a pull shorter than this is called off
const starsOf = (i) => starsIn(progress.stars, i);
const chapterOf = (i) => chapterIn(CHAPTERS, i);
const unlocked = (i) => isOpen(CHAPTERS, progress.stars, i);
const totalStars = () => sumStars(progress.stars);
if (query.has('level')) progress.at = Math.max(0, Math.min(LEVELS.length - 1, Math.trunc(Number(query.get('level')) || 1) - 1));

// ---------- the game ----------
// home; play; pause; won and failed: the end, the card is coming or shown
let mode = 'home', game = null, demo = null, time = 0, endAt = 0;
let drag = null;                       // { id, x0, y0, angle, power }
let keyAim = null;                     // { angle, power } while the arrows aim

// ---------- screen ----------
let c = null, back = null, fresh = true;
const view = createView(), L = view.L;
// full density on phones (an iPhone is 3×): at the kit's default of 2× the edges come out soft (Bounce, Fruit)
const quality = new Quality();
function resize() {
  const density = { maxDpr: 3, maxPx: 4e6, quality: quality.value };
  c = makeCanvas(document.body, c, density);
  back = makeCanvas(document.body, back, { ...density, id: 'back' });
  view.layout(c, win, back);
  fresh = true;
  drawName();
  shownBird = '';
}
// the name: drawn as cut paper, its size from the styles by the number of its letters
{
  const h = document.querySelector('#home h1'), name = t('app.name');
  h.style.setProperty('--n', Math.max(6, [...name].reduce((n, ch) => n + (ch > '\u2e7f' ? 1.4 : 1), 0))); h.setAttribute('aria-label', name);
  h.replaceChildren(document.createElement('canvas'));
}
function drawName() {
  if ($('home').hidden) return;
  const h = document.querySelector('#home h1'), st = getComputedStyle(h);
  nameCanvas(h.firstChild, t('app.name'), parseFloat(st.fontSize), st.fontFamily, c.dpr, ['#e2574c', '#3f86c4', '#5b9e6d', '#ee9a3c', '#8c6bb5']);
}
// a little picture in the bar or on a card: size — CSS px of its square, r — the body's radius in it
function face(cv, size, r, paint) {
  const d = c.dpr, g = cv.getContext('2d');
  cv.width = cv.height = Math.round(size * d); cv.style.width = cv.style.height = size + 'px';
  g.translate(cv.width / 2, cv.height / 2); paint(g, r * d, d);
}
let shownBird = '';
initShell({ resize });
const perf = perfStrip();

function hud() {
  const lv = String(game.level + 1), gm = String(game.targets);
  if ($('hudLevel').textContent !== lv) $('hudLevel').textContent = lv;
  if ($('hudGems').textContent !== gm) { $('hudGems').textContent = gm; bump($('hudGemsPill')); }
  const sh = String(game.shotsLeft);
  if ($('hudShots').textContent !== sh) { $('hudShots').textContent = sh; bump($('hudShotsPill')); }
  const kind = game.next || shownBird || 'ball';   // the bird whose turn it is; the last one stays when they are all gone
  if (kind !== shownBird) { shownBird = kind; face($('hudBird'), 30, 9, (g, r, u) => paintBird(g, kind, r, u)); face($('hudPig'), 26, 10, paintPig); }
}
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function events(g, sound) {
  view.onEvents(g.events, time);
  if (sound) for (const e of g.events) {
    switch (e.type) {
      case 'launch': sfx.launch(e.power); break;
      case 'hit': sfx.hit(e.mat, e.k); break;
      case 'break': sfx.break(e.mat); break;
      case 'pop': sfx.pop(); break;
      case 'split': sfx.split(); break;
      case 'boom': sfx.boom(); break;
      case 'clang': sfx.clang(); break;
      case 'pad': sfx.pad(e.k); break;
      case 'cut': sfx.cut(); break;
      case 'dash': sfx.dash(); break;
      case 'poof': sfx.poof(); break;
      case 'ready': sfx.ready(); newKind(); break;
      case 'failed': mode = 'failed'; endAt = time; drag = null; sfx.failed(); break;
      case 'won': mode = 'won'; endAt = time; drag = null; sfx.won(); finish(); break;
    }
  }
  g.events.length = 0;
}
// a shot kind or a thing met for the first time: a short word on what it does, one after another
let toastT = 0, hints = [];
function hint(key, first = false) { if (!progress.seen.includes(key) && !hints.includes(key)) hints[first ? 'unshift' : 'push'](key); }
// seen keeps the birds by their kind (as older saves do) and the things as 'thing.…'
function newKind() {
  const k = game && game.state === 'aim' ? game.next : null;
  if (k && k !== 'ball') hint(k, true);   // the bird in the sling comes before the things
}
function newThings(def) {
  for (const it of def.items) {
    if (it.k === 'tnt') hint('thing.tnt');
    if (it.k === 'target' && it.helmet) hint('thing.helmet');
    if (it.k === 'pad') hint('thing.pad');
    if (it.hang) hint('thing.rope');
  }
}
function toasts() {
  const el = $('toast');
  if (!el.hidden && time > toastT) el.hidden = true;
  if (!el.hidden || mode !== 'play' || !hints.length) return;
  const k = hints.shift();
  progress.seen.push(k); saveProgress();
  el.textContent = t(k.startsWith('thing.') ? k : 'shot.' + k);
  el.hidden = false; bump(el);
  toastT = time + 4.5;
}
// the page around the canvases takes the chapter's sky too
function theme(i) {
  const c = chapterOf(i), page = themeOf(c).page;
  document.documentElement.style.setProperty('--bg', page);
  document.querySelector('meta[name="theme-color"]').content = page;
  return c;
}
// the home screen's picture: the level the play button starts, still
function demoGame() {
  if (!demo || demo.level !== progress.at) { demo = new Game(progress.at); view.setLevel(demo.def, theme(progress.at)); }
  return demo;
}

loop((dt, now) => {
  const t0 = performance.now();
  time += dt;
  if (mode === 'play' || mode === 'won' || mode === 'failed') {
    game.advance(dt);
    events(game, true);
    hud();
    if (mode === 'won' && time - endAt > WON_CARD && $('won').hidden) showWon();
    if (mode === 'failed' && time - endAt > FAILED_CARD && $('failed').hidden) showFailed();
  }
  toasts();
  const g = mode === 'home' ? demoGame() : game;
  if (!g) return;
  if ((mode === 'pause' || (mode === 'home' && !view.busy)) && !perf && !fresh) return;   // nothing moves (a pause freezes the effects)
  fresh = false;
  const aim = mode === 'play' && game.state === 'aim' ? (drag && drag.power > 0 ? drag : keyAim) : null;
  view.draw(c, g, { time, dt: mode === 'pause' ? 0 : dt, aim, hint: mode === 'play' && game.level === 0 && totalStars() === 0 && !drag && game.shotsLeft === game.total });
  if (perf) perf.draw(c.ctx, c.W, c.H, c.dpr, `v${VERSION} ${c.dpr.toFixed(2)}x`);
  const work = performance.now() - t0;
  if (perf) perf.frame(now, work);
  if (mode === 'play' && quality.watch(now - (loop.prev ?? now), work)) resize();
  loop.prev = now;
});

// ---------- input ----------
const fullPull = () => clamp(Math.min(win.w, win.h) * 0.34, 100, 210);   // CSS px of finger for a full pull
function aimOf(dx, dy) {
  // the finger went (dx, dy) on the screen (y down): the shot goes the other way
  const angle = clamp(Math.atan2(dy, -dx), -1.1, 1.52), power = Math.min(1, Math.hypot(dx, dy) / fullPull());
  return { angle, power };
}
document.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.target !== c.cv || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (game.state === 'aim') {
    if (drag) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, angle: 0, power: 0 };
    keyAim = null;
  } else if (game.act()) { /* the triple splits, the bomb goes off: their sounds come with the events */ }
});
document.addEventListener('pointermove', (e) => {
  if (mode !== 'play' || !drag || drag.id !== e.pointerId) return;
  const a = aimOf(e.clientX - drag.x0, e.clientY - drag.y0);
  drag.angle = a.angle; drag.power = a.power;
});
function up(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag;
  drag = null;
  if (mode === 'play' && d.power >= MIN_POWER) game.launch(d.angle, d.power);
}
document.addEventListener('pointerup', up);
document.addEventListener('pointercancel', (e) => { if (drag && drag.id === e.pointerId) drag = null; });
document.addEventListener('keydown', (e) => {
  if (anySheetOpen()) return;
  const arrows = { ArrowUp: [0.035, 0], ArrowDown: [-0.035, 0], ArrowRight: [0, 0.03], ArrowLeft: [0, -0.03] }[e.code];
  if (arrows && mode === 'play' && game.state === 'aim') {
    keyAim = keyAim || { angle: 0.6, power: 0.7 };
    keyAim.angle = clamp(keyAim.angle + arrows[0], -1.1, 1.52); keyAim.power = clamp(keyAim.power + arrows[1], MIN_POWER, 1);
    e.preventDefault(); return;
  }
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); }
  else if (e.code === 'Space' || e.code === 'Enter') {
    if (document.activeElement?.tagName === 'BUTTON' || drag) return;   // the button takes it; a finger is pulling
    if (mode === 'play') { if (game.state === 'aim') { const a = keyAim || { angle: 0.6, power: 0.7 }; game.launch(a.angle, a.power); } else game.act(); }
    else if (mode === 'home') startLevel(progress.at);
    else if (mode === 'pause') resume();
    else if (mode === 'won' && !$('won').hidden) next();
    else if (mode === 'failed' && !$('failed').hidden) startLevel(game.level);
  }
});

// ---------- screens ----------
const screens = ['home', 'pause', 'won', 'failed'];
function show(id) { for (const s of screens) $(s).hidden = s !== id; $('hud').hidden = id === 'home'; if (id) $('toast').hidden = true; }
// the pause hides the first-time word about a shot and the resume brings it back for the time it had left
let toastLeft = 0;
function showHome() {
  mode = 'home'; drag = null;
  show('home');
  drawName();
  $('starsN').textContent = String(totalStars());
  demo = null; fresh = true;
  updateHome();
}
function startLevel(i) {
  levels.close();
  mode = 'play'; drag = null; keyAim = null;
  game = new Game(i);
  view.setLevel(game.def, theme(i));
  hints = []; $('toast').hidden = true; toastLeft = 0;
  progress.at = i; saveProgress();
  fresh = true;
  hud();
  show(null);
  newThings(game.def); newKind();
}
// a level passed: its stars are kept (the best), the next one opens
function finish() {
  const i = game.level, s = game.stars;
  if (s > starsOf(i)) { while (progress.stars.length <= i) progress.stars.push(0); progress.stars[i] = s; }
  // the play button goes on to a level still to be passed; all are passed — just to the next one
  let at = freshAfter(CHAPTERS, progress.stars, i);
  if (at < 0) at = nextAfter(CHAPTERS, progress.stars, i);
  progress.at = at < 0 ? i : at;
  saveProgress();
}
function showWon() {
  $('wonLevel').textContent = String(game.level + 1);
  const st = $('wonStars').children;
  for (let k = 0; k < 3; k++) st[k].classList.toggle('on', k < game.stars);
  $('wonPar').textContent = t('won.par', game.par);
  $('wonPar').hidden = game.stars >= 3;
  for (let k = 0; k < game.stars; k++) setTimeout(() => { if (!$('won').hidden) sfx.star(k); }, 250 * k + 120);
  show('won');
}
function showFailed() { $('failedLevel').textContent = String(game.level + 1); face($('failedPig'), 88, 32, paintPig); show('failed'); }
// on to the next level; at the end of a chapter into the next one, if it is open, else to the levels screen
function next() {
  const i = nextAfter(CHAPTERS, progress.stars, game.level);
  if (i >= 0) { startLevel(i); return; }
  const c = chapterOf(game.level), end = game.level === CHAPTERS[c].from + CHAPTERS[c].size - 1;
  levels.open(end ? Math.min(CHAPTERS.length - 1, c + 1) : c);
}
function pause() {
  // the end: the card at once (the pause and back buttons must answer in the moment before it comes by itself)
  if (mode === 'won' && $('won').hidden) { showWon(); return; }
  if (mode === 'failed' && $('failed').hidden) { showFailed(); return; }
  if (mode !== 'play') return;
  toastLeft = $('toast').hidden ? 0 : toastT - time;
  mode = 'pause'; drag = null; fresh = true; show('pause'); view.calm(c);
}
function resume() {
  mode = 'play'; show(null);
  if (toastLeft > 0) { $('toast').hidden = false; toastT = time + toastLeft; toastLeft = 0; }
}

// ---------- the levels sheet: a page for every chapter, every level's picture, its stars, locks ----------
const levels = (() => {
  const s = sheet('levels', { label: t('a11y.levels'), cls: 'levels-sheet' });
  s.card.innerHTML = `<div class="chead"><button class="arrow" data-step="-1" aria-label="${t('a11y.prevChapter')}"><svg aria-hidden="true"><use href="#i-back"/></svg></button>
    <div class="ctab"><span class="cname"></span><span class="cstars num"><svg aria-hidden="true"><use href="#i-star"/></svg><span></span></span></div>
    <button class="arrow next" data-step="1" aria-label="${t('a11y.nextChapter')}"><svg aria-hidden="true"><use href="#i-back"/></svg></button></div>
    <div class="cbody"><div class="cpages"></div><div class="cneed num" hidden><svg aria-hidden="true"><use href="#i-lock"/></svg><span class="need"><svg aria-hidden="true"><use href="#i-star"/></svg><span></span></span></div></div>
    <div class="cfoot"><div class="cdots"></div><button class="ob cdone" aria-label="${t('kit.done')}"><svg aria-hidden="true"><use href="#i-done"/></svg></button></div>`;
  const q = (sel) => s.card.querySelector(sel);
  const star = (lit) => `<svg class="${lit ? 'on' : ''}" aria-hidden="true"><use href="#i-star"/></svg>`;
  let page = 0, cur = 0, buttons = [], pages = [];
  // built at the first opening, and anew should the list of levels change
  function build() {
    buttons = [];
    q('.cpages').replaceChildren(...(pages = CHAPTERS.map((ch, c) => {
      const grid = document.createElement('div');
      grid.className = 'levels'; grid.hidden = true;
      for (let i = ch.from; i < ch.from + ch.size && i < LEVELS.length; i++) {
        const b = document.createElement('button');
        b.dataset.i = String(i);
        b.setAttribute('aria-label', `${t('a11y.level')} ${i + 1}`);
        const cv = document.createElement('canvas');
        b.append(cv);
        b.insertAdjacentHTML('beforeend', `<span class="n num">${i + 1}</span><span class="st"></span><span class="lk" hidden><svg aria-hidden="true"><use href="#i-lock"/></svg></span>`);
        grid.append(b);
        buttons[i] = { b, cv, c, painted: false };
      }
      return grid;
    })));
    q('.cdots').replaceChildren(...CHAPTERS.map((ch, c) => {
      const d = document.createElement('button');
      d.dataset.c = String(c); d.style.setProperty('--tab', themeOf(c).tab);
      d.setAttribute('aria-label', t('chapter.' + ch.id));
      return d;
    }));
    q('.cdots').hidden = q('.arrow').hidden = q('.arrow.next').hidden = CHAPTERS.length < 2;
  }
  function turn(c) {
    page = Math.max(0, Math.min(CHAPTERS.length - 1, c));
    const ch = CHAPTERS[page], open = chapterOpen(CHAPTERS, progress.stars, page), th = themeOf(page);
    s.card.style.setProperty('--tab', th.tab); s.card.style.setProperty('--paper', th.page);
    q('.cname').textContent = t('chapter.' + ch.id);
    let got = 0;
    buttons.forEach((o, i) => {
      if (o.c !== page) return;
      if (!o.painted) { paintThumb(o.cv, i, 56, 40, Math.min(2, devicePixelRatio || 1), page); o.painted = true; }
      const can = unlocked(i), n = starsOf(i);
      got += n;
      o.b.disabled = !can;
      o.b.classList.toggle('cur', i === cur);
      o.b.querySelector('.lk').hidden = can || !open;
      o.b.querySelector('.st').innerHTML = star(n > 0) + star(n > 1) + star(n > 2);
    });
    q('.cstars span').textContent = `${got}/${ch.size * 3}`;
    q('.cneed').hidden = open;
    q('.cneed .need span').textContent = `${totalStars()} / ${ch.need}`;
    pages.forEach((p, c2) => { p.hidden = c2 !== page; });
    q('.arrow').disabled = page === 0; q('.arrow.next').disabled = page === CHAPTERS.length - 1;
    [...q('.cdots').children].forEach((d, c2) => { d.classList.toggle('on', c2 === page); d.classList.toggle('shut', !chapterOpen(CHAPTERS, progress.stars, c2)); });
  }
  s.card.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.classList.contains('cdone')) { s.close(); return; }
    sfx.tap();
    if (b.dataset.i !== undefined) startLevel(Number(b.dataset.i));
    else turn(b.dataset.c !== undefined ? Number(b.dataset.c) : page + Number(b.dataset.step));
  });
  // a swipe across the pictures turns the page too
  let from = null;
  q('.cbody').addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
  q('.cbody').addEventListener('pointerup', (e) => {
    const dx = from ? e.clientX - from.x : 0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - from.y)) turn(page - Math.sign(dx));
    from = null;
  });
  return {
    open(chapter) {
      cur = mode === 'home' ? progress.at : game ? game.level : progress.at;
      if (buttons.length !== LEVELS.length || pages.length !== CHAPTERS.length) build();
      s.show();
      turn(chapter ?? chapterOf(cur));
      buttons[cur]?.b.scrollIntoView({ block: 'nearest' });
    },
    close: () => s.close(),
  };
})();

on('btnPlay', () => startLevel(unlocked(progress.at) ? progress.at : 0));
on('btnLevels', () => levels.open());
on('btnPause', pause);
on('btnResume', resume);
on('btnHome', showHome);
on('btnAgain', () => startLevel(game.level));
on('btnNext', next);
on('btnWonHome', showHome);
on('btnWonAgain', () => startLevel(game.level));
on('btnWonLevels', () => levels.open());
on('btnRetry', () => startLevel(game.level));
on('btnFailedHome', showHome);
on('btnFailedLevels', () => levels.open());
on('btnRestart', () => { if (mode === 'play' || mode === 'won' || mode === 'failed') startLevel(game.level); });
const langs = langSheet({ beforeReload: () => saveProgress() });
const sets = settingsSheet(settings, { save: saveSettings, preview: sfx.tap });
on('btnLang', () => langs.open());
$('btnHub').hidden = !IN_HUB;   // a button back to the hub when opened inside it
$('btnHub').addEventListener('click', (e) => { e.preventDefault(); toHub(); });
// the phone's "back": in a level — the pause, on the home screen — out to the hub (hubnav.js)
initNav({ inside: () => mode !== 'home' || anySheetOpen(), back: () => { if (!closeTopSheet()) pause(); } });
on('btnSet', () => sets.open());
on('btnPauseSet', () => sets.open());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });
addEventListener('pagehide', () => saveProgress());
initUpdate({ button: $('btnUpdate'), idle: () => mode === 'home' && !anySheetOpen() });
versionLabel($('home'), VERSION);
document.title = t('app.name');
showHome();
window.__sling = { get mode() { return mode; }, get game() { return game; }, progress, L, view, startLevel, LEVELS, CHAPTERS };   // for the browser checks
