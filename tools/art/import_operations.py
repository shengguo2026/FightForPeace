#!/usr/bin/env python3
"""M41a: imports the approved Random Operations pictures and the RO-F01 title loop (spec §19.5,
review 35 RO-6 to RO-8, RO-21 and RO-22; M41a plan decisions 4 and 5 and "Phase A scale check").

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/art/import_operations.py ../pictures/FightForPeace [--only=shell,f01,sheets,ach] [--lineup=docs/art/m41a-lineup.png]

What it does (APPROVED_VARIANTS.md "Random Operations" "Use" files only):
  * shell: the duty-room board backdrop (UI-RO-BOARD-BG, #008) -> art/shell/ro-board-bg.webp, the
    key art (KEYART-RO-CARD, #011) -> art/shell/keyart-ro-card.webp (the reduced-motion still), the
    six blank card frames (UI-RO-CARDS, #009) -> art/shell/ro-card-<n>.webp and the six
    objective and record icons (UI-RO-ICONS-OBJECTIVES, #010) -> art/shell/ro-icon-<name>.webp,
    each cut by its own box (lesson Z2). The other icon sheets are M41b to M41d's.
  * f01: RO-F01, the empty duty room at dusk (`cine.operations.title-loop`). At approval its last
    frame matched its first to about 1 of 255; the join is now cross-faded: the clip from 0.5 s
    to its end, with its last 0.5 s blended into its first 0.5 s (video and the rain sound), so the
    loop has no step. The mean frame difference across the join is printed before and after.
    Its start still -> `story.operations.f01-start`.
  * ach (M41d): the four Operations achievement icons (UI-RO-ACH, #031) -> art/shell/icons-ach-ro.webp.
  * sheets: the Phase A scale check (lessons W2, AD1, AX1, AX5): the four Safeguard people's
    condition sheets and walks, the responders' walks, actions and case walk (3 x 2 grids of
    512 px cells), the two target sheets (4 x 2 grids of 384 x 512 cells) and the field props
    (3 x 2), each fitted from its standing cell to its target height against Mountain's idle
    (296 px drawn). Every cut-out goes through the defringe pass (lesson AW5).

--lineup writes the line-up picture at draw scale beside Mountain.

Other manifest entries are kept. Requires Pillow, numpy and ffmpeg.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import size_fixes  # noqa: E402
import import_art  # noqa: E402  (3 x 2 sheet conversion)
import import_stage2  # noqa: E402  (provenance, still, grid_sheet)
import import_media  # noqa: E402  (probe)
from import_medicineroad import MOUNTAIN_IDLE, drawn, fit, height  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/game/public"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
FLOW = "Google Flow"
IDLE = "hero.mountain.s3.sheet.idle"
NOTE = "defringe pass (tools/art/defringe_env.py)"
JOIN = 0.5  # seconds of the loop's cross-faded join

ICONS = ["defeat", "safeguard", "saved", "code", "import", "regenerate"]


def px(k: float) -> int:
    return round(k * MOUNTAIN_IDLE)


# (manifest key, source, output name, fit cell, target px drawn). Review 35 RO-6 and RO-8: the
# engineer about 40, the resident about 72 and a little shorter, the courier about 30, the
# researcher about 26; the lead (who reads nearer 55) and the medic (a little taller).
PEOPLE = [
    ("npc.ro-engineer.sheet.states", "npcs/NPC-RO-ENGINEER-STATES.png", "ro-engineer-states", 0, px(0.97)),
    ("npc.ro-engineer.sheet.walk", "npcs/NPC-RO-ENGINEER-WALK.png", "ro-engineer-walk", 0, px(0.97)),
    ("npc.ro-resident.sheet.states", "npcs/NPC-RO-RESIDENT-STATES.png", "ro-resident-states", 0, px(0.94)),
    ("npc.ro-resident.sheet.walk", "npcs/NPC-RO-RESIDENT-WALK.png", "ro-resident-walk", 0, px(0.94)),
    ("npc.ro-courier.sheet.states", "npcs/NPC-RO-COURIER-STATES.png", "ro-courier-states", 0, px(1.0)),
    ("npc.ro-courier.sheet.walk", "npcs/NPC-RO-COURIER-WALK.png", "ro-courier-walk", 0, px(1.0)),
    ("npc.ro-researcher.sheet.states", "npcs/NPC-RO-RESEARCHER-STATES.png", "ro-researcher-states", 0, px(0.96)),
    ("npc.ro-researcher.sheet.walk", "npcs/NPC-RO-RESEARCHER-WALK.png", "ro-researcher-walk", 0, px(0.96)),
    ("npc.ro-lead.sheet.walk", "npcs/NPC-RO-LEAD-WALK.png", "ro-lead-walk", 0, px(0.97)),
    ("npc.ro-lead.sheet.case-walk", "npcs/NPC-RO-LEAD-CASE-WALK.png", "ro-lead-case-walk", 0, px(0.97)),
    ("npc.ro-medic.sheet.walk", "npcs/NPC-RO-MEDIC-WALK.png", "ro-medic-walk", 0, px(1.0)),
    # Cell 0 the lead greeting (standing), cell 3 the medic greeting.
    ("npc.ro-responders.sheet.actions", "npcs/NPC-RO-RESPONDERS-ACTIONS.png", "ro-responders-actions", 0, px(0.97)),
]
# (key, source, name, cols, rows, fit cell, target px). RO-7: each object about knee height
# (0.28 of a hero, Stable in cells 0 and 4); the extraction post an adult's shoulder (0.8); the
# transport case 0.27.
PROPS = [
    ("prop.ro-targets-a", "props/PROP-RO-TARGETS-A.png", "prop-ro-targets-a", 4, 2, 4, px(0.28)),
    ("prop.ro-targets-b", "props/PROP-RO-TARGETS-B.png", "prop-ro-targets-b", 4, 2, 4, px(0.28)),
    ("prop.ro-field", "props/PROP-RO-FIELD.png", "prop-ro-field", 3, 2, 1, px(0.8)),
]


def cut_icons(src: Path, cols: int, rows: int, names: list[str], prefix: str, size: int) -> list[str]:
    """Each icon by its own alpha box, centred on a square canvas (lesson Z2)."""
    img = Image.open(src).convert("RGBA")
    cw, ch = img.width // cols, img.height // rows
    out = []
    for i, name in enumerate(names):
        cell = img.crop(((i % cols) * cw, (i // cols) * ch, (i % cols + 1) * cw, (i // cols + 1) * ch))
        box = cell.getchannel("A").point(lambda v: 255 if v >= 16 else 0).getbbox()
        fig = cell.crop(box) if box else cell
        side = max(fig.width, fig.height) + 16
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        canvas.paste(fig, ((side - fig.width) // 2, (side - fig.height) // 2))
        canvas = canvas.resize((size, round(size * canvas.height / canvas.width)), Image.LANCZOS)
        path = PUBLIC / "art/shell" / f"{prefix}-{name}.webp"
        canvas.save(path, "WEBP", quality=88, alpha_quality=90, method=6)
        out.append(path.name)
    return out


def frames(p: Path) -> int:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
         "stream=nb_read_frames", "-of", "csv=p=0", str(p)],
        check=True, capture_output=True, text=True,
    ).stdout
    return int(out.strip())


def frame_diff(p: Path) -> float:
    """Mean absolute difference (0-255) of the last and the first frame, at 320 px."""
    n = frames(p)

    def grab(i: int) -> np.ndarray:
        raw = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", str(p), "-vf", f"select=eq(n\\,{i}),scale=320:180",
             "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            check=True, capture_output=True,
        ).stdout
        return np.frombuffer(raw, np.uint8).astype(np.int16)

    return float(np.abs(grab(n - 1) - grab(0)).mean())


def smooth_loop(src: Path, out: Path) -> float:
    """The clip from JOIN s to its end with its last JOIN s cross-faded into its first JOIN s."""
    ms = import_media.probe(src)[2]
    length = ms / 1000
    body = length - JOIN
    fc = (
        f"[0:v]split[v1][v2];[v1]trim={JOIN}:{length},setpts=PTS-STARTPTS[va];"
        f"[v2]trim=0:{JOIN},setpts=PTS-STARTPTS[vb];"
        f"[va][vb]xfade=transition=fade:duration={JOIN}:offset={body - JOIN:.3f}[v];"
        f"[0:a]asplit[a1][a2];[a1]atrim={JOIN}:{body + JOIN},asetpts=PTS-STARTPTS,"
        f"afade=t=out:st={body - JOIN:.3f}:d={JOIN}[aa];"
        f"[a2]atrim=0:{JOIN},asetpts=PTS-STARTPTS,afade=t=in:d={JOIN},"
        f"adelay={round((body - JOIN) * 1000)}:all=1[ab];"
        f"[aa][ab]amix=inputs=2:duration=first:normalize=0[a]"
    )
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(src), "-filter_complex", fc, "-map", "[v]", "-map", "[a]",
         "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", str(out)],
        check=True,
    )
    return body


def import_shell(base: Path, assets: dict, missing: list[str]) -> None:
    prov = import_stage2.provenance
    shell = PUBLIC / "art/shell"
    for rel, name in (("ui/UI-RO-BOARD-BG.png", "ro-board-bg"), ("ui/KEYART-RO-CARD.png", "keyart-ro-card")):
        src = base / rel
        if not src.exists():
            missing.append(rel)
            continue
        im = Image.open(src).convert("RGB")
        im = im.resize((1536, round(im.height * 1536 / im.width)), Image.LANCZOS)
        im.save(shell / f"{name}.webp", "WEBP", quality=82, method=6)
        print(f"art/shell/{name}.webp {(shell / f'{name}.webp').stat().st_size // 1024} KB")
    assets["ui.ro-board-bg"] = prov({"url": "art/shell/ro-board-bg.webp"}, "ui/UI-RO-BOARD-BG.png", tool=FLOW)
    assets["story.operations.keyart"] = prov({"url": "art/shell/keyart-ro-card.webp"}, "ui/KEYART-RO-CARD.png", tool=FLOW)
    cards = base / "ui/UI-RO-CARDS.png"
    if cards.exists():
        print("cards:", ", ".join(cut_icons(cards, 3, 2, [str(i) for i in range(6)], "ro-card", 360)))
    else:
        missing.append("ui/UI-RO-CARDS.png")
    icons = base / "ui/UI-RO-ICONS-OBJECTIVES.png"
    if icons.exists():
        print("icons:", ", ".join(cut_icons(icons, 3, 2, ICONS, "ro-icon", 160)))
    else:
        missing.append("ui/UI-RO-ICONS-OBJECTIVES.png")


def import_ach(base: Path, missing: list[str]) -> None:
    """M41d: the four Operations achievement icons UI-RO-ACH (#031, 2 x 2) -> icons-ach-ro.webp."""
    src = base / "ui/UI-RO-ACH.png"
    if not src.exists():
        missing.append("ui/UI-RO-ACH.png")
        return
    im = Image.open(src)
    im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
    im = im.resize((768, round(im.height * 768 / im.width)), Image.LANCZOS)
    out = PUBLIC / "art/shell/icons-ach-ro.webp"
    im.save(out, "WEBP", quality=88, method=6)
    print(f"art/shell/icons-ach-ro.webp {out.stat().st_size // 1024} KB")


def import_f01(base: Path, assets: dict, missing: list[str]) -> None:
    import import_stage5_media  # noqa: PLC0415  (title_clip)

    prov = import_stage2.provenance
    story = base / "story/operations"
    clip = story / "RO-F01-duty-room-dusk-title-loop-v1.mp4"
    still = story / "RO-F01-duty-room-dusk-title-loop-start-v1.png"
    if not (clip.exists() and still.exists()):
        missing.append(clip.name)
        return
    before = frame_diff(clip)
    with tempfile.TemporaryDirectory() as tmp:
        looped = Path(tmp) / "ro-f01-looped.mp4"
        smooth_loop(clip, looped)
        after = frame_diff(looped)
        print(f"RO-F01 join: mean frame difference {before:.2f} before, {after:.2f} after")
        video = import_stage5_media.title_clip(looped, "ro-f01-loop")
    # Guo (2026-12-30): its rain read as a river sound on the board, so the loop carries no sound.
    mp4 = PUBLIC / video["mp4"]
    silent = mp4.with_name("ro-f01-loop.silent.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4), "-map", "0:v", "-c:v", "copy", "-an",
                    "-movflags", "+faststart", str(silent)], check=True)
    silent.replace(mp4)
    video = {**video, "audio": False}
    assets["cine.operations.title-loop"] = prov(
        {"url": "media/cine/ro-f01-loop.mp4", "video": video},
        f"story/operations/{clip.name}",
        tool="Google Flow (Veo)",
        edits=(
            f"from {JOIN} s to the end with the last {JOIN} s cross-faded into the first {JOIN} s "
            f"(video and sound; join difference {before:.1f} -> {after:.1f} of 255); 960 px H.264 CRF 30; audio track removed (Guo, 2026-12-30: no rain or water sound on the board)"
        ),
    )
    assets["story.operations.f01-start"] = prov(
        {"url": import_stage2.still(still, "ro-f01-start")}, f"story/operations/{still.name}", tool=FLOW
    )


def head_width(fig: Image.Image) -> int:
    a = np.asarray(fig.getchannel("A")) >= 128
    rows = np.where(a.any(axis=1))[0]
    if len(rows) == 0:
        return 0
    top = int(rows[0])
    band = a[top + 10 : top + 27]
    widths = [int(np.ptp(np.where(r)[0])) + 1 for r in band if r.any()]
    return max(widths) if widths else 0


def import_sheets(base: Path, assets: dict, missing: list[str]) -> list[str]:
    prov = import_stage2.provenance
    names: list[str] = []
    for key, rel, name, cell, target in PEOPLE:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_art.convert(base / rel, name)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel, tool=FLOW)
        names.append(name)
    for key, rel, name, cols, rows, cell, target in PROPS:
        if not (base / rel).exists():
            missing.append(rel)
            continue
        e = import_stage2.grid_sheet(base / rel, name, cols, rows, False)
        e["sheet"]["scale"] = fit(e, cell, target)
        print(f"{key}: cell {cell} {height(e, cell)} px, scale {e['sheet']['scale']} (target {target} px)")
        assets[key] = prov(e, rel, tool=FLOW, edits="75 %")
        names.append(name)
    return names


def defringe(names: list[str]) -> None:
    subprocess.run([sys.executable, str(ROOT / "tools/art/defringe_env.py"), *(f"{n}.webp" for n in names)], cwd=ROOT, check=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for a in manifest["assets"].values():
        url = a.get("url", "")
        p = a.get("provenance")
        if p is None or not any(url == f"art/{n}.webp" for n in names):
            continue
        if "defringe" not in p.get("edits", ""):
            p["edits"] = f"{p['edits']}; {NOTE}" if p.get("edits") else NOTE
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")


def heads(assets: dict) -> None:
    for key, *_ in PEOPLE:
        if key not in assets:
            continue
        cells = assets[key]["sheet"]["cells"]
        ws = [head_width(drawn(assets, key, i)) if c else 0 for i, c in enumerate(cells)]
        base = ws[0] or 1
        flags = [f"{i}:{w}{' !' if w and abs(w / base - 1) > 0.06 else ''}" for i, w in enumerate(ws)]
        print(f"  head {key}: {' '.join(flags)}")


def lineup(assets: dict, out: Path) -> None:
    mtn = ("mountain", drawn(assets, IDLE))
    first = [mtn]
    for key, *_ in PEOPLE:
        if key in assets and key.endswith(("states", "walk")) and "case" not in key:
            first.append((key.split(".")[1].replace("ro-", "") + " " + key.split(".")[-1], drawn(assets, key)))
    rows: list[list[tuple[str, Image.Image]]] = [first[:7], [mtn, *first[7:]]]
    resp = [mtn]
    for key in ("npc.ro-responders.sheet.actions", "npc.ro-lead.sheet.case-walk"):
        if key in assets:
            for c, cell in enumerate(assets[key]["sheet"]["cells"]):
                if cell:
                    resp.append((f"{key.split('.')[-1]} {c}", drawn(assets, key, c)))
    rows.append(resp)
    props = [mtn]
    for key, *_ in PROPS:
        if key in assets:
            for c, cell in enumerate(assets[key]["sheet"]["cells"]):
                if cell:
                    props.append((f"{key.split('.')[-1].replace('ro-', '')} {c}", drawn(assets, key, c)))
    rows.append(props)
    for key, *_ in PEOPLE[:8:2]:
        if key in assets:
            row = [mtn]
            for c, cell in enumerate(assets[key]["sheet"]["cells"]):
                if cell:
                    row.append((f"{key.split('.')[1].replace('ro-', '')} {c}", drawn(assets, key, c)))
            rows.append(row)
    pad = 18
    heights = [max(f.height for _, f in r) + 44 for r in rows]
    w = max(sum(f.width for _, f in r) + pad * (len(r) + 1) for r in rows)
    img = Image.new("RGB", (w, sum(heights) + 24), (236, 232, 222))
    d = ImageDraw.Draw(img)
    y = 14
    for r, h in zip(rows, heights):
        floor_y = y + h - 30
        d.line([(0, floor_y), (w, floor_y)], fill=(90, 90, 90), width=2)
        d.line([(0, floor_y - MOUNTAIN_IDLE), (w, floor_y - MOUNTAIN_IDLE)], fill=(200, 80, 60), width=1)
        d.line([(0, floor_y - px(0.28)), (w, floor_y - px(0.28))], fill=(60, 120, 200), width=1)
        x = pad
        for n, f in r:
            img.paste(f, (x, floor_y - f.height), f)
            d.text((x, floor_y + 6), f"{n} {f.height}px", fill=(30, 30, 30))
            x += f.width + pad
        y += h
    d.text((6, 2), "red: 296 px (Mountain idle)   blue: 83 px (knee height, 0.28)", fill=(30, 30, 30))
    img.save(out)
    print(f"line-up: {out} ({img.width}x{img.height})")


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    only = None
    for a in sys.argv[1:]:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
    want = lambda part: only is None or part in only  # noqa: E731
    out = next((a.split("=", 1)[1] for a in sys.argv[1:] if a.startswith("--lineup=")), None)
    base = Path(args[0]).resolve()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    missing: list[str] = []
    names: list[str] = []
    if want("shell"):
        import_shell(base, assets, missing)
    if want("f01"):
        import_f01(base, assets, missing)
    if want("ach"):
        import_ach(base, missing)
    if want("sheets"):
        names = import_sheets(base, assets, missing)
    manifest["assets"] = dict(sorted(assets.items()))
    size_fixes.apply(manifest["assets"])
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    if names:
        defringe(names)
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    final = json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"]
    if want("sheets"):
        heads(final)
    if out:
        lineup(final, Path(out))
    if missing:
        print("missing:", ", ".join(missing))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
