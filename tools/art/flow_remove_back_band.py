"""BS06: recolours the orange band on the arm at the left of each figure (the second band Flow drew)
to the sleeve slate, so the Toll Enforcer wears one band as on his other sheets.

    python3 tools/art/flow_remove_back_band.py flow.jpg fixed.jpg [cells, e.g. 5,6]
"""
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
src, dst = sys.argv[1], sys.argv[2]
# cells (1-6) that carry the second band; all six by default
CELLS = [int(c) - 1 for c in sys.argv[3].split(',')] if len(sys.argv) > 3 else list(range(6))
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(float); H, W, _ = a.shape
r, g, b = a[..., 0], a[..., 1], a[..., 2]
band = (r > 150) & (g > 60) & (g < 135) & (b < 95) & (r - g > 60)
orangeish = (r - b > 50) & (r - g > 35) & (r < 245) & ~((r > 200) & (b > 120))
out = a.copy()
for i in CELLS:
    y0, y1 = (i // 3) * H // 2, (i // 3 + 1) * H // 2
    x0, x1 = (i % 3) * W // 3, (i % 3 + 1) * W // 3
    c = band[y0:y1, x0:x1]
    m = Image.fromarray((c * 255).astype(np.uint8), 'L').copy()
    ys, xs = np.nonzero(c)
    # components by flood fill; keep the biggest whose centre is left of the cell's middle band area
    seen = np.zeros_like(c); comps = []
    arr = np.asarray(m).copy()
    for y, x in zip(ys, xs):
        if seen[y, x]:
            continue
        mm = m.copy()
        ImageDraw.floodfill(mm, (int(x), int(y)), 128)
        comp = np.asarray(mm) == 128
        seen |= comp
        comps.append(comp)
    comps.sort(key=lambda k: -k.sum())
    pass
    big = [k for k in comps[:3] if k.sum() > 150]
    main = min(big, key=lambda k: np.nonzero(k)[1].mean())
    right = max(big, key=lambda k: np.nonzero(k)[1].mean())
    my, mx = np.nonzero(main)
    rx = np.nonzero(right)[1].min() if right is not main else 10**6
    left = main.copy()
    for k in comps:
        ky, kx = np.nonzero(k)
        if k is right or k is main or len(kx) < 5:
            continue
        if kx.mean() < rx - 10 and my.min() - 15 <= ky.mean() <= my.max() + 15 and kx.mean() <= mx.max() + 40:
            left |= k
    grow = np.asarray(Image.fromarray((left * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
    sel = grow & orangeish[y0:y1, x0:x1]
    sel |= left
    # sleeve colour: dark slate pixels near the band
    ring = np.asarray(Image.fromarray((left * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25))) > 0
    cell = a[y0:y1, x0:x1]
    sl = ring & ~grow & (cell[..., 2] > cell[..., 0]) & (cell.sum(2) < 330) & (cell.sum(2) > 120)
    sleeve = cell[sl]
    mid = np.median(sleeve, 0); lm = np.median(sleeve.sum(1))
    lum = cell[sel].sum(1); lb = np.median(cell[left].sum(1))
    out[y0:y1, x0:x1][sel] = np.clip(mid[None, :] * (lum / lb)[:, None], 0, 255)
    print(i, int(left.sum()), int(sel.sum()), mid.astype(int))
Image.fromarray(out.astype(np.uint8)).save(dst, quality=97)
