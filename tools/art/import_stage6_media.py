#!/usr/bin/env python3
"""M36a: imports the approved Stage 6 *The Price of Leverage* story stills, briefing backdrop
and title loop (spec §29.1 as replaced by §35.4; M36a plan decisions 5-7).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage6_media.py ../pictures/FightForPeace [--only=stills,f01]

What it does (APPROVED_VARIANTS.md "Use" files only, all made in Google Flow and scaled to
1536x864 at approval):
  * stills: the start and end pictures of `cine.stage6.morning-of-renewal` (RN01-RN04),
    `cine.stage6.line-is-cut` (LC01-LC03) and `cine.stage6.leverage-retained` (LR01-LR04) as
    `story.stage6.<code>` and `story.stage6.<code>-end`; the evidence insert (I00), the eight
    condition inserts (I01-I08) and the briefing backdrop (S6-BRIEF) -> art/shell/s6-*.webp.
  * f01: the S6-F01 empty bridge at first light (`cine.stage6.title-loop`, seamless at
    approval, its quiet river sound kept), its start still (`story.stage6.title-loop`) and the
    Stage 6 menu picture `menu-bg-s6` from that still (the B12 key art replaces it in M36e).

The five music files are built by tools/audio/build_stage6_score.py; the eleven Part A anchors
by tools/art/import_stage6.py.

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

# Still sequences: code -> file stem (`S6-<CODE>-<slug>-start-v1.png` / `-end-v1.png`).
SCENES: dict[str, str] = {
    "rn01": "S6-RN01-morning-traffic",
    "rn02": "S6-RN02-district-wakes",
    "rn03": "S6-RN03-helping-hands",
    "rn04": "S6-RN04-three-warnings",
    "lc01": "S6-LC01-tomas-watches",
    "lc02": "S6-LC02-packet-intercepted",
    "lc03": "S6-LC03-van-leaves",
    "lr01": "S6-LR01-marshal-custody",
    "lr02": "S6-LR02-work-resumes",
    "lr03": "S6-LR03-bridge-sunset",
    "lr04": "S6-LR04-tomas-keeps-it",
}
STILLS = {
    "i00": "S6-I00-recovered-evidence-v1.png",
    "i01": "S6-I01-bridge-protected-v1.png",
    "i02": "S6-I02-microgrid-protected-v1.png",
    "i03": "S6-I03-logistics-protected-v1.png",
    "i04": "S6-I04-robot-bay-protected-v1.png",
    "i05": "S6-I05-terminal-protected-v1.png",
    "i06": "S6-I06-microgrid-stabilized-v1.png",
    "i07": "S6-I07-old-helper-v1.png",
    "i08": "S6-I08-repairs-underway-v1.png",
    "brief": "S6-BRIEF-coordination-room-v1.png",
}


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
    story = base / "story/stage6"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, stem in SCENES.items():
            for part, suffix in (("start", ""), ("end", "-end")):
                name = f"{stem}-{part}-v1.png"
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.stage6.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"s6-{code}{suffix}")},
                    f"story/stage6/{name}",
                    tool=FLOW,
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.stage6.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"s6-{code}")},
                f"story/stage6/{name}",
                tool=FLOW,
            )
        print("stills done")
    if want("f01"):
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "S6-F01-bridge-dawn-title-loop-v1.mp4"
        still = story / "S6-F01-bridge-dawn-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            assets["cine.stage6.title-loop"] = prov(
                {"url": "media/cine/s6-title-loop.mp4", "video": import_stage5_media.title_clip(clip, "s6-title-loop")},
                f"story/stage6/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
            )
            assets["story.stage6.title-loop"] = prov(
                {"url": import_stage2.still(still, "s6-title-loop")}, f"story/stage6/{still.name}", tool=FLOW
            )
            # The menu picture (village title screen after a Stage 6 clear) until M36e's key art.
            im = Image.open(still).convert("RGB")
            im = im.resize((1536, round(im.height * 1536 / im.width)), Image.LANCZOS)
            im.save(PUBLIC / "art/shell/menu-bg-s6.webp", "WEBP", quality=82, method=6)
            assets["story.stage6.menu-bg"] = prov(
                {"url": "art/shell/menu-bg-s6.webp"},
                f"story/stage6/{still.name}",
                tool=FLOW,
                edits="the S6-F01 start still as the Stage 6 menu picture until the B12 key art (M36e)",
            )
        else:
            missing.append(clip.name)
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
