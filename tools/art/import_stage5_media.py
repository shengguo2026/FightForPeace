#!/usr/bin/env python3
"""M32c: imports the approved Stage 5 story media and shell art.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage5_media.py ../pictures/FightForPeace [--only=clips,stills,shell]

What it does (APPROVED_VARIANTS.md "Use" files only; every Stage 5 picture is v1):
  * clips: the F01 warning-gate title loop (people-free, picture by Claude from stills, sound
    made by Guo) -> 960 px MP4 (H.264, fast start) **with its sound** (AAC 96 kbit/s),
    `cine.stage5.title-loop`. Every scene with people is a still sequence of its approved
    start and end pictures (campaign decision 5). P03 stays a still pair (the clip was
    skipped by Guo on 2026-12-06).
  * stills: each scene's start and end pictures (`story.stage5.<code>` and
    `story.stage5.<code>-end`), the four single Month-of-Reckoning pictures, the two branch
    inserts, the four contradictions, the old village before dawn, the convoy weapons and
    the title loop's frame -> art/shell/s5-*.webp.
  * shell: Stage 5 key art, menu background, the warning-bell emblem, the Museum's Trade
    Ledger and Qiao Lan's mallet with the warning catch, the First Warning Bell (cell 9 of
    the marks sheet), the four Store outfit renders (Coming soon), Rovan's portrait, the
    twelve Stage 5 people's portraits (two 3 x 2 sheets), the three expression sheets of the
    speaking cast (dialogue lines) and the achievement, ledger and item icon sheets.

Not imported (reference only, like every stage before): the model sheets and lineups
(#001–#010), the style frame (#011) and the seven environment plates (#024–#030); the
area layers came with M32b (import_stage5_backdrops.py).

Other manifest entries are kept. Requires Pillow and ffmpeg/ffprobe on PATH.
Music is built by tools/audio/build_stage5_score.py.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_media  # noqa: E402  (probe)
import import_stage2  # noqa: E402  (still, provenance, artifact cell)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# Still sequences: code -> (start picture, end picture), approved variants.
SCENES: dict[str, tuple[str, str]] = {
    "o01": ("O01-records-under-lamplight-start-v1.png", "O01-records-under-lamplight-end-v1.png"),
    "t01": ("T01-two-defenders-start-v1.png", "T01-two-defenders-end-v1.png"),
    "l01": ("L01-the-weight-that-did-not-match-start-v1.png", "L01-the-weight-that-did-not-match-end-v1.png"),
    "q01": ("Q01-qiao-sees-the-sabotage-start-v1.png", "Q01-qiao-sees-the-sabotage-end-v1.png"),
    "q02": ("Q02-the-empty-post-start-v1.png", "Q02-the-empty-post-end-v1.png"),
    "q03": ("Q03-respect-at-the-gate-start-v1.png", "Q03-respect-at-the-gate-end-v1.png"),
    "r01": ("R01-sheng-lifts-liang-clear-start-v1.png", "R01-sheng-lifts-liang-clear-end-v1.png"),
    "c01": ("C01-the-road-cutter-in-custody-start-v1.png", "C01-the-road-cutter-in-custody-end-v1.png"),
    "m05": ("M05-shengs-proposal-start-v1.png", "M05-shengs-proposal-end-v1.png"),
    "m06": ("M06-zhaos-ruling-start-v1.png", "M06-zhaos-ruling-end-v1.png"),
    "m07": ("M07-the-exile-start-v1.png", "M07-the-exile-end-v1.png"),
    "p01": ("P01-both-truths-start-v1.png", "P01-both-truths-end-v1.png"),
    "p02": ("P02-the-record-sealed-start-v1.png", "P02-the-record-sealed-end-v1.png"),
    "p03": ("P03-the-bell-today-start-v1.png", "P03-the-bell-today-end-v1.png"),
}
STILLS = {
    "records": "S5-RECORDS-four-contradictions-v1.png",
    "brief": "S5-BRIEF-old-village-v1.png",
    "evidence": "S5-EVIDENCE-the-convoy-weapons-v1.png",
    "m01": "M01-treating-and-mourning-v1.png",
    "m02": "M02-the-mountain-depot-v1.png",
    "m03": "M03-the-evidence-compared-v1.png",
    "m04": "M04-the-guarded-outpost-v1.png",
    "insert-ledger": "I01-the-ledger-holds-v1.png",
    "insert-warning": "I02-the-warning-endures-v1.png",
    "title-loop": "F01-warning-gate-title-loop-start-v1.png",
}
CLIPS = {"title-loop": "F01-warning-gate-title-loop-v1.mp4"}

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-S5-TITLE.png", "keyart-s5", 1536, 82),
    ("ui/UI-S5-MENU-BG.png", "menu-bg-s5", 1536, 82),
    ("ui/UI-BADGE-FIRST-WARNING.png", "badge-warning-bell", 256, 88),
    ("ui/UI-S5-MUSEUM-LEDGER.png", "artifact-trade-ledger", 512, 88),
    ("ui/UI-S5-MUSEUM-MALLET.png", "artifact-qiao-mallet", 512, 88),
    ("ui/UI-S5-ACH-A.png", "icons-ach-s5-a", 768, 88),
    ("ui/UI-S5-ACH-B.png", "icons-ach-s5-b", 768, 88),
    ("ui/UI-S5-LEDGERS.png", "icons-ledgers-s5", 768, 88),
    ("ui/UI-S5-ICONS-ITEMS.png", "icons-items-s5", 768, 88),
    ("enemies/rovan/ENM-ROVAN-PORTRAIT.png", "portrait-rovan", 384, 88),
    ("npcs/NPC-S5-PORTRAITS.png", "portraits-s5-a", 768, 88),
    ("npcs/NPC-S5-PORTRAITS-B.png", "portraits-s5-b", 768, 88),
    ("heroes/sheng/HERO-SHG-EXPRESSIONS.png", "expressions-young-sheng-guo", 768, 88),
    ("heroes/liang/HERO-LZ-EXPRESSIONS.png", "expressions-liang-zhen", 768, 88),
    ("enemies/rovan/ENM-ROVAN-EXPRESSIONS.png", "expressions-rovan", 768, 88),
] + [
    (f"heroes/{hero}/HERO-{code}-OUTFIT-S5-{kind}.png", f"outfit-{gid}-{name}", 512, 88)
    for hero, code, gid in (("sheng", "SHG", "young-sheng-guo"), ("liang", "LZ", "liang-zhen"))
    for kind, name in (("CIVIC", "civic-defender"), ("ARCHIVE", "archive-commemoration"))
]

# The First Warning Bell has no Museum render of its own: the bronze warning bell on its frame
# is object 9 of the marks sheet (#009, bottom row, first object). The sheet is a free layout
# on light grey, not a grid, so the bell is cut by its box and the grey keyed out.
BELL_BOX = (0.0, 0.56, 0.30, 0.96)  # fractions of the sheet: left, top, right, bottom
# The Original Warning Catch is object 11 of the same sheet (the iron catch with its pulley).
CATCH_BOX = (0.43, 0.56, 0.67, 0.95)


def title_clip(src: Path, name: str) -> dict:
    out = PUBLIC / "media/cine"
    out.mkdir(parents=True, exist_ok=True)
    mp4 = out / f"{name}.mp4"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", f"scale={import_stage2.WIDTH}:-2",
         "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(mp4)],
        check=True,
    )
    w, h, ms, audio = import_media.probe(mp4)
    print(f"{name}: {ms} ms, mp4 {mp4.stat().st_size // 1024} KB, audio {audio}")
    return {"mp4": f"media/cine/{name}.mp4", "ms": ms, "w": w, "h": h, "audio": audio}


def bell(src: Path, out: Path, box: tuple = BELL_BOX) -> None:
    im = Image.open(src).convert("RGBA")
    l, t, r, b = box
    im = im.crop((int(l * im.width), int(t * im.height), int(r * im.width), int(b * im.height)))
    # Key out the flat light-grey background from the edges (flood fill: the grey stones under
    # the frame stay).
    from PIL import ImageDraw

    marker = (255, 0, 255, 0)
    bg = im.getpixel((2, 2))
    for seed in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
        ImageDraw.floodfill(im, seed, marker, thresh=24)
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            # The edge-connected background, and the enclosed patches of the same flat grey
            # between the frame and the bell.
            if p == marker or sum(abs(p[i] - bg[i]) for i in range(3)) < 20:
                px[x, y] = (0, 0, 0, 0)
    box = im.getchannel("A").getbbox()
    if box:
        im = im.crop(box)
    side = max(im.width, im.height) + 24
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    canvas = canvas.resize((512, 512), Image.LANCZOS)
    canvas.save(out, "WEBP", quality=88, method=6)


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    only = None
    for a in sys.argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
    want = lambda part: only is None or part in only  # noqa: E731
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    story = base / "story/stage5"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("clips"):
        for code, name in CLIPS.items():
            meta = title_clip(story / name, f"s5-{code}")
            assets[f"cine.stage5.{code}"] = prov(
                {"url": meta["mp4"], "video": meta},
                f"story/stage5/{name}",
                "Google Flow stills, sound by Guo",
                f"{import_stage2.WIDTH} px H.264 CRF 30, AAC 96 kbit/s",
            )
    if want("stills"):
        for code, (start, end) in SCENES.items():
            assets[f"story.stage5.{code}"] = prov(
                {"url": import_stage2.still(story / start, f"s5-{code}")}, f"story/stage5/{start}"
            )
            assets[f"story.stage5.{code}-end"] = prov(
                {"url": import_stage2.still(story / end, f"s5-{code}-end")}, f"story/stage5/{end}"
            )
        for code, name in STILLS.items():
            assets[f"story.stage5.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"s5-{code}")}, f"story/stage5/{name}"
            )
    if want("shell"):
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
        # The Remix cards (S5-1) stand on the key art: a manifest id for the cinematic player.
        assets["story.stage5.keyart"] = prov({"url": "art/shell/keyart-s5.webp"}, "ui/KEYART-S5-TITLE.png")
        bell(base / "props/PROP-S5-MARKS.png", out / "artifact-warning-bell.webp")
        print(f"art/shell/artifact-warning-bell.webp {(out / 'artifact-warning-bell.webp').stat().st_size // 1024} KB")
        bell(base / "props/PROP-S5-MARKS.png", out / "artifact-warning-catch.webp", CATCH_BOX)
        print(f"art/shell/artifact-warning-catch.webp {(out / 'artifact-warning-catch.webp').stat().st_size // 1024} KB")
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
