#!/usr/bin/env python3
"""M41b follow-up (Guo 2026-12-30): the Random Operations briefing shows the generated place and
the operation's enemies, so players recognise both before Start or Generate again.

Usage (from the repository root):  python3 tools/art/ops_previews.py

  * places: each operation profile's place is composed from the approved backdrop layers its
    arena draws in the game (tools/art/ops_places.json): far, middle and floor, no foreground,
    at the game's own geometry (arenaView.ts: 1920 x 1080, floor from y 620, middle layer on
    y 660, tiled layers repeat), then scaled to 768 x 432 ->
    apps/game/public/art/shell/ro-place-<place>.webp.
  * units: every kit the generator may draw gets a still from the first cell of its standing sheet
    (idle-run, idle-walk, idle, walk, run, else its first sheet), cropped to the figure ->
    apps/game/public/art/shell/ro-unit-<art>.webp (at most 160 px tall).
  * targets (M41c): each Safeguard target gets a still of its first condition (Secure or Stable)
    from its own sheet, cropped to the figure -> apps/game/public/art/shell/ro-target-<id>.webp
    (at most 200 px tall). `python3 tools/art/ops_previews.py targets` makes only these.

Only approved art already in the manifest is used. Requires Pillow and PyYAML.
"""
import json
import pathlib

import yaml
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
PUB = ROOT / 'apps/game/public'
OUT = PUB / 'art/shell'
M = json.loads((ROOT / 'packages/platform/src/assets/manifest.json').read_text())['assets']
OPS = yaml.safe_load((ROOT / 'packages/data/operations/operations.yaml').read_text())
VIEW_W, VIEW_H, FLOOR_TOP = 1920, 1080, 620
MID_BASE = FLOOR_TOP + 40
# The backdrop area each profile's arena really draws (tests/media/m41b-previews.test.ts keeps it).
PLACES = json.loads((ROOT / 'tools/art/ops_places.json').read_text())


def layer(canvas, key, y, h, scale):
    meta = M.get(key)
    if not meta:
        return
    lay = meta['layer']
    img = Image.open(PUB / meta['url']).convert('RGBA')
    if lay['tiled']:
        s = scale
        tile = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
        band = Image.new('RGBA', (VIEW_W, h))
        x = 0
        while x < VIEW_W:
            band.alpha_composite(tile.crop((0, 0, min(tile.width, VIEW_W - x), min(tile.height, h))), (x, 0))
            x += tile.width
        canvas.alpha_composite(band, (0, y))
        return
    s = max(scale, VIEW_W / lay['w'])
    big = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    big = big.crop((0, 0, min(big.width, VIEW_W), min(big.height, h)))
    canvas.alpha_composite(big, (0, y))


def place(p):
    area = PLACES[p]['area']
    canvas = Image.new('RGBA', (VIEW_W, VIEW_H), (27, 29, 34, 255))
    far = M.get(f'bg.{area}.far')
    if far:
        layer(canvas, f'bg.{area}.far', 0, VIEW_H, VIEW_H / far['layer']['h'])
    mid = M.get(f'bg.{area}.mid')
    if mid:
        ml = mid['layer']
        s = 1.15 if ml['tiled'] else max(1.15, VIEW_W / ml['w'])
        layer(canvas, f'bg.{area}.mid', round(MID_BASE - ml['bottom'] * s), VIEW_H, s)
    layer(canvas, f'bg.{area}.floor', FLOOR_TOP, VIEW_H - FLOOR_TOP, 0.55)
    out = canvas.convert('RGB').resize((768, 432), Image.LANCZOS)
    out.save(OUT / f'ro-place-{p.replace(".", "-")}.webp', quality=82, method=6)


def art_of(kit):
    f = ROOT / 'packages/data/enemies' / f'{kit}.yaml'
    if f.exists():
        art = yaml.safe_load(f.read_text()).get('art')
        if art:
            return art
    for f in (ROOT / 'packages/data/enemies').glob('*.yaml'):
        d = yaml.safe_load(f.read_text())
        if d.get('id') == kit:
            return d.get('art') or kit
    return kit


def unit(art):
    for sheet in ('idle-run', 'idle-walk', 'idle', 'walk', 'run'):
        meta = M.get(f'enemy.{art}.sheet.{sheet}')
        if meta:
            break
    else:
        keys = sorted(k for k in M if k.startswith(f'enemy.{art}.sheet.'))
        if not keys:
            return False
        meta = M[keys[0]]
    sh = meta['sheet']
    cell = sh['cell']
    cw = sh.get('cellW', cell)
    ch = sh.get('cellH', cell)
    c = sh['cells'][0]
    img = Image.open(PUB / meta['url']).convert('RGBA')
    fig = img.crop((c['x0'], c.get('y0', 0), c['x1'], min(ch, c['foot'] + 4)))
    bbox = fig.getbbox()
    if bbox:
        fig = fig.crop(bbox)
    if fig.height > 160:
        fig = fig.resize((max(1, round(fig.width * 160 / fig.height)), 160), Image.LANCZOS)
    fig.save(OUT / f'ro-unit-{art}.webp', quality=85, method=6)
    return True


def target(t):
    meta = M[t['art']]
    sh = meta['sheet']
    cell = t.get('cell', 0)
    side = sh['cell']
    cw = sh.get('cellW', side)
    ch = sh.get('cellH', side)
    c = sh['cells'][cell]
    col, row = cell % sh['cols'], cell // sh['cols']
    img = Image.open(PUB / meta['url']).convert('RGBA')
    ox, oy = col * cw, row * ch
    fig = img.crop((ox + c['x0'], oy + c.get('y0', 0), ox + c['x1'], oy + min(ch, c['foot'] + 4)))
    bbox = fig.getbbox()
    if bbox:
        fig = fig.crop(bbox)
    if fig.height > 200:
        fig = fig.resize((max(1, round(fig.width * 200 / fig.height)), 200), Image.LANCZOS)
    fig.save(OUT / f"ro-target-{t['id'].split('.', 1)[1]}.webp", quality=85, method=6)


def main():
    import sys
    if sys.argv[1:] == ['targets']:
        for t in OPS['targets']:
            target(t)
        print(f"{len(OPS['targets'])} targets")
        return
    for a in OPS['arenas']:
        place(a['place'])
    arts = sorted({art_of(e['kit']) for e in OPS['enemies'] if e.get('exclude') in (None, 'mounted') and e.get('origin')})
    missing = [a for a in arts if not unit(a)]
    for t in OPS['targets']:
        target(t)
    print(f"{len(OPS['arenas'])} places, {len(arts) - len(missing)} units, {len(OPS['targets'])} targets; no sheet: {missing}")


if __name__ == '__main__':
    main()
