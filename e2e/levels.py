"""Every level of one chapter in Chromium: pwpy e2e/levels.py CHAPTER [game-kit checkout]

Each level is played by its solution (test/solutions.json) on the page's own game — the world is stepped there faster
than real time, the page takes its events as usual — and must end in the card with three stars, with no errors on the
page. The chapters are separate runs, so that they can go side by side. Four levels of the chapter are pictured on a
phone and on a desktop: ~/tmp/e2e/sling/.
"""
import json
import pathlib
import sys

GAME = pathlib.Path(__file__).resolve().parents[1]
KIT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else GAME.parent / 'game-kit')
sys.path.insert(0, str(KIT / 'e2e'))
from common import Check, serve, shots, watch_errors  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

OUT = shots(GAME)
SOL = json.loads((GAME / 'test' / 'solutions.json').read_text())

# the same steps as Game.play, but the events stay for the page to take on its next frame
PLAY = '''([i, sol]) => {
  __sling.startLevel(i);
  const g = __sling.game, STEP = 1 / 60;
  for (const [angle, power, tap] of sol) {
    if (!g.launch(angle * Math.PI / 180, power)) break;
    for (let t = 0; (g.state === 'fly' || g.state === 'wait') && t < 30;) {
      g.step(); t += STEP;
      if (tap >= 0 && t >= tap && t < tap + STEP * 1.5) g.act();
    }
  }
  return { state: g.state, stars: g.stars, targets: g.targets };
}'''


def main():
    chapter = sys.argv[1]
    c = Check(f'sling: levels of {chapter}')
    with sync_playwright() as p, serve(GAME) as base:
        b = p.chromium.launch()
        page = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        errors = watch_errors(page)
        page.goto(base + '/?lang=ru')
        page.wait_for_selector('#home:not([hidden])')
        ch = page.evaluate('(id) => __sling.CHAPTERS.find((c) => c.id === id)', chapter)
        numbers = range(ch['from'], ch['from'] + ch['size'])
        for i in numbers:
            end = page.evaluate(PLAY, [i, SOL[str(i + 1)]])
            if end['state'] != 'won':
                c.ok(False, f'level {i + 1}: {end}')
                continue
            page.wait_for_function('__sling.mode === "won"', timeout=10000)
            page.keyboard.press('Escape')   # the card at once
            page.wait_for_selector('#won:not([hidden])', timeout=10000)
            lit = page.evaluate('document.querySelectorAll("#wonStars .on").length')
            c.ok(end['stars'] == 3 and lit == 3 and page.evaluate('(i) => __sling.progress.stars[i]', i) == 3, f'level {i + 1}: won, {lit} stars')

        pictured = [ch['from'] + round(k * (ch['size'] - 1) / 3) for k in range(4)]
        for name, w, h, dpr in [('phone', 390, 844, 2), ('desktop', 1440, 900, 1)]:
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
            more = watch_errors(pg)
            pg.goto(base + '/?lang=ru')
            pg.wait_for_selector('#home:not([hidden])')
            for i in pictured:
                pg.evaluate('(i) => __sling.startLevel(i)', i)
                pg.wait_for_timeout(700)
                pg.screenshot(path=str(OUT / f'{chapter}-{name}-{i + 1}.png'))
            pg.evaluate('document.getElementById("btnPause").click()')
            pg.close()
            errors.extend(more)
        # opened from the game, not from the last card: the last level may not have been won
        page.evaluate('document.getElementById("btnLevels").click()')
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / f'{chapter}-sheet.png'))
        c.ok(not errors, 'no errors on the page: ' + '; '.join(errors[:3]))
        b.close()
    c.done()


main()
