"""The game in Chromium: pwpy e2e/play.py [game-kit checkout]

- the home screen with the level behind it; play starts the first level with a shot in the sling;
- a short pull is called off; a pull drawn with the pointer shoots (fewer shots left), the aim follows the finger;
- level 1 passed by a real pull along the solver's aim (test/solutions.json): the card with the stars, the next
  level opens; the levels sheet holds every level, the locked ones locked;
- the field fits phones upright and on their side, a tablet, a desktop and a small phone.
The shell itself (offline, update, iPhone window, languages) is checked by game-kit's e2e/shell.py.
Screenshots: ~/tmp/e2e/sling/.
"""
import json
import math
import pathlib
import sys

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2] / 'game-kit')
sys.path.insert(0, str(KIT / 'e2e'))
from common import Check, serve, shots, watch_errors  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

GAME = pathlib.Path(__file__).resolve().parents[1]
OUT = shots(GAME)
SOL = json.loads((GAME / 'test' / 'solutions.json').read_text())


def pull(page, angle_deg, power, w, h, x0=150, y0=None, release=True):
    """Draws the pointer from (x0, y0) the way client.js reads a pull (a full pull is 34 % of the short side)."""
    y0 = y0 if y0 is not None else h - 140
    full = min(210, max(100, min(w, h) * 0.34))
    a = math.radians(angle_deg)
    dx, dy = -math.cos(a) * power * full, math.sin(a) * power * full
    page.mouse.move(x0, y0)
    page.mouse.down()
    for k in range(1, 9):
        page.mouse.move(x0 + dx * k / 8, y0 + dy * k / 8)
    if release:
        page.mouse.up()


def main():
    c = Check('sling: play')
    with sync_playwright() as p, serve(GAME) as base:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        page = ctx.new_page()
        errors = watch_errors(page)
        page.goto(base + '/?lang=ru')
        page.wait_for_selector('#home:not([hidden])')
        page.wait_for_timeout(1000)
        page.screenshot(path=str(OUT / 'home.png'))
        blank = page.evaluate('[...document.querySelectorAll("use")].map((u) => u.getAttribute("href")).filter((h) => !document.querySelector(h))')
        c.ok(not blank, 'every icon is in the page: ' + ' '.join(blank))
        page.click('#btnPlay')
        page.wait_for_function('__sling.mode === "play"')
        c.ok(page.evaluate('__sling.game.level') == 0 and page.evaluate('__sling.game.state') == 'aim', 'play: level 1, a shot in the sling')
        total = page.evaluate('__sling.game.shotsLeft')

        pull(page, 30, 0.08, 390, 844)
        page.wait_for_timeout(200)
        c.ok(page.evaluate('__sling.game.shotsLeft') == total and page.evaluate('__sling.game.state') == 'aim', 'a short pull is called off')

        pull(page, 40, 0.8, 390, 844, release=False)
        page.wait_for_timeout(250)
        page.screenshot(path=str(OUT / 'aim.png'))
        page.mouse.up()
        page.wait_for_timeout(200)
        c.ok(page.evaluate('__sling.game.shotsLeft') == total - 1, 'a pull shoots')
        page.wait_for_timeout(600)
        page.screenshot(path=str(OUT / 'flight.png'))

        # level 1 again, by the solver's aim
        page.evaluate('__sling.startLevel(0)')
        page.wait_for_timeout(300)
        a, pw, _ = SOL['1'][0]
        pull(page, a, pw, 390, 844)
        page.wait_for_function('__sling.mode === "won" || __sling.mode === "failed" || __sling.game.state === "aim"', timeout=20000)
        page.wait_for_function('__sling.mode === "won" || __sling.mode === "failed"', timeout=20000)
        page.wait_for_selector('#won:not([hidden]), #failed:not([hidden])', timeout=10000)
        page.wait_for_timeout(1000)
        page.screenshot(path=str(OUT / 'won.png'))
        c.ok(page.evaluate('__sling.mode') == 'won', 'level 1 passed by a real pull along the solver\'s aim')
        c.ok(page.evaluate('__sling.progress.stars[0]') == 3 and page.evaluate('__sling.progress.at') == 1, 'three stars are kept, the next level is next')
        page.click('#btnWonLevels')
        page.wait_for_timeout(400)
        n = page.evaluate('document.querySelectorAll(".levels button[data-i]").length')
        # (the sheet marks the locks of the page it shows)
        locked = page.evaluate('document.querySelectorAll(".levels:not([hidden]) button[data-i]:disabled").length')
        size = page.evaluate('__sling.CHAPTERS[0].size')
        c.ok(n == page.evaluate('__sling.LEVELS.length') and locked == size - 4, f'the levels sheet: {n} levels, {locked} of {size} locked in the first chapter')
        page.screenshot(path=str(OUT / 'levels.png'))

        # sizes
        for name, w, h in [('phone-side', 844, 390), ('tablet', 820, 1180), ('desktop', 1440, 900), ('small', 360, 640)]:
            pg = b.new_page(viewport={'width': w, 'height': h})
            more = watch_errors(pg)
            pg.goto(base + '/?lang=ru')
            pg.wait_for_selector('#home:not([hidden])')
            pg.evaluate('__sling.startLevel(__sling.LEVELS.length - 1)')
            pg.wait_for_timeout(1200)
            L = pg.evaluate('__sling.L')
            fits = L['ox'] >= 0 and L['ox'] + 12.4 * L['u'] <= w + 0.5 and L['gy'] - 9 * L['u'] >= 50 and L['gy'] < h
            c.ok(fits, f'{name}: the field fits')
            pg.screenshot(path=str(OUT / f'{name}.png'))
            errors.extend(more)
            pg.close()
        c.ok(not errors, 'no errors on the page: ' + '; '.join(errors[:3]))
        b.close()
    c.done()


main()
