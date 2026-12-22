#!/usr/bin/env python3
"""M35a: imports the approved Academy art and media (plan
docs/superpowers/plans/2026-12-14-m35a-academy-frame.md, decisions 6 to 9; Phase A scale check).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_academy.py ../pictures/FightForPeace [--only=partner,recruit,liang,yard,stills,f01,shell] [--lineup=out.png]

What it does (the approved "Use" files of APPROVED_VARIANTS.md, Academy: the partner's
IDLE-WALK and EXIT are v2, Master Liang's TEACH is v2, the yard's FG is v2, AC-W01's start
picture is v2):
  * partner: the Sparring Partner (`npcs/NPC-AC-PARTNER-{IDLE-WALK,ATTACK,REACT,EXIT,FLEE}`) as
    `enemy.sparring.sheet.<key>` (3 x 2), one scale for every sheet, fitted from idle cell 0 to
    Mountain's idle (296 px drawn).
  * recruit: the Pressed Recruit keeps his own sheets under his own key: every
    `enemy.trainer.sheet.*` entry is copied to `enemy.recruit.sheet.*` (same pictures) until the
    `trainer` key is removed.
  * liang: Master Liang (`npc.ac-liang.teach`, `npc.ac-liang.walk`, 3 x 2 at 75 %): his teaching
    sheet from cell 0 to 0.97 x 296 px (an old man, a little shorter than young Liang Zhen); his
    walk at the teaching sheet's scale unless it stands more than 3 % off, then fitted to it.
  * yard: the training yard's layers (`environments/academy/ENV-AC-YARD-*`) as
    `bg.academy.yard.{far,mid,floor,fg}` (single images: no seamless copies were made).
  * stills: *The Yard Opens* (AC-W01) and *Two Paths* (AC-W02) start and end pictures as
    `story.academy.w01`, `-end`, `story.academy.w02`, `-end`.
  * f01: the AC-F01 empty-yard loop (`cine.academy.title-loop`, seamless at approval, with its
    morning sound) and its start still (`story.academy.f01-start`, art/shell/ac-f01-start.webp).
  * shell: Master Liang's portrait and expressions, the course, state and phase icons, the
    achievement sheet and the Museum render of his record -> art/shell/*.webp.

--lineup writes the Phase A line-up picture at draw scale: Mountain, the Pressed Recruit (who
keeps his own size), the Sparring Partner (every sheet's standing cell) and Master Liang
(teaching and walking), with a 296 px guide line.

The two music files are built by tools/audio/build_academy_score.py. Other manifest entries
are kept. Record fixes in size_fixes.py (applied last). Requires Pillow and ffmpeg.
"""

from __future__ import annotations

import copy
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheets, layers)
import import_stage2  # noqa: E402  (grids, stills, provenance)

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
PUBLIC = ROOT / "apps/game/public"

MOUNTAIN_IDLE = 296
LIANG_TALL = round(0.97 * MOUNTAIN_IDLE)
# (manifest key suffix, file, the standing cell the line-up shows).
PARTNER = [
    ("idle-walk", "NPC-AC-PARTNER-IDLE-WALK_v2.png", 0),
    ("attack", "NPC-AC-PARTNER-ATTACK.png", 0),
    ("react", "NPC-AC-PARTNER-REACT.png", 0),
    ("exit", "NPC-AC-PARTNER-EXIT_v2.png", 0),
    ("flee", "NPC-AC-PARTNER-FLEE.png", 3),
]
LIANG = [("teach", "NPC-AC-LIANG-TEACH_v2.png"), ("walk", "NPC-AC-LIANG-WALK.png")]
LAYERS = {"far": "ENV-AC-YARD-FAR.png", "mid": "ENV-AC-YARD-MID.png", "floor": "ENV-AC-YARD-FLOOR.png", "fg": "ENV-AC-YARD-FG_v2.png"}
STILLS = {
    "w01": "AC-W01-the-yard-opens-start-v2.png",
    "w01-end": "AC-W01-the-yard-opens-end-v1.png",
    "w02": "AC-W02-two-paths-start-v1.png",
    "w02-end": "AC-W02-two-paths-end-v1.png",
}
F01 = ("AC-F01-training-yard-title-loop-v1.mp4", "AC-F01-training-yard-title-loop-start-v1.png")
# (source, output name, width, quality).
SHELL = [
    ("npcs/NPC-AC-LIANG-PORTRAIT.png", "portrait-ac-liang", 384, 88),
    ("npcs/NPC-AC-LIANG-EXPRESSIONS.png", "expressions-ac-liang", 768, 88),
    ("ui/UI-AC-ICONS-COURSES.png", "icons-ac-courses", 768, 88),
    ("ui/UI-AC-ICONS-STATES.png", "icons-ac-states", 768, 88),
    ("ui/UI-AC-ICONS-PHASES.png", "icons-ac-phases", 768, 88),
    ("ui/UI-AC-ACH.png", "icons-ach-ac", 512, 88),
    ("npcs/NPC-AC-LIANG-PORTRAIT.png", "artifact-academy-master-liang", 512, 88),
]


def height(entry: dict, cell: int) -> int:
    c = entry["sheet"]["cells"][cell] or next(x for x in entry["sheet"]["cells"] if x)
    return int(c["foot"]) - int(c["y0"])


def fit(entry: dict, cell: int, target: float) -> float:
    return round(target / max(1, height(entry, cell)), 3)


def import_partner(base: Path, assets: dict, missing: list[str]) -> None:
    prov = import_stage2.provenance
    scale: float | None = None
    for key, name, _ in PARTNER:
        rel = f"npcs/{name}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, f"sparring-{key}")
        if scale is None:
            scale = fit(e, 0, MOUNTAIN_IDLE)
            print(f"enemy.sparring: scale {scale} (idle cell 0 -> {MOUNTAIN_IDLE} px)")
        e["sheet"]["scale"] = scale
        assets[f"enemy.sparring.sheet.{key}"] = prov(e, rel)


def import_recruit(assets: dict) -> None:
    for key in [k for k in assets if k.startswith("enemy.trainer.sheet.")]:
        twin = "enemy.recruit." + key[len("enemy.trainer.") :]
        assets[twin] = copy.deepcopy(assets[key])
        print(f"{twin} <- {key}")


def import_liang(base: Path, assets: dict, missing: list[str]) -> None:
    prov = import_stage2.provenance
    teach: dict | None = None
    for key, name in LIANG:
        rel = f"npcs/{name}"
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, f"npc-ac-liang-{key}", 3, 2, False, clear=16)
        if teach is None:
            e["sheet"]["scale"] = fit(e, 0, LIANG_TALL)
            teach = e
            print(f"npc.ac-liang.teach: scale {e['sheet']['scale']} (cell 0 -> {LIANG_TALL} px)")
        else:
            s = teach["sheet"]["scale"]
            ratio = height(e, 0) * s / (height(teach, 0) * s)
            e["sheet"]["scale"] = s if abs(ratio - 1) <= 0.03 else fit(e, 0, height(teach, 0) * s)
            print(f"npc.ac-liang.{key}: {ratio:.3f} x teach at its scale -> scale {e['sheet']['scale']}")
        assets[f"npc.ac-liang.{key}"] = prov(e, rel, edits="75 %")


def import_yard(base: Path, assets: dict, missing: list[str]) -> None:
    prov = import_stage2.provenance
    folder = "environments/academy"
    for layer, name in LAYERS.items():
        p = base / folder / name
        if not p.exists():
            missing.append(f"{folder}/{name}")
            continue
        entry = import_art.convert_layer(p, f"bg-ac-yard-{layer}", False)
        assets[f"bg.academy.yard.{layer}"] = prov(entry, f"{folder}/{name}")
        print(f"bg.academy.yard.{layer}")


def import_stills(base: Path, assets: dict, missing: list[str]) -> None:
    prov = import_stage2.provenance
    story = base / "story/academy"
    for code, name in STILLS.items():
        if not (story / name).exists():
            missing.append(name)
            continue
        assets[f"story.academy.{code}"] = prov(
            {"url": import_stage2.still(story / name, f"ac-{code}")}, f"story/academy/{name}"
        )


def import_f01(base: Path, assets: dict, missing: list[str]) -> None:
    import import_stage5_media  # noqa: PLC0415  (title_clip)

    prov = import_stage2.provenance
    story = base / "story/academy"
    clip, still = story / F01[0], story / F01[1]
    if not (clip.exists() and still.exists()):
        missing.append(F01[0])
        return
    assets["cine.academy.title-loop"] = prov(
        {"url": "media/cine/ac-f01-loop.mp4", "video": import_stage5_media.title_clip(clip, "ac-f01-loop")},
        f"story/academy/{clip.name}",
        tool="Google Flow (Veo)",
        edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
    )
    assets["story.academy.f01-start"] = prov(
        {"url": import_stage2.still(still, "ac-f01-start")}, f"story/academy/{still.name}"
    )


def import_shell(base: Path, assets: dict, missing: list[str]) -> None:
    out = PUBLIC / "art/shell"
    for rel, name, width, quality in SHELL:
        src = base / rel
        if not src.exists():
            missing.append(rel)
            continue
        im = Image.open(src)
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        im.save(out / f"{name}.webp", "WEBP", quality=quality, method=6)
        print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")


def drawn(assets: dict, key: str, cell: int = 0) -> Image.Image:
    """One cell of a sheet cropped to its figure, at draw scale."""
    e = assets[key]
    s = e["sheet"]
    img = Image.open(PUBLIC / e["url"]).convert("RGBA")
    cw = s.get("w", s["cell"])
    c = s["cells"][cell]
    col, row = cell % s["cols"], cell // s["cols"]
    box = (col * cw + c["x0"], row * s["cell"] + c["y0"], col * cw + c["x1"], row * s["cell"] + c["foot"])
    fig = img.crop(box)
    k = s.get("scale") or 1
    return fig.resize((max(1, round(fig.width * k)), max(1, round(fig.height * k))), Image.Resampling.LANCZOS)


def lineup(assets: dict, out: Path) -> None:
    cast: list[tuple[str, str, int]] = [
        ("Mountain", "hero.mountain.sheet.idle", 0),
        ("Recruit", "enemy.recruit.sheet.idle-walk", 0),
        *((f"Partner {k}", f"enemy.sparring.sheet.{k}", c) for k, _, c in PARTNER),
        ("Liang teach", "npc.ac-liang.teach", 0),
        ("Liang walk", "npc.ac-liang.walk", 0),
    ]
    figs = [(n, drawn(assets, k, c)) for n, k, c in cast if k in assets]
    pad = 24
    floor_y = 40 + max(f.height for _, f in figs)
    w = sum(f.width for _, f in figs) + pad * (len(figs) + 1)
    img = Image.new("RGB", (w, floor_y + 60), (236, 232, 222))
    d = ImageDraw.Draw(img)
    d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
    d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
    d.text((6, floor_y - MOUNTAIN_IDLE - 14), "296 px (Mountain idle)", fill=(200, 80, 60))
    x = pad
    for n, f in figs:
        img.paste(f, (x, floor_y - f.height), f)
        d.text((x, floor_y + 8), f"{n} {f.height}px", fill=(30, 30, 30))
        x += f.width + pad
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    print(f"line-up: {out}")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    only = None
    out_lineup: Path | None = None
    for a in sys.argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
        if a.startswith("--lineup="):
            out_lineup = Path(a.split("=", 1)[1])
    want = lambda part: only is None or part in only  # noqa: E731
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing: list[str] = []
    if want("partner"):
        import_partner(base, assets, missing)
    if want("recruit"):
        import_recruit(assets)
    if want("liang"):
        import_liang(base, assets, missing)
    if want("yard"):
        import_yard(base, assets, missing)
    if want("stills"):
        import_stills(base, assets, missing)
    if want("f01"):
        import_f01(base, assets, missing)
    if want("shell"):
        import_shell(base, assets, missing)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    if out_lineup:
        lineup(manifest["assets"], out_lineup)
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
