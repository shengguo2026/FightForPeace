#!/usr/bin/env python3
"""M38a: imports the approved *The Road Between* story stills, inserts, briefing backdrop, title
loop, key art and the founders' portraits (spec 1.0 §11; M38a plan decisions 8 and 9).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_roadbetween_media.py ../pictures/FightForPeace [--only=stills,f01,shell]

What it does (APPROVED_VARIANTS.md "Use" files only: the stills made by Codex at 1536x864, the
RB-RB03 pair and RB-I05 as the approved v2 redos):
  * stills: the start and end pictures of the opening `cine.road-between.first-contract`
    (FC01-FC04) and the ending `cine.road-between.nothing-taken` (RB01-RB04) as
    `story.road-between.<code>` and `<code>-end`; the five inserts (I01-I05) and the briefing
    backdrop (RB-BRIEF) -> art/shell/rb-*.webp.
  * f01: the RB-F01 Lantern Pass at dawn (`cine.road-between.f01`, the approved 8 s clip; its first
    and last frames nearly match, mean difference 0.9 of 255) and its start still
    (`story.road-between.f01-start`).
  * shell: the KEYART-RB-TITLE key art (v2) -> art/shell/keyart-rb-card.webp
    (`story.road-between.keyart`, the Chronicle page picture), and the founders' playable portraits
    (HERO-KAEL/SOREN/CHEN-PORTRAIT) -> art/shell/portrait-wayfarer-<hero>.webp (the still
    sequences' portraits; the Stage 4 enemy portraits portrait-kael/-soren/-chenyue stay).

The music is built by tools/audio/build_roadbetween_score.py; the Phase A anchors by
tools/art/import_roadbetween.py.

Other manifest entries are kept. Requires Pillow and ffmpeg.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_stage2  # noqa: E402  (still, provenance)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
FLOW = "Google Flow"

# Still sequences: code -> (start file, end file) in story/roadbetween.
SCENES: dict[str, tuple[str, str]] = {
    "fc01": ("RB-FC01-first-contract-room-start-v1.png", "RB-FC01-first-contract-room-end-v1.png"),
    "fc02": ("RB-FC02-first-contract-request-start-v1.png", "RB-FC02-first-contract-request-end-v1.png"),
    "fc03": ("RB-FC03-first-contract-caravan-start-v1.png", "RB-FC03-first-contract-caravan-end-v1.png"),
    "fc04": ("RB-FC04-first-contract-fee-start-v1.png", "RB-FC04-first-contract-fee-end-v1.png"),
    "rb01": ("RB-RB01-nothing-taken-assessed-start-v1.png", "RB-RB01-nothing-taken-assessed-end-v1.png"),
    "rb02": ("RB-RB02-nothing-taken-handoff-start-v1.png", "RB-RB02-nothing-taken-handoff-end-v1.png"),
    # The approved v2 redo (the cooperative truck of VEH-RB-SHEET, not the white truck).
    "rb03": ("RB-RB03-nothing-taken-fee-start-v2.png", "RB-RB03-nothing-taken-fee-end-v2.png"),
    "rb04": ("RB-RB04-nothing-taken-road-start-v1.png", "RB-RB04-nothing-taken-road-end-v1.png"),
}
STILLS = {
    "i01": "RB-I01-crates-delivered-v1.png",
    "i02": "RB-I02-crate-retied-v1.png",
    "i03": "RB-I03-fees-returned-v1.png",
    "i04": "RB-I04-first-logbook-v1.png",
    # The approved v2 redo (the village Museum room, nobody in it).
    "i05": "RB-I05-museum-token-v2.png",
    "brief": "RB-BRIEF-tea-stall-map-v1.png",
}
SHELL = [
    ("ui/KEYART-RB-TITLE.png", "keyart-rb-card", 1536, 82),
    ("heroes/kael/HERO-KAEL-PORTRAIT.png", "portrait-wayfarer-kael", 384, 88),
    ("heroes/soren/HERO-SOREN-PORTRAIT.png", "portrait-wayfarer-soren", 384, 88),
    ("heroes/chenyue/HERO-CHEN-PORTRAIT.png", "portrait-wayfarer-chen-yue", 384, 88),
]
CODEX = "Codex image generation"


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
    story = base / "story/roadbetween"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, pair in SCENES.items():
            for name, suffix in zip(pair, ("", "-end")):
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.road-between.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"rb-{code}{suffix}")},
                    f"story/roadbetween/{name}",
                    tool=CODEX,
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.road-between.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"rb-{code}")},
                f"story/roadbetween/{name}",
                tool=CODEX,
            )
        print("stills done")
    if want("f01"):
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "RB-F01-lantern-pass-title-loop-v1.mp4"
        still = story / "RB-F01-lantern-pass-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            assets["cine.road-between.f01"] = prov(
                {"url": "media/cine/rb-f01-loop.mp4", "video": import_stage5_media.title_clip(clip, "rb-f01-loop")},
                f"story/roadbetween/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (first and last frames match at approval)",
            )
            assets["story.road-between.f01-start"] = prov(
                {"url": import_stage2.still(still, "rb-f01-start")},
                f"story/roadbetween/{still.name}",
                tool=CODEX,
            )
        else:
            missing.append(clip.name)
    if want("shell"):
        out = PUBLIC / "art/shell"
        for rel, name, width, quality in SHELL:
            src = base / rel
            if not src.exists():
                missing.append(rel)
                continue
            im = Image.open(src)
            # The portraits keep their transparent background (as the other hero portraits).
            im = im.convert("RGBA" if name.startswith("portrait-") else "RGB")
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(out / f"{name}.webp", "WEBP", quality=quality, method=6)
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
        assets["story.road-between.keyart"] = prov(
            {"url": "art/shell/keyart-rb-card.webp"}, "ui/KEYART-RB-TITLE.png", tool=FLOW
        )
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(
        ["npx", "prettier", "--write", str(MANIFEST)],
        cwd=ROOT,
        check=False,
        shell=sys.platform == "win32",
    )
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
