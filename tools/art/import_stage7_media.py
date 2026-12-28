#!/usr/bin/env python3
"""M39a: imports the approved Stage 7 *The Hidden Ledger* story stills, briefing backdrop and title
loop (spec §20 as read by §25.5; M39a plan decisions 5 and 6).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage7_media.py ../pictures/FightForPeace [--only=stills,f01]

What it does (APPROVED_VARIANTS.md "Use" files only, all made in Google Flow and scaled to
1536x864 at approval):
  * stills: the start and end pictures of `cine.stage7.converging-testimony` (CT01-CT04) and
    `cine.stage7.name-behind-the-ledger` (NB01-NB06) as `story.stage7.<code>` and
    `story.stage7.<code>-end`; the eight condition inserts (I01-I08) and the briefing backdrop
    (S7-BRIEF) -> art/shell/s7-*.webp.
  * f01: the S7-F01 Forum colonnade at grey dawn (`cine.stage7.title-loop`, made seamless at
    approval, its rain kept), its start still (`story.stage7.title-loop`) and the Stage 7 menu
    picture `menu-bg-s7` from that still (the B12 key art replaces it in M39e).

The five music files are built by tools/audio/build_stage7_score.py; the ten A3 anchors by
tools/art/import_stage7.py.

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

# Still sequences: code -> file stem (`S7-<CODE>-<slug>-start-v1.png` / `-end-v1.png`).
SCENES: dict[str, str] = {
    "ct01": "S7-CT01-records-locked",
    "ct02": "S7-CT02-freight-diverted",
    "ct03": "S7-CT03-tomas-arrives",
    "ct04": "S7-CT04-witness-calls",
    "nb01": "S7-NB01-silas-custody",
    "nb02": "S7-NB02-proof-secured",
    "nb03": "S7-NB03-tomas-statement",
    "nb04": "S7-NB04-kael-own-road",
    "nb05": "S7-NB05-xu-lian-notice",
    "nb06": "S7-NB06-preparing",
}
STILLS = {
    "i01": "S7-I01-three-keys-v1.png",
    "i02": "S7-I02-nothing-erased-v1.png",
    "i03": "S7-I03-reconstructed-v1.png",
    "i04": "S7-I04-every-voice-safe-v1.png",
    "i05": "S7-I05-emergency-exit-v1.png",
    "i06": "S7-I06-voices-behind-the-door-v1.png",
    "i07": "S7-I07-routes-of-the-forgotten-v1.png",
    "i08": "S7-I08-supplemental-sealed-v1.png",
    "brief": "S7-BRIEF-forward-office-v1.png",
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
    story = base / "story/stage7"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, stem in SCENES.items():
            for part, suffix in (("start", ""), ("end", "-end")):
                name = f"{stem}-{part}-v1.png"
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.stage7.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"s7-{code}{suffix}")},
                    f"story/stage7/{name}",
                    tool=FLOW,
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.stage7.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"s7-{code}")},
                f"story/stage7/{name}",
                tool=FLOW,
            )
        print("stills done")
    if want("f01"):
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "S7-F01-forum-dawn-title-loop-v1.mp4"
        still = story / "S7-F01-forum-dawn-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            assets["cine.stage7.title-loop"] = prov(
                {"url": "media/cine/s7-title-loop.mp4", "video": import_stage5_media.title_clip(clip, "s7-title-loop")},
                f"story/stage7/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
            )
            assets["story.stage7.title-loop"] = prov(
                {"url": import_stage2.still(still, "s7-title-loop")}, f"story/stage7/{still.name}", tool=FLOW
            )
            # The menu picture (village title screen after a Stage 7 clear) until M39e's key art.
            im = Image.open(still).convert("RGB")
            im = im.resize((1536, round(im.height * 1536 / im.width)), Image.LANCZOS)
            im.save(PUBLIC / "art/shell/menu-bg-s7.webp", "WEBP", quality=82, method=6)
            assets["story.stage7.menu-bg"] = prov(
                {"url": "art/shell/menu-bg-s7.webp"},
                f"story/stage7/{still.name}",
                tool=FLOW,
                edits="the S7-F01 start still as the Stage 7 menu picture until the B12 key art (M39e)",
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
