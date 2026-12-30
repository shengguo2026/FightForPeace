#!/usr/bin/env python3
"""M40f: edits the credits medley *Those Who Built Peace* (Stage 8 spec §24, §27.5) from the
approved cues already installed in the game, one per music family, in campaign order:

| # | Family | Installed cue | Part used |
|---|---|---|---|
| 1 | Stage 1 *Water Held Back* | s8-river-returned-theme (M07 *River Returned*) | opens the medley |
| 2 | Stage 2 | s2-water-became-a-future-interlude | the warm middle |
| 3 | Stage 3 | s3-paths-through-the-mist-ending | |
| 4 | Stage 4 | s4-a-road-chosen-freely-ending | |
| 5 | Stage 5 | s5-what-judgment-left-behind-ending | |
| 6 | Stage 6 | s6-leverage-retained-ending | |
| 7 | Stage 7 | s7-name-behind-ending | |
| 8 | Stage 8 | s8-peace-ending (M06 *Peace Is Built*, last chapter) | closes the medley, faded |

Every part is cut on its own, joined to the next with a 3 s equal-power crossfade, the whole
normalised to -16 LUFS (as the stage scores) and limited to -1 dBTP; MP3 160 kbps. Writes
apps/game/public/media/music/s8-credits-medley.mp3 and the manifest entry
`mus.stage8.credits.medley` with its provenance (every source, cut and edit). Requires ffmpeg.

Usage (from the repository root): python3 tools/audio/build_stage8_medley.py
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MUSIC = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
OUT = MUSIC / "s8-credits-medley.mp3"
FADE = 3.0

# (installed file, start s, length s, family)
PARTS: list[tuple[str, float, float, str]] = [
    ("s8-river-returned-theme.mp3", 0.0, 40.0, "Stage 1, 07 River Returned"),
    ("s2-water-became-a-future-interlude.mp3", 40.0, 28.0, "Stage 2"),
    ("s3-paths-through-the-mist-ending.mp3", 0.0, 26.0, "Stage 3"),
    ("s4-a-road-chosen-freely-ending.mp3", 0.0, 26.0, "Stage 4"),
    ("s5-what-judgment-left-behind-ending.mp3", 0.0, 23.0, "Stage 5"),
    ("s6-leverage-retained-ending.mp3", 0.0, 26.0, "Stage 6"),
    ("s7-name-behind-ending.mp3", 0.0, 26.0, "Stage 7"),
    ("s8-peace-ending.mp3", 0.0, 28.0, "Stage 8, 06 Peace Is Built (last chapter)"),
]


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True,
        capture_output=True,
        text=True,
    )
    return float(out.stdout.strip())


def main() -> None:
    args: list[str] = ["ffmpeg", "-v", "error", "-y"]
    for name, start, length, _ in PARTS:
        args += ["-ss", f"{start}", "-t", f"{length}", "-i", str(MUSIC / name)]
    # Each part as 48 kHz stereo, then a chain of crossfades; the last part fades out.
    chains = [f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo[p{i}]" for i in range(len(PARTS))]
    last = "p0"
    for i in range(1, len(PARTS)):
        out = f"x{i}"
        chains.append(f"[{last}][p{i}]acrossfade=d={FADE}:c1=qsin:c2=qsin[{out}]")
        last = out
    total = sum(p[2] for p in PARTS) - FADE * (len(PARTS) - 1)
    chains.append(
        f"[{last}]afade=t=out:st={total - 6:.2f}:d=6,"
        "loudnorm=I=-16:TP=-1:LRA=11,alimiter=limit=0.89[out]"
    )
    args += ["-filter_complex", ";".join(chains), "-map", "[out]", "-ar", "48000"]
    args += ["-c:a", "libmp3lame", "-b:a", "160k", str(OUT)]
    subprocess.run(args, check=True)
    ms = round(duration(OUT) * 1000)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    sources = "; ".join(
        f"{fam}: media/music/{name} from {start:g} s for {length:g} s" for name, start, length, fam in PARTS
    )
    assets["mus.stage8.credits.medley"] = {
        "url": "media/music/s8-credits-medley.mp3",
        "audio": {"ms": ms},
        "provenance": {
            "source": "the approved cues of all eight music families (APPROVED_VARIANTS.md)",
            "tool": "Google Flow Music (Lyria); edited by Claude with ffmpeg",
            "edits": f"{sources}; 3 s equal-power crossfades, the last 6 s faded; -16 LUFS, -1 dBTP; MP3 160 kbps",
        },
    }
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({ms} ms)")


if __name__ == "__main__":
    main()
