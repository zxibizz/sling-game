# Sling (sling-game)

Pull the sling and knock the towers down: no ads, works offline. A family game of the slingshot-and-destruction
kind: birds in the sling, crates, planks and wedges of glass, wood and stone, pink piglets as the targets. Everything
is cut from paper; the birds are real ones (a robin, an owl, a canary, a puffin, an oriole), all drawn in code.

## The game

- Put a finger down anywhere on the field (the earth under the ground is handiest) and draw it away from where the shot
  should go: the shot follows in the sling and the first stretch of its flight is shown. Let go to shoot; bring the
  finger back to call it off. A mouse does the same; arrows aim and Space shoots.
- A level is won when every piglet is hit or has fallen off the field. Stars are for how few birds it took: up to the
  level's `par` — three stars, one more — two, otherwise one.
- Chapters: Green Valley (21 levels), Powder Town (20, opens at 15 stars in all), Stone Hills (21, at 30), Ropes (25,
  at 45), Springs (21, at 60), All Together (22, at 75) — 130 levels, built by hand (`public/levels/`). In an open chapter every passed level
  and the first three not yet passed can be played; what is passed stays open. Every level is checked: it stands still
  by itself and its solution (`test/solutions.json`) passes it with three stars.
- Birds: the robin; the canary (from level 4) — a tap in flight splits it into three; the heavy owl (from level 14)
  that breaks stone; the puffin (from level 23) — a tap or a moment after it touches anything, a blast; the oriole
  (from level 92) — a tap before it touches anything makes it dash on, through wood.
- Things: TNT (from level 8) blows up a moment after it breaks and sets off the TNT near it; a piglet in a helmet
  (from level 42) is not taken by a plain knock — it takes the heavy bird, a blast, a long fall or falling stone; ropes
  (from level 63) hold loads, a bird flying through or a blast cuts them; trampolines (from level 88) throw a bird back
  almost as fast as it came.
- A bird or a thing met for the first time says how it works.
- Materials: glass breaks at a knock, wood takes a few, stone takes the heavy ball or the bomb. Damage comes from the
  contact's push (planck.js impulses) above each material's threshold; a block shows cracks as it weakens. Breaks
  throw scraps of paper and dust and shake the screen a little; a hit piglet is gone in a soft white puff.

## Layout

- `public/` — the game, served as it is (no build step):
  - `core.js` — the rules: the planck.js world at a fixed 1/60 s step, pieces, shots, damage, stars;
  - `levels.js` — the chapters and the list of levels; `levels/` — a file per chapter and `pieces.js`; `view.js` — layout and drawing (background canvas, cached sprites, particles);
  - `paper.js` — a sheet of paper, its grain, the name on the home screen; `birds.js` — the birds and the piglet;
  - `sounds.js` — the recorded sounds (`sfx/`); `client.js` — screens and input;
  - `vendor/planck.mjs` — [planck.js](https://github.com/piqnt/planck.js) 1.5.1 (MIT, `vendor/LICENSE-planck.txt`),
    the ES module of the npm package minified with terser;
  - `hubnav.js` — the phone's back button inside the games hub; `lang.js` and `lang/<code>.js` — the words in 13
    languages; `version.js`, `sw.js` — the version and the offline cache (`tools/release.mjs` writes both);
  - `kit/` — the shell from [game-kit](https://github.com/zxibizz/game-kit): screen and canvas, sound, saving,
    updates, languages, settings. **Not edited here**: change it in game-kit and run `tools/kit-sync.mjs`.
- `server/` — Node 22 without dependencies: static files and `/healthz`.
- `test/` — `node --test test/*.test.js`: `core.test.js` (rules), `levels*.test.js` (the list and each
  chapter's levels, `chapter.mjs`), `kit.test.js` from game-kit and others.
- `tools/solve.mjs` — finds a way through the levels and writes `test/solutions.json`; `tools/icons.py` — the icons.
- `e2e/play.py` — the game in Chromium; `e2e/levels.py <chapter>` — every level of a chapter passed in Chromium.

## Develop

```sh
npm start                          # http://localhost:8080
node --test test/*.test.js
node tools/solve.mjs [levels]      # after changing a level or the physics: new solutions (about 30 s for all)
pwpy e2e/play.py && pwpy ../game-kit/e2e/shell.py .
pwpy e2e/levels.py valley          # and powder, stone, ropes, pads, all
node tools/release.mjs --assets    # after adding or removing a file in public/
```

## Release

Every change in `public/` needs a new version, or devices stay on the old one:

```sh
node tools/release.mjs X.Y.Z   # version.js, sw.js, package.json and the offline file list
git commit -am "release: X.Y.Z" && git tag vX.Y.Z && git push origin main vX.Y.Z
```

The tag builds `ghcr.io/zxibizz/sling-game:X.Y.Z` (GitHub Actions); the lab's Flux rolls it out.

## Credits

`CREDITS.md`.
