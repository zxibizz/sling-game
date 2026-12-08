"""Draws the game's icons with the game's own pieces (view.js): pwpy tools/icons.py [game-kit checkout]

A gem on a little tower of wood and glass, a glass block just broken, the red ball flying in with its dotted path, on
the game's sky, full bleed (the icons are maskable: the picture keeps inside the middle 80 %, which every launcher
shape keeps). Writes public/icons/*.png.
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
  const { paintBlock, paintGem, paintShot } = await import('./view.js');
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const u = (size * inner) / 2, X = (x) => size / 2 + x * u, Y = (y) => size / 2 + y * u;
  const sky = ctx.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#2f7fd8'); sky.addColorStop(0.66, '#8fd0f7'); sky.addColorStop(0.66, '#7bd65a'); sky.addColorStop(0.7, '#4ea535'); sky.addColorStop(0.71, '#9a6235'); sky.addColorStop(1, '#5a3820');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, size, size);
  const glow = (x, y, r, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  glow(size * 0.8, size * 0.15, size * 0.55, 'rgba(255,246,210,.7)');
  const s = u * 0.5;   // px per metre
  const gy = size * 0.66;
  const piece = (o, x, y, a = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); paintBlock(ctx, o, s, 0, 3); ctx.restore(); };
  // the tower: two wooden crates, a plank, a glass crate tipping, the gem on top
  piece({ k: 'block', mat: 'wood', w: 0.8, h: 0.8 }, X(-0.24), gy - 0.4 * s);
  piece({ k: 'block', mat: 'wood', w: 0.8, h: 0.8 }, X(-0.24) + 0.82 * s, gy - 0.4 * s);
  piece({ k: 'block', mat: 'wood', w: 1.9, h: 0.3 }, X(-0.24) + 0.41 * s, gy - 0.95 * s);
  piece({ k: 'block', mat: 'glass', w: 0.8, h: 0.8 }, X(-0.24) + 0.95 * s, gy - 1.52 * s, 0.25);
  glow(X(-0.24) + 0.1 * s, gy - 1.55 * s, 1.1 * s, 'rgba(255,120,210,.6)');
  ctx.save(); ctx.translate(X(-0.24) + 0.05 * s, gy - 1.48 * s); paintGem(ctx, 0.48 * s); ctx.restore();
  // shards
  const bits = [[0.9, -2.1, 0.5, '#e8fbff'], [1.25, -1.9, -0.7, '#a6e2ff'], [0.6, -2.35, 1.2, '#ffffff'], [1.45, -2.3, 0.2, '#a6e2ff']];
  for (const [x, y, a, col] of bits) { ctx.save(); ctx.translate(X(-0.24) + x * s, gy + y * s); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-0.1 * s, -0.06 * s); ctx.lineTo(0.12 * s, -0.02 * s); ctx.lineTo(-0.02 * s, 0.1 * s); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // the ball and its path
  const bx = X(-0.44), by = gy - 2.25 * s;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 1; i <= 5; i++) { const t = i * 0.32; ctx.beginPath(); ctx.arc(bx - t * s, by + (t * t * 0.18 + t * 0.12) * s, s * (i % 2 ? 0.055 : 0.08), 0, Math.PI * 2); ctx.fill(); }
  ctx.save(); ctx.translate(bx, by); paintShot(ctx, 'ball', 0.36 * s); ctx.restore();
  return cv.toDataURL('image/png');
}'''

with sync_playwright() as p, serve(GAME) as base:
    page = p.chromium.launch().new_page()
    page.goto(base + '/manifest.webmanifest')   # a page of the origin at its root, for the modules
    for name, size, inner in [('icon-512.png', 512, 0.78), ('icon-192.png', 192, 0.78), ('apple-touch-icon.png', 180, 0.86), ('favicon-64.png', 64, 1.0)]:
        url = page.evaluate(JS, [size, inner])
        (GAME / 'public/icons' / name).write_bytes(base64.b64decode(url.split(',', 1)[1]))
        print(name)
