#!/usr/bin/env python3
"""M40a: imports the approved Stage 8 *Fight for Peace* story stills, briefing backdrop, credits
picture, Kael's choice cards and title loop (spec §24 as read by §27.5; M40a plan decisions 5
and 6).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage8_media.py ../pictures/FightForPeace [--only=stills,cards,f01]

What it does (APPROVED_VARIANTS.md "Use" files only, the `-v1.png` takes, all made in Google Flow
and scaled to 1536x864 at approval; the `_flow` originals are not used):
  * stills: the start and end pictures of *Mandate to Protect* (MP01-MP05), the three review
    pairs (RV01-RV03), *The Last Order Ends* (LO01-LO04) and *Peace Is Built* (PB01-PB04,
    PB06-PB10) as `story.stage8.<code>` and `story.stage8.<code>-end`; the seven condition
    inserts (I01-I07), Kael's three answers (PB05A-C), the briefing backdrop (S8-BRIEF) and the
    credits picture (S8-CREDITS, used in M40f) -> art/shell/s8-*.webp.
  * cards: UI-S8-CHOICE, four text-free cards on a 2 x 2 sheet (the invitation, meet now, meet
    later, not yet), each cut to its card, its light rim recoloured (lesson AW5) ->
    art/shell/s8-choice-*.webp (`ui.s8.choice.<id>`).
  * f01: S8-F01, the Atrium at first light (`cine.stage8.title-loop`, seamless at approval), its
    start still (`story.stage8.title-loop`) and the Stage 8 menu picture `menu-bg-s8` from it.

The music is built by tools/audio/build_stage8_score.py; the ten A3 anchors by
tools/art/import_stage8.py.

Other manifest entries are kept. Requires Pillow, numpy and ffmpeg.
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

# Still sequences: code -> file stem (`S8-<CODE>-<slug>-start-v1.png` / `-end-v1.png`).
SCENES: dict[str, str] = {
    "mp01": "S8-MP01-evidence-safe",
    "mp02": "S8-MP02-lawful-order",
    "mp03": "S8-MP03-ordinary-morning",
    "mp04": "S8-MP04-council-approach",
    "mp05": "S8-MP05-lockdown",
    "rv01": "S8-RV01-evacuation-review",
    "rv02": "S8-RV02-archive-review",
    "rv03": "S8-RV03-damon-custody",
    "lo01": "S8-LO01-rhea-stand-down",
    "lo02": "S8-LO02-han-custody",
    "lo03": "S8-LO03-archives-secured",
    "lo04": "S8-LO04-independent-administration",
    "pb01": "S8-PB01-proceedings",
    "pb02": "S8-PB02-restitution",
    "pb03": "S8-PB03-forum-works",
    "pb04": "S8-PB04-invitation",
    "pb06": "S8-PB06-no-collective-punishment",
    "pb07": "S8-PB07-wayfarer-road",
    "pb08": "S8-PB08-festival",
    "pb09": "S8-PB09-training-yard",
    "pb10": "S8-PB10-bridge-sunrise",
}
STILLS = {
    "i01": "S8-I01-everyone-safe-v1.png",
    "i02": "S8-I02-slower-route-v1.png",
    "i03": "S8-I03-full-account-v1.png",
    "i04": "S8-I04-reconstructed-v1.png",
    "i05": "S8-I05-care-continues-v1.png",
    "i06": "S8-I06-every-victim-v1.png",
    "i07": "S8-I07-without-ruin-v1.png",
    "pb05a": "S8-PB05A-meet-now-v1.png",
    "pb05b": "S8-PB05B-meet-later-v1.png",
    "pb05c": "S8-PB05C-not-yet-v1.png",
    "brief": "S8-BRIEF-staging-canopy-v1.png",
    "credits": "S8-CREDITS-river-lanterns-v1.png",
}
# UI-S8-CHOICE: 2 x 2 cards, row by row.
CARDS = ["invitation", "meet-now", "meet-later", "not-yet"]


def cards(src: Path, assets: dict) -> None:
    """Each quarter of the sheet cut to its card (alpha box), rim recoloured, at 384 px."""
    import numpy as np  # noqa: PLC0415
    import defringe_env  # noqa: PLC0415

    sheet = Image.open(src).convert("RGBA")
    qw, qh = sheet.width // 2, sheet.height // 2
    for i, name in enumerate(CARDS):
        q = sheet.crop(((i % 2) * qw, (i // 2) * qh, (i % 2 + 1) * qw, (i // 2 + 1) * qh))
        box = q.getchannel("A").point(lambda v: 255 if v >= 24 else 0).getbbox()
        q = q.crop(box)
        out, n = defringe_env.clean(np.asarray(q))
        card = Image.fromarray(out, "RGBA")
        card = card.resize((384, round(card.height * 384 / card.width)), Image.LANCZOS)
        url = f"art/shell/s8-choice-{name}.webp"
        card.save(PUBLIC / url, "WEBP", quality=86, alpha_quality=90, method=6)
        assets[f"ui.s8.choice.{name}"] = import_stage2.provenance(
            {"url": url},
            f"ui/{src.name}",
            tool=FLOW,
            edits=f"card {i + 1} of the 2 x 2 sheet cut to its alpha box, defringe pass ({n} light rim px recoloured), 384 px wide",
        )
        print(f"ui.s8.choice.{name}: {card.width}x{card.height}, {n} rim px")


def silence(mp4: Path, video: dict) -> dict:
    """Removes the clip's audio track in place (the picture stream is copied untouched)."""
    tmp = mp4.with_name(mp4.stem + ".silent.mp4")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-map", "0:v", "-c:v", "copy", "-an",
         "-movflags", "+faststart", str(tmp)],
        check=True,
    )
    tmp.replace(mp4)
    return {**video, "audio": False}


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
    story = base / "story/stage8"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("stills"):
        for code, stem in SCENES.items():
            for part, suffix in (("start", ""), ("end", "-end")):
                name = f"{stem}-{part}-v1.png"
                if not (story / name).exists():
                    missing.append(name)
                    continue
                assets[f"story.stage8.{code}{suffix}"] = prov(
                    {"url": import_stage2.still(story / name, f"s8-{code}{suffix}")},
                    f"story/stage8/{name}",
                    tool=FLOW,
                )
        for code, name in STILLS.items():
            if not (story / name).exists():
                missing.append(name)
                continue
            assets[f"story.stage8.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"s8-{code}")},
                f"story/stage8/{name}",
                tool=FLOW,
            )
        print("stills done")
    if want("cards"):
        src = base / "ui/UI-S8-CHOICE.png"
        if src.exists():
            cards(src, assets)
        else:
            missing.append(src.name)
    if want("f01"):
        import import_stage5_media  # noqa: PLC0415  (title_clip)

        clip = story / "S8-F01-atrium-first-light-title-loop-v1.mp4"
        still = story / "S8-F01-atrium-first-light-title-loop-start-v1.png"
        if clip.exists() and still.exists():
            video = import_stage5_media.title_clip(clip, "s8-title-loop")
            # M41a follow-up (Guo, 2026-12-30): the pool's water sound read as a riverside bed
            # under the title music, so the loop carries no sound (as Stages 2 to 4).
            video = silence(PUBLIC / video["mp4"], video)
            assets["cine.stage8.title-loop"] = prov(
                {"url": "media/cine/s8-title-loop.mp4", "video": video},
                f"story/stage8/{clip.name}",
                tool="Google Flow (Veo)",
                edits="960 px H.264 CRF 30; audio track removed (Guo, 2026-12-30) (seamless at approval)",
            )
            assets["story.stage8.title-loop"] = prov(
                {"url": import_stage2.still(still, "s8-title-loop")}, f"story/stage8/{still.name}", tool=FLOW
            )
            # The menu picture (village title screen after a Stage 7 clear) until the KEYART-S8 key art (M40f).
            im = Image.open(still).convert("RGB")
            im = im.resize((1536, round(im.height * 1536 / im.width)), Image.LANCZOS)
            im.save(PUBLIC / "art/shell/menu-bg-s8.webp", "WEBP", quality=82, method=6)
            assets["story.stage8.menu-bg"] = prov(
                {"url": "art/shell/menu-bg-s8.webp"},
                f"story/stage8/{still.name}",
                tool=FLOW,
                edits="the S8-F01 start still as the Stage 8 menu picture until the KEYART-S8 key art (M40f)",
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
