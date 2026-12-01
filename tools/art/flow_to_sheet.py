"""Flow 16:9 3x2 picture -> 1536x1024 transparent pose sheet (feet 40 px above each cell bottom)."""
import sys
from PIL import Image
import numpy as np
from collections import deque
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int)
H, W, _ = a.shape
# background: near-white pixels connected to the border
bgish = (a.min(axis=2) > 232) & ((a.max(axis=2) - a.min(axis=2)) < 18)
bg = np.zeros((H, W), bool)
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if bgish[y, x]: bg[y, x] = True; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if bgish[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y+dy, x+dx
        if 0 <= ny < H and 0 <= nx < W and bgish[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True; q.append((ny, nx))
# enclosed gaps (between an arm and the body): pure white pockets of some size
pure = (a.min(axis=2) >= 246) & ~bg
seen = np.zeros((H, W), bool)
for y0, x0 in zip(*np.nonzero(pure)):
    if seen[y0, x0]:
        continue
    comp = [(y0, x0)]
    seen[y0, x0] = True
    k = 0
    while k < len(comp):
        y, x = comp[k]
        k += 1
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y+dy, x+dx
            if 0 <= ny < H and 0 <= nx < W and pure[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                comp.append((ny, nx))
    if len(comp) >= 120:
        ys, xs = zip(*comp)
        bg[list(ys), list(xs)] = True
rgba = np.dstack([a, np.where(bg, 0, 255)]).astype(np.uint8)
fig = Image.fromarray(rgba, 'RGBA')
out = Image.new('RGBA', (1536, 1024), (0, 0, 0, 0))
cw, ch = W / 3, H / 2
for r in range(2):
    for c in range(3):
        box = (int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch))
        cell = fig.crop(box)
        arr = np.array(cell)
        al = arr[..., 3] > 0
        # keep only the tallest band of rows (drops a neighbour's hair or boot tip that
        # crossed the cell line)
        rows = al.any(axis=1)
        bands, start = [], None
        for i, v in enumerate(list(rows) + [False]):
            if v and start is None:
                start = i
            if not v and start is not None:
                bands.append((start, i))
                start = None
        if bands:
            b0, b1 = max(bands, key=lambda b: b[1] - b[0])
            arr[:b0, :, 3] = 0
            arr[b1:, :, 3] = 0
            cell = Image.fromarray(arr, 'RGBA')
            al = arr[..., 3] > 0
        ys = np.where(al.any(axis=1))[0]
        foot = ys.max()
        # keep each figure's position relative to its source cell centre; feet on 472
        ox = c * 512 + 256 - cell.width // 2
        oy = r * 512 + 472 - foot
        out.alpha_composite(cell, (ox, max(r * 512, oy)))
out.save(dst)
print('saved', dst)
