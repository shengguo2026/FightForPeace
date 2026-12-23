#!/usr/bin/env python3
"""M37a: imports the approved *The Vanishing Survey* story stills, inserts, briefing backdrop,
title loop and key art (spec 1.1 §34.6; M37a plan decisions 5-7).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_vanishingsurvey_media.py ../pictures/FightForPeace [--only=stills,f01,shell]

What it does (APPROVED_VARIANTS.md "Use" files only, all made in Google Flow and scaled to
1536x864 at approval; the `_flow.png` originals are not used):
  * stills: the start and end pictures of the opening `cine.vanishing-survey.lines-that-protect`
    (LP01-LP03) and the ending `cine.vanishing-survey.every-line-restored` (ER01-ER04) as
    `story.vanishing-survey.<code>` and `<code>-end`; the seven condition inserts (I01-I07) and
    the briefing backdrop (VS-BRIEF) -> art/shell/vs-*.webp.
  * f01: the VS-F01 cableway at dawn (`cine.vanishing-survey.f01`, seamless at approval, its
    quiet cable hum kept) and its start still (`story.vanishing-survey.f01-start`).
  * shell: the KEYART-VS-TITLE key art -> art/shell/keyart-vs-card.webp
    (`story.vanishing-survey.keyart`, the case page picture).

The music is built by tools/audio/build_vanishingsurvey_score.py; the Phase A anchors by
tools/art/import_vanishingsurvey.py.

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

# Still sequences: code -> file stem (`VS-<CODE>-<slug>-start-v1.png` / `-end-v1.png`).
SCENES: dict[str, str] = {
    "lp01": "VS-LP01-emptied-rack",
    "lp02": "VS-LP02-manifest",
    "lp03": "VS-LP03-route-trace",
    "er01": "VS-ER01-ivo-custody",
    "er02": "VS-ER02-council-van",
    "er03": "VS-ER03-sensor-restored",
    "er04": "VS-ER04-market-evening",
}
STILLS = {
    "i01": "VS-I01-cases-secured-v1.png",
    "i02": "VS-I02-service-bench-v1.png",
    "i03": "VS-I03-stall-repair-v1.png",
    "i04": "VS-I04-atlas-digital-v1.png",
    "i05": "VS-I05-warning-bench-v1.png",
    "i06": "VS-I06-margin-folios-v1.png",
    "i07": "VS-I07-atlas-restored-v1.png",
    "brief": "VS-BRIEF-depot-office-v1.png",
}
SHELL = [("ui/KEYART-VS-TITLE.png", "keyart-vs-card", 1536, 82)]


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
    story = base / "story/vanishingsurvey"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, stem in SCENES.items():
            for part, suffix in (("start", ""), ("end", "-end")):
                name = f"{stem}-{part}-v1.png"
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.vanishing-survey.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"vs-{code}{suffix}")},
                    f"story/vanishingsurvey/{name}",
                    tool=FLOW,
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.vanishing-survey.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"vs-{code}")},
                f"story/vanishingsurvey/{name}",
                tool=FLOW,
            )
        print("stills done")
    if want("f01"):
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "VS-F01-cableway-dawn-title-loop-v1.mp4"
        still = story / "VS-F01-cableway-dawn-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            assets["cine.vanishing-survey.f01"] = prov(
                {"url": "media/cine/vs-f01-loop.mp4", "video": import_stage5_media.title_clip(clip, "vs-f01-loop")},
                f"story/vanishingsurvey/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30, AAC 96 kbit/s (seamless at approval)",
            )
            assets["story.vanishing-survey.f01-start"] = prov(
                {"url": import_stage2.still(still, "vs-f01-start")},
                f"story/vanishingsurvey/{still.name}",
                tool=FLOW,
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
            im = Image.open(src).convert("RGB")
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(out / f"{name}.webp", "WEBP", quality=quality, method=6)
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
        assets["story.vanishing-survey.keyart"] = prov(
            {"url": "art/shell/keyart-vs-card.webp"}, "ui/KEYART-VS-TITLE.png", tool=FLOW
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
