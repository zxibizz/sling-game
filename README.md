# Sling (sling-game)

Pull the sling and knock the towers down: no ads, works offline. A family game of the slingshot-and-destruction
kind: abstract pieces only — balls, crates, planks and wedges of glass, wood and stone, pink gems as the targets.

## The game

- Put a finger down anywhere on the field (the earth under the ground is handiest) and draw it away from where the shot
  should go: the shot follows in the sling and the first stretch of its flight is shown. Let go to shoot; bring the
  finger back to call it off. A mouse does the same; arrows aim and Space shoots.
- A level is won when every gem is broken or has fallen off the field. Stars are for the shots left: two or more —
  three stars, one — two, none — one. The next level opens when one is passed.
- Shots: the red ball; the heavy stone ball (from level 7) that breaks stone; the blue triple (from level 11) — a tap
  in flight splits it into three; the bomb (from level 16) — a tap or a moment after it touches anything, a blast.
  A kind met for the first time says how it works.
- Materials: glass breaks at a knock, wood takes a few, stone takes the heavy ball or the bomb. Damage comes from the
  contact's push (planck.js impulses) above each material's threshold; a block shows cracks as it weakens. Breaks
  throw shards, splinters and dust and shake the screen a little; gems burst into sparks.
- 24 levels built by hand (`public/levels.js`), every one checked: it stands still by itself and the solver
  (`tools/solve.mjs`) passes it with three stars by aims a person can hit (the aim's neighbours on the grid score too).

## Layout

- `public/` — the game, served as it is (no build step):
  - `core.js` — the rules: the planck.js world at a fixed 1/60 s step, pieces, shots, damage, stars;
  - `levels.js` — the levels; `view.js` — layout and drawing (background canvas, cached sprites, particles);
  - `sounds.js` — the recorded sounds (`sfx/`); `client.js` — screens and input;
  - `vendor/planck.mjs` — [planck.js](https://github.com/piqnt/planck.js) 1.5.1 (MIT, `vendor/LICENSE-planck.txt`),
    the ES module of the npm package minified with terser;
  - `hubnav.js` — the phone's back button inside the games hub; `lang.js` and `lang/<code>.js` — the words in 13
    languages; `version.js`, `sw.js` — the version and the offline cache (`tools/release.mjs` writes both);
  - `kit/` — the shell from [game-kit](https://github.com/zxibizz/game-kit): screen and canvas, sound, saving,
    updates, languages, settings. **Not edited here**: change it in game-kit and run `tools/kit-sync.mjs`.
- `server/` — Node 22 without dependencies: static files and `/healthz`.
- `test/` — `node --test test/*.test.js`: `core.test.js` (rules; every level stands and is passed by
  `solutions.json`), `kit.test.js` from game-kit.
- `tools/solve.mjs` — finds a way through the levels and writes `test/solutions.json`; `tools/icons.py` — the icons.
- `e2e/play.py` — the game in Chromium.

## Develop

```sh
npm start                          # http://localhost:8080
node --test test/*.test.js
node tools/solve.mjs [levels]      # after changing a level or the physics: new solutions (about 30 s for all)
pwpy e2e/play.py && pwpy ../game-kit/e2e/shell.py .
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
