"""Flow 3x2 picture on #FF00FF -> 1536x1024 transparent sheet, figures scaled by K, feet on y=FOOT (default 471);
airborne poses keep their lift above the lowest foot of their row.

    python3 tools/art/flow_magenta_to_sheet.py flow.jpg sheet.png K [FOOT]
"""
import sys
from PIL import Image
import numpy as np
src, dst, K = sys.argv[1], sys.argv[2], float(sys.argv[3])
FOOT = int(sys.argv[4]) if len(sys.argv) > 4 else 471  # ground line in the 512 cell
a = np.asarray(Image.open(src).convert('RGB')).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
m = np.minimum(r, b) - g  # magenta strength
alpha = np.clip((150 - m) / 70, 0, 1)
ex = np.clip(m, 0, None)
r2 = np.clip(r - ex * (1 - alpha * 0) , 0, 255); b2 = np.clip(b - ex, 0, 255)
rgba = np.dstack([r2, g, b2, alpha * 255]).astype(np.uint8)
img = Image.fromarray(rgba, 'RGBA')
H, W = alpha.shape
sheet = Image.new('RGBA', (1536, 1024), (0, 0, 0, 0))
placed = []
for i in range(6):
    c, rr = i % 3, i // 3
    box = (round(c * W / 3), round(rr * H / 2), round((c + 1) * W / 3), round((rr + 1) * H / 2))
    cell = img.crop(box)
    al = np.asarray(cell)[..., 3]
    cell = Image.fromarray(np.dstack([np.asarray(cell)[..., :3], np.where(al > 40, al, 0)]).astype(np.uint8), 'RGBA')
    # Keep the figure (the component through the cell's middle) and drop stray bits of a
    # neighbour's pole or boot that crossed the cell line.
    from PIL import ImageDraw, ImageFilter
    mask = Image.fromarray(((np.asarray(cell)[..., 3] > 40) * 1).astype(np.uint8), 'L').copy()
    mw, mh = mask.size
    arr = np.asarray(mask)
    ys, xs = np.nonzero(arr)
    cx, cy = mw / 2, mh * 0.6
    j = int(np.argmin((xs - cx) ** 2 + (ys - cy) ** 2))
    ImageDraw.floodfill(mask, (int(xs[j]), int(ys[j])), 2)
    keep = Image.fromarray(((np.asarray(mask) == 2) * 255).astype(np.uint8), 'L').filter(ImageFilter.MaxFilter(5))
    ca = np.asarray(cell).copy()
    ca[..., 3] = np.where(np.asarray(keep) > 0, ca[..., 3], 0)
    cell = Image.fromarray(ca, 'RGBA')
    bb = cell.getbbox()
    if not bb:
        continue
    p = cell.crop(bb)
    p = p.resize((round(p.width * K), round(p.height * K)), Image.Resampling.LANCZOS)
    k = min(1.0, 488 / p.width, (FOOT - 8) / p.height)
    if k < 1:
        p = p.resize((round(p.width * k), round(p.height * k)), Image.Resampling.LANCZOS)
        print('cell', i + 1, 'shrunk', round(k, 3))
    placed.append((c, rr, p, bb[3], K * k))
# Airborne poses keep their height above the row's ground line (the lowest foot in that row).
ground = {rr: max(b for (_, r2, _, b, _) in placed if r2 == rr) for (_, rr, _, _, _) in placed}
for c, rr, p, bottom, kk in placed:
    lift = round((ground[rr] - bottom) * kk)
    sheet.alpha_composite(p, (c * 512 + (512 - p.width) // 2, max(0, rr * 512 + FOOT - lift - p.height)))
sheet.save(dst)
