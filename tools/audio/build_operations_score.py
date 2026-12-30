#!/usr/bin/env python3
"""M41a: builds the Random Operations score from the four approved "Use" files (review 35 RO-20;
plan docs/superpowers/plans/2026-12-30-m41a-random-operations-frame-and-generator.md, decision 6;
music_prompts_random_operations.md and APPROVED_VARIANTS.md, music review of 2026-12-22, in the
pictures repository).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_operations_score.py ../pictures/FightForPeace/music/operations [--plan]

The same method as tools/audio/build_academy_score.py (and build_storm_score.py, whose helpers it
uses): loops of whole tracked bars with the bar before blended into the last bar, `once`
sections faded out, one linear gain per source file to -16 LUFS. The files were approved at
-14.5 LUFS with true peaks up to +0.8 dBTP, so they are lowered by about 1.5 dB and every output
goes through a look-ahead limiter at -1.5 dBFS before the MP3 encoder; the build measures each
written file and fails above -1 dBTP (the edit asked for at approval).

Keys and tempi (lessons C4, S2), as measured at the build (2026-12-30), all kept as delivered:

| Cue | Asked | Measured | Done |
|---|---|---|---|
| M01 Operations Board | A-flat major, 88 | F major with a D minor turn, lift to C and G near the end; 90 | kept, tracked at 90 |
| M02 Five Waves, One Stand | F minor, 132 | A minor with C major passages; 132 (130 at approval) | kept, tracked at 132 |
| M03 Until Help Arrives (v2) | B-flat minor, 112 | E-flat minor, B major from about 1:15; 110 | kept, tracked at 110 |
| M04 Field Secured / Safe Transfer | A-flat major, 84 | B minor to D major; 84 | kept, tracked at 84 |

No two of these cues cross-fade in the same key by design: the board's part 2 ends on an open
chord before a stage loads, and the results follow a fade. F major into A minor and A minor into
B minor (the reviewed transitions) sit well enough to keep the delivered keys.

| Moment | Cue and state | Source |
|---|---|---|
| Board, briefing | ops.board.loop (loop, 16 bars) | M01 part 1, the quiet opening from 16 s |
| Defeat generated | ops.board.assembled (once, 12 bars, faded) | M01 part 2 from 120 s |
| Safeguard generated | ops.board.assigned (once, 12 bars, faded) | M01 part 3, the lift toward C and G, from 165 s |
| Intermission | ops.waves.intermission (loop, 8 bars) | M02, the sparse opening |
| Waves 1-2 | ops.waves.first-contact (loop, 16 bars) | M02 section 1 from 16 s |
| Wave 3 | ops.waves.pressure-rising (loop, 16 bars) | M02 section 2 from 102 s |
| Wave 4 | ops.waves.breakpoint (loop, 16 bars) | M02 section 3 from 165 s |
| Wave 5 | ops.waves.final-wave (loop, 16 bars) | M02 section 4 from 238 s |
| Safeguard phase 1 | ops.help.perimeter (loop, 16 bars) | M03 v2 section 1 from 22 s |
| Phase 2, first pressure | ops.help.threats (loop, 16 bars) | M03 v2 section 2 from 88 s |
| Phase 2, sustained | ops.help.hold-the-line (loop, 16 bars) | M03 v2 section 3 from 150 s |
| Phase 3, extraction | ops.help.extraction (loop, 16 bars) | M03 v2 section 4, the brighter B major, from 210 s |
| Defeat cleared | ops.secured.field-secured (loop, 16 bars) | M04 part 1 from 8 s |
| Safeguard cleared | ops.secured.safe-transfer (loop, 12 bars) | M04 part 2 from 101 s |

The four Safeguard sections of M03 v2 were set from the build's structure analysis
(agglomerative segments at 52, 87, 205 and 261 s, the key moving to B major from about 1:15):
section 1 to about 85 s, section 2 to about 148 s, section 3 to about 207 s, section 4 to the
quieter ending at about 261 s.

Stingers (under 3 s: the whole bars that fit in 2.9 s at the cue's tempo from the strongest onset
in a 12 s window, faded; none like a warning, both *Regroup and Retry* 6 dB softer).

Writes apps/game/public/media/music/ops-*.mp3 and the manifest entries `mus.ops.<cue>.<state>`
and `mus.ops.sting.<role>`. `--plan` prints the sections without writing. Requires numpy,
librosa, soundfile and ffmpeg.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_storm_score as storm  # noqa: E402  (loudness, analyse, fade, build)
import build_academy_score as academy  # noqa: E402  (sting)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SR = storm.SR
TARGET_LUFS = storm.TARGET_LUFS
LIMIT_DBFS = -1.5
MAX_TP = -1.0

FILES = {
    "M01": "01_Operations Board.mp3",
    "M02": "02_Five Waves One Stand.mp3",
    "M03": "03_Until Help Arrives_v2.mp3",
    "M04": "04_Field Secured_Safe Transfer.mp3",
}
# The tempo the beat tracker starts from; the tracked loops read 90, 132, 110 and 84 BPM.
TEMPO = {"M01": 90, "M02": 132, "M03": 110, "M04": 84}

# id suffix -> (source, kind, start s, bars).
PLAN: dict[str, tuple[str, str, float, int]] = {
    "board.loop": ("M01", "loop", 16.0, 16),
    "board.assembled": ("M01", "once", 120.0, 12),
    "board.assigned": ("M01", "once", 165.0, 12),
    "waves.intermission": ("M02", "loop", 2.0, 8),
    "waves.first-contact": ("M02", "loop", 16.0, 16),
    "waves.pressure-rising": ("M02", "loop", 102.0, 16),
    "waves.breakpoint": ("M02", "loop", 165.0, 16),
    "waves.final-wave": ("M02", "loop", 238.0, 16),
    "help.perimeter": ("M03", "loop", 22.0, 16),
    "help.threats": ("M03", "loop", 88.0, 16),
    "help.hold-the-line": ("M03", "loop", 150.0, 16),
    "help.extraction": ("M03", "loop", 210.0, 16),
    "secured.field-secured": ("M04", "loop", 8.0, 16),
    "secured.safe-transfer": ("M04", "loop", 101.0, 12),
}

# role -> (source, window start s, gain dB).
STINGERS: dict[str, tuple[str, float, float]] = {
    "generated": ("M01", 30.0, 0.0),
    "saved": ("M01", 60.0, 0.0),
    "wave-start": ("M02", 16.0, 0.0),
    "wave-cleared": ("M02", 88.0, 0.0),
    "cache": ("M02", 2.0, 0.0),
    "captain": ("M02", 270.0, 0.0),
    "retry-defeat": ("M02", 20.0, -6.0),
    "perimeter": ("M03", 72.0, 0.0),
    "interrupted": ("M03", 100.0, 0.0),
    "stabilized": ("M03", 170.0, 0.0),
    "responders": ("M03", 262.0, 0.0),
    "retry-safeguard": ("M03", 22.0, -6.0),
    "rank": ("M04", 56.0, 0.0),
    "achievement": ("M04", 125.0, 0.0),
}
STING_MAX = 2.9


def write(seg: np.ndarray, dst: Path) -> float:
    """Limits to LIMIT_DBFS (5 ms look-ahead), encodes MP3 160 kbps, returns the file's true peak."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        sf.write(wav, seg.T, SR, subtype="FLOAT")
        limit = 10 ** (LIMIT_DBFS / 20)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af",
             f"alimiter=limit={limit:.4f}:attack=5:release=60:level=disabled",
             "-c:a", "libmp3lame", "-b:a", "160k", str(dst)],
            check=True,
        )
    _lufs, tp = storm.loudness(dst)
    if tp > MAX_TP:
        raise SystemExit(f"{dst.name}: true peak {tp:.2f} dBTP above {MAX_TP}")
    return tp


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    src = Path(args[0]).resolve()
    plan_only = "--plan" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    cache: dict[str, tuple] = {}
    report: dict[str, dict] = {}

    def load(code: str):
        if code not in cache:
            path = src / FILES[code]
            y, _ = librosa.load(path, sr=SR, mono=False)
            y = np.atleast_2d(y)
            if y.shape[0] == 1:
                y = np.vstack([y, y])
            tempo, beats, onset = storm.analyse(y, TEMPO[code])
            lufs, tp = storm.loudness(path)
            gain = 10 ** ((TARGET_LUFS - lufs) / 20)
            cache[code] = (y * gain, tempo, beats, onset, gain)
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS, {tp:+.1f} dBTP -> gain {20 * np.log10(gain):+.1f} dB")
        return cache[code]

    def entry(name: str, code: str, edits: str, ms: int) -> dict:
        return {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": ms},
            "provenance": {
                "source": f"music/operations/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    level = f"to {TARGET_LUFS:.0f} LUFS, limited at {LIMIT_DBFS:g} dBFS (true peak under {MAX_TP:g} dBTP); MP3 160 kbps"
    for key, (code, kind, start, bars) in PLAN.items():
        y, tempo, beats, onset, gain = load(code)
        seg, info = storm.build(code, kind, start, bars, y, beats, onset)
        info["kind"] = kind
        report[key] = info
        if plan_only:
            print(f"  {key}: {info}")
            continue
        name = f"ops-{key.replace('.', '-')}"
        info["tp"] = round(write(seg, OUT / f"{name}.mp3"), 2)
        print(f"  {key}: {info}")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        else:
            edits = f"{bars} bars from {info['start']} s, faded out"
        assets[f"mus.ops.{key}"] = entry(name, code, f"{edits}; {20 * np.log10(gain):+.1f} dB {level}", info["ms"])
    for role, (code, start, db) in STINGERS.items():
        y, tempo, beats, onset, gain = load(code)
        bpm = TEMPO[code]
        seg, info = academy.sting(y, onset, beats, start, bpm, STING_MAX)
        seg = seg * 10 ** (db / 20)
        report[f"sting.{role}"] = info
        if plan_only:
            print(f"  sting.{role}: {info}")
            continue
        name = f"ops-sting-{role}"
        info["tp"] = round(write(seg, OUT / f"{name}.mp3"), 2)
        print(f"  sting.{role}: {info}")
        soft = f", {db:+.0f} dB" if db else ""
        assets[f"mus.ops.sting.{role}"] = entry(
            name,
            code,
            f"whole bars at {bpm} BPM from the onset at {info['start']} s, under {STING_MAX:g} s, faded{soft}; "
            f"{20 * np.log10(gain):+.1f} dB {level}",
            info["ms"],
        )
    if plan_only:
        return
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
