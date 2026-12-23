"""Guo 2026-12-23 (M36e): standing pictures for the two Stage 6 technicians.

The solar technician and the robot technician have only approved walk sheets, so while they
sheltered they held a walk cell mid-stride. Their standing figures come from the approved cast
sheet (`npcs/NPC-S6-CAST.png`, #004, the third and fourth figures): cut from the light grey
background, fitted to the walk sheets' height, their colours matched to the walk sheet's
(mean and spread per channel, lesson AM5), feet on the walk sheets' ground line.

Usage: python3 tools/art/s6_tech_idle.py <pictures checkout>/FightForPeace
Writes art/npc-s6-tech{a,b}-idle.webp and their manifest entries (`npc.s6-tech{a,b}.idle`).
"""

from __future__ import annotations

import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SOURCE = "npcs/NPC-S6-CAST.png"
# Figure boxes on the 1344x756 cast sheet (above the floor line).
BOXES = {"techa": (478, 70, 668, 694), "techb": (690, 110, 870, 694)}
BG = np.array([237, 237, 237])


def cut(src: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    im = np.array(src.crop(box)).astype(int)
    h, w, _ = im.shape
    near = np.abs(im - BG).max(2) < 14
    out = np.zeros((h, w), bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not out[y, x]:
                out[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not out[y, x]:
                out[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True
                q.append((ny, nx))
    # The gaps between the legs (enclosed background below the waist).
    lab, n = ndimage.label(near & ~out)
    for i in range(1, n + 1):
        ys = np.where(lab == i)[0]
        if len(ys) > 120 and ys.min() > h * 0.55:
            out[lab == i] = True
    out = ndimage.binary_dilation(out, iterations=1)
    rgba = np.dstack([im.astype(np.uint8), np.where(out, 0, 255).astype(np.uint8)])
    img = Image.fromarray(rgba, "RGBA")
    return img.crop(img.getbbox())


def main() -> None:
    pictures = Path(sys.argv[1])
    src = Image.open(pictures / SOURCE).convert("RGB")
    manifest = json.loads(MANIFEST.read_text())
    assets = manifest["assets"]
    for who, box in BOXES.items():
        walk = assets[f"npc.s6-{who}.walk"]["sheet"]
        height = round(sum(c["foot"] - c["y0"] for c in walk["cells"]) / len(walk["cells"]))
        fig = cut(src, box)
        fig = fig.resize((round(fig.width * height / fig.height), height), Image.LANCZOS)
        w_img = np.array(
            Image.open(PUBLIC / f"art/npc-s6-{who}-walk.webp").convert("RGBA")
        ).astype(float)
        f = np.array(fig).astype(float)
        wm = w_img[..., 3] > 200
        fm = f[..., 3] > 0
        for ch in range(3):
            a = f[..., ch][f[..., 3] > 200]
            b = w_img[..., ch][wm]
            f[..., ch] = np.where(fm, (f[..., ch] - a.mean()) / a.std() * b.std() + b.mean(), 0)
        f[..., 3] = np.where(f[..., 3] > 127, 255, 0)
        fig = Image.fromarray(np.clip(f, 0, 255).astype(np.uint8), "RGBA")
        cell = Image.new("RGBA", (384, 384), (0, 0, 0, 0))
        ground = walk["ground"]
        cell.alpha_composite(fig, (192 - fig.width // 2, ground - height))
        name = f"npc-s6-{who}-idle"
        cell.save(PUBLIC / f"art/{name}.webp", "WEBP", quality=90)
        x0, y0, x1, _ = cell.getbbox()
        assets[f"npc.s6-{who}.idle"] = {
            "url": f"art/{name}.webp",
            "sheet": {
                "cols": 1,
                "rows": 1,
                "cell": 384,
                "ground": ground,
                "cells": [{"x0": x0, "y0": y0, "x1": x1, "foot": ground}],
                "scale": walk.get("scale", 1),
            },
            "provenance": {
                "source": SOURCE,
                "tool": "Google Flow (cast sheet)",
                "edits": "figure cut from the cast sheet, fitted to the walk sheet's height, colours matched to the walk sheet",
            },
        }
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
