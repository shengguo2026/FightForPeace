#!/usr/bin/env python3
"""Recolour the light rim left round cut-out environment pictures (props, machines, backdrop layers).

Guo 2026-12-27: the M37 (The Vanishing Survey) props and machines and the Stage 6 and Medicine Road
props, machines and backdrop mid/foreground layers keep a light rim where the white or light background they
were cut from was keyed away. Over a darker floor it reads as a white border.

Unlike the M38b founder sheets (`import_roadbetween_heroes.defringe`, a solid one-pixel ring
round a dark outline), these rims are one to two pixels wide, often half transparent, and the
Stage 6 art has no dark outline and does have genuinely white objects (chargers, railings).
So nothing is cut away: every pixel within EDGE px of the transparent area (or in a small light
patch reaching into that rim, an unkeyed corner) that is light, low in colour and clearly
lighter than the picture next to it takes the colour of the nearest other pixel instead. Alpha is kept, so the silhouettes, cell boxes and the manifest's sheet
data do not change; a white object stays white because its inside is white too.

Usage: python3 tools/art/defringe_env.py [--check] [name.webp ...]
With no names it treats the TARGETS below. --check only reports what would change.
Run `npx prettier --write packages/platform/src/assets/manifest.json` afterwards.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
ART = REPO / "apps/game/public/art"
MANIFEST = REPO / "packages/platform/src/assets/manifest.json"

# Same encoder settings as import_art.convert (sheets) and import_art.convert_layer (backdrops).
SHEET_Q, SHEET_AQ = 88, 90
LAYER_Q, LAYER_AQ = 80, 85

EDGE = 3  # rim width in px, counted from the transparent area
LIGHT = 150  # darkest channel at least this light ...
GREY = 64  # ... and brightest minus darkest channel below this (low in colour)
LIFT = 25  # ... and at least this much lighter than the colour just inside
BLOB = 80  # light patches up to this size that reach into the rim count as rim too
SPREAD = 5  # px a reference colour may travel

M37 = [
    "prop-vs-branch", "prop-vs-break-a", "prop-vs-break-b", "prop-vs-cableway", "prop-vs-cases",
    "prop-vs-decoys-b", "prop-vs-depot", "prop-vs-food", "prop-vs-market", "prop-vs-tools",
    "prop-vs-wear-b", "prop-vs-yard", "vs-cart-states", "vs-crane", "vs-lift",
]
S6_AREAS = ["apron", "bridge", "concourse", "district", "perimeter", "robotbay", "serviceroad", "solar", "terminal"]
S6 = [
    # The service road's foreground is pale pampas grass with no rim of its own: left alone.
    *(f"bg-s6-{a}-{layer}" for a in S6_AREAS for layer in ("mid", "fg") if (a, layer) != ("serviceroad", "fg")),
    "prop-s6-bikes", "prop-s6-breaka", "prop-s6-breakb", "prop-s6-breakb-pairs", "prop-s6-bridge",
    "prop-s6-cargo", "prop-s6-district", "prop-s6-food", "prop-s6-logistics",
    "prop-s6-robotbay", "prop-s6-solar", "prop-s6-terminal", "prop-s6-throwables",
    "vehicle-s6-cart-states", "vehicle-s6-civic-drive", "vehicle-s6-extract-states", "vehicle-s6-response-drive",
]
MR_AREAS = ["beacon", "clinic", "footpath", "switchbacks", "tunnel", "turnout", "viaduct", "yard"]
MR = [
    # The turnout's foreground is thin pale grass, and the food sheet's steam fades into the bowls:
    # both lose real colour to the recolouring, so they are left alone.
    *(f"bg-mr-{a}-{layer}" for a in MR_AREAS for layer in ("mid", "fg") if (a, layer) != ("turnout", "fg")),
    "prop-mr-barriers", "prop-mr-branch", "prop-mr-cases", "prop-mr-clinic",
    "prop-mr-forest", "prop-mr-tunnel", "prop-mr-viaduct", "prop-mr-yard",
    "vehicle-mr-bikes", "vehicle-mr-clinic-truck-rear", "vehicle-mr-clinic-truck-states",
]
# M38c (The Road Between props, the truck's states and the seed crate, checklist item 28): run
# by tools/art/import_roadbetween_m38c.py on every import.
RB = [
    "prop-rb-branch", "prop-rb-break", "prop-rb-camp", "prop-rb-crate", "prop-rb-food",
    "prop-rb-pass", "rb-truck-states",
]
# M39c (Guo 2026-12-28, Stage 7): the crew, Forum security, witnesses, Tomas, Silas, Wenshou, the
# props, vehicles, backdrop mid and foreground layers, the heroes' cargo bike sheets and the
# courier's bike sheets, all cut from Google Flow white backgrounds. Written by
# tools/art/stage7_targets.txt (one name per line), made from the M39 imports.
S7 = [n for n in (REPO / "tools/art/stage7_targets.txt").read_text(encoding="utf-8").split() if n]
# The bikes' white racks and mudguards are one to two pixels thin: only their outermost pixel is
# treated (a three-pixel rim turned the rack's top rail dark).
EDGE_BY_NAME = {n: 1 for n in S7 if "cbike" in n or n.startswith(("vehicle-", "credcourier-ride", "credcourier-transfer"))}
# M41c playtest (Guo 2026-12-30): the baton and tire-iron walk sheets of Mountain, Fire, River and
# Wind (both outfits) and three Mountain sheets kept a light rim (a white border while walking with
# the Short Control Baton). Found by measuring every hero sheet's light edge pixels: these had 26 to
# 39 %, every other hero sheet 10 % or less (light clothes).
HEROES = [
    "fire-base-baton-walk",
    "fire-base-tireiron-walk",
    "fire-baton-walk",
    "fire-tireiron-walk",
    "mountain-base-baton-walk",
    "mountain-base-tireiron-walk",
    "mountain-baton-walk",
    "mountain-cudgel",
    "mountain-hook-rescue",
    "mountain-tireiron-walk",
    "mountain-utilhook",
    "river-base-baton-walk",
    "river-base-tireiron-walk",
    "river-baton-walk",
    "river-tireiron-walk",
    "wind-base-baton-walk",
    "wind-base-tireiron-walk",
    "wind-baton-walk",
    "wind-tireiron-walk",
]
# The VFX sheets (sparks, dust, flashes) are left alone: their light edges are the effect.
TARGETS = M37 + S6 + MR + RB + S7 + HEROES
NOTE = "light cut-out rim recoloured by Claude (defringe_env)"


def _shift(m: np.ndarray, dy: int, dx: int, fill) -> np.ndarray:
    out = np.full_like(m, fill)
    h, w = m.shape[:2]
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = m[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def _erode(m: np.ndarray) -> np.ndarray:
    return m & _shift(m, 1, 0, False) & _shift(m, -1, 0, False) & _shift(m, 0, 1, False) & _shift(m, 0, -1, False)


def _small_blobs(cand: np.ndarray, seed: np.ndarray, limit: int) -> np.ndarray:
    """The 4-connected parts of `cand` that touch `seed` and have at most `limit` pixels."""
    h, w = cand.shape
    big = h * w + 1
    lab = np.where(cand, np.arange(h * w).reshape(h, w), big)
    for _ in range(64):
        m = lab
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            m = np.minimum(m, np.where(cand, _shift(lab, dy, dx, big), big))
        if (m == lab).all():
            break
        lab = m
    ids = lab[cand]
    size = np.bincount(ids, minlength=h * w + 1)
    touch = np.bincount(lab[cand & seed], minlength=h * w + 1) > 0
    keep = (size <= limit) & touch
    return cand & keep[np.minimum(lab, h * w)]


def clean(a: np.ndarray, edge: int | None = None) -> tuple[np.ndarray, int]:
    """`a` (RGBA uint8) with its light rim recoloured, and the number of pixels changed."""
    op = a[..., 3] > 0
    if op.all():
        return a, 0
    rgb = a[..., :3].astype(np.int32)
    lo, hi = rgb.min(axis=2), rgb.max(axis=2)
    inner = op.copy()
    for _ in range(EDGE if edge is None else edge):
        inner = _erode(inner)
    rim = op & ~inner
    light = op & (lo >= LIGHT) & ((hi - lo) < GREY)
    # Light pixels in the rim, and small light patches that reach into it (unkeyed corners).
    cand = (rim & light) | _small_blobs(light & inner, _shift(rim, 1, 0, False) | _shift(rim, -1, 0, False)
                                        | _shift(rim, 0, 1, False) | _shift(rim, 0, -1, False), BLOB)
    # Reference colour: the nearest pixel that is not a candidate, spread one pixel per step.
    known = op & ~cand
    ref = np.where(known[..., None], rgb, 0)
    for _ in range(SPREAD):
        acc = np.zeros_like(ref)
        cnt = np.zeros(known.shape, np.int32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            k = _shift(known, dy, dx, False)
            acc += np.where(k[..., None], _shift(ref, dy, dx, 0), 0)
            cnt += k
        new = ~known & (cnt > 0) & op
        if not new.any():
            break
        ref[new] = acc[new] // cnt[new][:, None]
        known |= new
    fringe = cand & known & (lo - ref.min(axis=2) >= LIFT)
    out = a.copy()
    out[..., :3][fringe] = ref[fringe].astype(np.uint8)
    return out, int(fringe.sum())


def main() -> None:
    args = sys.argv[1:]
    check = "--check" in args
    names = [n.removesuffix(".webp") for n in args if n != "--check"] or TARGETS
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    by_url = {v.get("url"): v for v in manifest["assets"].values()}
    for name in names:
        path = ART / f"{name}.webp"
        a = np.asarray(Image.open(path).convert("RGBA"))
        out, n = clean(a, EDGE_BY_NAME.get(name))
        print(f"{name}: {n} rim px recoloured")
        if check or n == 0:
            continue
        img = Image.fromarray(out, "RGBA")
        if name.startswith("bg-"):
            img.save(path, "WEBP", quality=LAYER_Q, alpha_quality=LAYER_AQ, method=6, exact=True)
        else:
            img.save(path, "WEBP", quality=SHEET_Q, alpha_quality=SHEET_AQ, method=6)
        entry = by_url.get(f"art/{name}.webp")
        prov = entry.get("provenance") if entry else None
        if prov is not None and NOTE not in prov.get("edits", ""):
            prov["edits"] = f"{prov['edits']}; {NOTE}" if prov.get("edits") else NOTE
    if not check:
        MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
