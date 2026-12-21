"""Draws the game's icons with the game's own pieces (view.js): pwpy tools/icons.py [game-kit checkout]

A robin flying at a piglet on a crate, over the green ground: cut paper, full bleed (the icons are maskable: the
picture keeps inside the middle 80 %, which every launcher shape keeps). Writes public/icons/*.png.
"""
import base64
import pathlib
import sys

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2] / 'game-kit')
sys.path.insert(0, str(KIT / 'e2e'))
from common import serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

GAME = pathlib.Path(__file__).resolve().parents[1]
JS = '''async ([size, inner]) => {
  const { paintBlock, PAGE, GROUND, EARTH } = await import('./view.js');
  const { paintBird, paintPig } = await import('./birds.js');
  const { grain, sheet } = await import('./paper.js');
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), u = size / 180, k = size * inner / 100, X = (x) => size / 2 + (x - 50) * k, Y = (y) => size / 2 + (y - 50) * k;
  g.fillStyle = PAGE; g.fillRect(0, 0, size, size); g.fillStyle = grain(g, u); g.fillRect(0, 0, size, size);
  const hill = (y0, y1, y2, col) => { const P = new Path2D(); P.moveTo(-size, Y(y0)); P.lineTo(0, Y(y0)); P.bezierCurveTo(size * 0.3, Y(y0), size * 0.3, Y(y1), size * 0.55, Y(y1)); P.bezierCurveTo(size * 0.8, Y(y1), size * 0.8, Y(y2), size, Y(y2)); P.lineTo(size * 2, Y(y2)); P.lineTo(size * 2, size * 2); P.lineTo(-size, size * 2); P.closePath(); sheet(g, P, col, 4, u, 0.5, 0.6); };
  hill(56, 70, 52, '#a6cdb4'); hill(88, 88, 88, GROUND);
  g.save(); g.translate(X(76), Y(74)); paintBlock(g, { k: 'block', mat: 'wood', w: 0.8, h: 0.8 }, 35 * k, 0, 3, u); g.restore();
  g.save(); g.translate(X(76), Y(43)); paintPig(g, 19 * k, u); g.restore();
  g.save(); g.translate(X(29), Y(33)); g.rotate(-0.25); paintBird(g, 'ball', 22 * k, u); g.restore();
  return cv.toDataURL('image/png');
}'''

with sync_playwright() as p, serve(GAME) as base:
    page = p.chromium.launch().new_page()
    page.goto(base + '/manifest.webmanifest')   # a page of the origin at its root, for the modules
    for name, size, inner in [('icon-512.png', 512, 0.74), ('icon-192.png', 192, 0.74), ('apple-touch-icon.png', 180, 0.8), ('favicon-64.png', 64, 0.96)]:
        url = page.evaluate(JS, [size, inner])
        (GAME / 'public/icons' / name).write_bytes(base64.b64decode(url.split(',', 1)[1]))
        print(name)
