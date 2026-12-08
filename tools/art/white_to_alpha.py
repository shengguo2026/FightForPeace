#!/usr/bin/env python3
"""White-background sheet -> transparent sheet, figures left where they are (2026-12-08).

Codex could not deliver clean alpha (semi-transparent glow, M32c follow-up), so the
historical-hero weapon sheets were drawn on plain white (`<name>_white.png`). This removes
the white that touches the border, the larger enclosed white gaps (between an arm and the
body) and the light anti-aliased fringe next to the removed white, and writes an RGBA PNG
of the same size. Placement and scale are the importer's job (import_art.convert reads
each cell's figure box; size_fixes.py holds the measured draw scales).

Usage: python3 tools/art/white_to_alpha.py <src_white.png> <dst.png> [--keep-white]
(--keep-white: skip the enclosed-gap step for figures in white clothing.)
"""
import sys
from collections import deque

import numpy as np
from PIL import Image


def cut(src: str, dst: str, keep_white: bool = False) -> None:
    a = np.asarray(Image.open(src).convert("RGB")).astype(int)
    H, W, _ = a.shape
    lo, hi = a.min(axis=2), a.max(axis=2)
    bgish = (lo > 232) & ((hi - lo) < 18)
    bg = np.zeros((H, W), bool)
    q: deque = deque()
    for x in range(W):
        for y in (0, H - 1):
            if bgish[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if bgish[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and bgish[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    if not keep_white:
        pure = (lo >= 246) & ~bg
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
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < H and 0 <= nx < W and pure[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        comp.append((ny, nx))
            if len(comp) >= 120:
                ys, xs = zip(*comp)
                bg[list(ys), list(xs)] = True
    # light fringe: near-white, low-chroma pixels touching the removed background
    near = np.zeros_like(bg)
    near[1:, :] |= bg[:-1, :]
    near[:-1, :] |= bg[1:, :]
    near[:, 1:] |= bg[:, :-1]
    near[:, :-1] |= bg[:, 1:]
    fringe = near & ~bg & (lo > 205) & ((hi - lo) < 24)
    bg |= fringe
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), "RGBA").save(dst)


if __name__ == "__main__":
    args = [x for x in sys.argv[1:] if not x.startswith("--")]
    if len(args) != 2:
        raise SystemExit(__doc__)
    cut(args[0], args[1], "--keep-white" in sys.argv)
    print("saved", args[1])
