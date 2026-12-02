#!/usr/bin/env python3
"""M31c: imports the approved Stage 4 story media, area backdrops, Council officers and shell art.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_stage4_media.py ../pictures/FightForPeace [--only=clips,stills,env,npcs,shell]

What it does (APPROVED_VARIANTS.md "Use" files only; E01 is the v2 pair):
  * clips: the F01 Changling title loop and the E06 record-before-dawn clip (both
    people-free Flow clips) -> 960 px MP4 (H.264, fast start), **audio stripped**,
    `cine.stage4.title-loop` and `cine.stage4.e06`. Every scene with people is a still
    sequence of its approved start and end pictures (review 13, S4-4).
  * stills: each scene's start and end pictures (`story.stage4.<code>` and
    `story.stage4.<code>-end`), the two branch inserts, the briefing room, the four seal
    groups, Kael at the final approach, the examination room and the title loop's frame
    -> art/shell/s4-*.webp.
  * env: the six Stage 4 areas (environments/stage4) -> far, mid, floor and fg layers as
    `bg.stage4.<area>.<layer>`.
  * npcs: the Council transfer officers and medic (NPC-S4-COUNCIL, idles only) ->
    `npc.s4-council.sheet`.
  * shell: Stage 4 key art, menu background, the Verified Passage emblem, the Museum's
    road-guardian training token, The Four Seals and the convoy recorder, the eight Store outfit renders
    (Coming soon), Kael's, Soren's and Chen Yue's portraits, the six Stage 4 people's
    portraits, and the achievement, chain-of-custody, item and HUD icon sheets.

Other manifest entries are kept. Requires Pillow and ffmpeg/ffprobe on PATH.
Music is built by tools/audio/build_stage4_score.py.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (layer conversion)
import import_stage2  # noqa: E402  (clip, still, grid sheets, provenance)

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"

# Still sequences: code -> (start picture, end picture), approved variants.
SCENES: dict[str, tuple[str, str]] = {
    "o01": ("O01-travelers-protected-start-v1.png", "O01-travelers-protected-end-v1.png"),
    "o02": ("O02-nothing-taken-start-v1.png", "O02-nothing-taken-end-v1.png"),
    "o03": ("O03-the-courier-start-v1.png", "O03-the-courier-end-v1.png"),
    "e01": ("E01-kael-in-custody-start-v2.png", "E01-kael-in-custody-end-v2.png"),
    "e02": ("E02-four-seals-start-v1.png", "E02-four-seals-end-v1.png"),
    "b01": ("B01-courtship-and-son-start-v1.png", "B01-courtship-and-son-end-v1.png"),
    "b02": ("B02-the-separation-start-v1.png", "B02-the-separation-end-v1.png"),
    "b03": ("B03-the-isolation-start-v1.png", "B03-the-isolation-end-v1.png"),
    "e03": ("E03-the-elders-distinction-start-v1.png", "E03-the-elders-distinction-end-v1.png"),
    "e04": ("E04-her-records-start-v1.png", "E04-her-records-end-v1.png"),
    "e05": ("E05-road-chosen-freely-start-v1.png", "E05-road-chosen-freely-end-v1.png"),
    "e06": ("E06-the-record-before-dawn-start-v1.png", "E06-the-record-before-dawn-end-v1.png"),
}
STILLS = {
    "insert-annex": "E-INSERT-ANNEX-token-v1.png",
    "insert-record": "E-INSERT-RECORD-intact-v1.png",
    "brief": "S4-BRIEF-transfer-authorization-v1.png",
    "seals": "S4-SEALS-four-groups-v1.png",
    "kael-stands": "S4-KAEL-STANDS-final-approach-v1.png",
    "review": "S4-REVIEW-examination-room-v1.png",
    "title-loop": "F01-changling-title-loop-start-v1.png",
}
CLIPS = {
    "title-loop": "F01-changling-title-loop-v1.mp4",
    "e06": "E06-the-record-before-dawn-v1.mp4",
}

# Area id (stage data) -> environments/stage4 file prefix.
AREAS = {
    "transferyard": "TRANSFERYARD",
    "traderoad": "TRADEROAD",
    "waystation": "WAYSTATION",
    "serviceannex": "SERVICEANNEX",
    "brokenroad": "BROKENROAD",
    "facility": "FACILITY",
}
LAYERS = ["FAR", "MID", "FLOOR", "FG"]

# Shell pictures: (source, output name, width, quality).
SHELL = [
    ("ui/KEYART-S4-TITLE.png", "keyart-s4", 1536, 82),
    ("ui/UI-S4-MENU-BG.png", "menu-bg-s4", 1536, 82),
    ("ui/UI-BADGE-VERIFIED-PASSAGE.png", "badge-verified-passage", 256, 88),
    ("ui/UI-S4-MUSEUM-TOKEN.png", "artifact-road-guardian-token", 512, 88),
    ("ui/UI-S4-MUSEUM-SEALS.png", "artifact-four-seals", 512, 88),
    ("ui/UI-S4-ACH-A.png", "icons-ach-s4-a", 768, 88),
    ("ui/UI-S4-ACH-B.png", "icons-ach-s4-b", 768, 88),
    ("ui/UI-S4-ICONS-CHAIN.png", "icons-chain-s4", 768, 88),
    ("ui/UI-S4-ICONS-ITEMS.png", "icons-items-s4", 768, 88),
    ("ui/UI-S4-HUD.png", "icons-hud-s4", 768, 88),
    ("enemies/kael/ENM-KAEL-PORTRAIT.png", "portrait-kael", 384, 88),
    ("enemies/soren/ENM-SOREN-PORTRAIT.png", "portrait-soren", 384, 88),
    ("enemies/chenyue/ENM-CHEN-PORTRAIT.png", "portrait-chenyue", 384, 88),
    ("npcs/NPC-S4-PORTRAITS.png", "portraits-convoy", 768, 88),
] + [
    (f"heroes/{hero}/HERO-{code}-OUTFIT-S4-{kind}.png", f"outfit-{hero}-{name}", 512, 88)
    for hero, code in (("mountain", "MTN"), ("river", "RIV"), ("wind", "WND"), ("fire", "FIR"))
    for kind, name in (("CONVOY", "road-convoy-guardian"), ("HOMECOMING", "travelers-homecoming"))
]
# The Record Survives' Museum piece has no picture of its own: the intact recorder, cell 3 of
# the evidence prop sheet (#125), centred like the delivered artifact pictures.
ARTIFACT_CELLS = [("props/PROP-S4-EVIDENCE.png", 3, "artifact-convoy-recorder")]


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
    story = base / "story/stage4"
    prov = import_stage2.provenance
    missing: list[str] = []
    if want("clips"):
        for code, name in CLIPS.items():
            meta = import_stage2.clip(story / name, f"s4-{code}", None)
            assets[f"cine.stage4.{code}"] = prov(
                {"url": meta["mp4"], "video": meta},
                f"story/stage4/{name}",
                "Google Flow (Veo)",
                f"audio track removed; {import_stage2.WIDTH} px H.264 CRF 30",
            )
    if want("stills"):
        for code, (start, end) in SCENES.items():
            assets[f"story.stage4.{code}"] = prov(
                {"url": import_stage2.still(story / start, f"s4-{code}")}, f"story/stage4/{start}"
            )
            assets[f"story.stage4.{code}-end"] = prov(
                {"url": import_stage2.still(story / end, f"s4-{code}-end")}, f"story/stage4/{end}"
            )
        for code, name in STILLS.items():
            assets[f"story.stage4.{code}"] = prov(
                {"url": import_stage2.still(story / name, f"s4-{code}")}, f"story/stage4/{name}"
            )
    if want("env"):
        folder = "environments/stage4"
        for area, stem0 in AREAS.items():
            for layer in LAYERS:
                stem = f"ENV-{stem0}-{layer}"
                p = import_art.source(base, folder, stem)
                if p is None:
                    missing.append(stem)
                    continue
                entry = import_art.convert_layer(p, f"bg-s4-{area}-{layer.lower()}", False)
                assets[f"bg.stage4.{area}.{layer.lower()}"] = prov(entry, f"{folder}/{p.name}")
    if want("npcs"):
        entry = import_stage2.grid_sheet(base / "npcs/NPC-S4-COUNCIL.png", "npc-s4-council", 3, 2, False)
        entry["sheet"]["scale"] = 0.85
        assets["npc.s4-council.sheet"] = prov(entry, "npcs/NPC-S4-COUNCIL.png", edits="75 %")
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
        for rel, cell, name in ARTIFACT_CELLS:
            import_stage2.artifact_cell(base / rel, cell, out / f"{name}.webp")
            print(f"art/shell/{name}.webp {(out / f'{name}.webp').stat().st_size // 1024} KB")
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    if missing:
        print("missing:", ", ".join(missing))


if __name__ == "__main__":
    main()
