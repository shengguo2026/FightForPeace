#!/usr/bin/env python3
"""M35a: builds the Academy score, *Stone and Current*, from the two approved files (review 23
AC-15; plan docs/superpowers/plans/2026-12-14-m35a-academy-frame.md, decision 10;
music_prompts_academy.md in the pictures repository).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_academy_score.py ../pictures/FightForPeace/music/academy [--plan] [--shift=N]

The same method as tools/audio/build_medicineroad_score.py (and build_storm_score.py, whose
helpers it uses): loops of whole tracked bars with the bar before blended into the last bar,
`once` sections faded out, one linear gain per source file to -16 LUFS. The files were levelled
to -18 LUFS at approval (both measure -18.3 at the build); every other score of the game sits at
-16, so they get +1.9 and +1.8 dB (less where a peak would pass -1 dBFS), as Reedwater's and the
Medicine Road's did.

Key and tempo (lessons C4, S2). Measured at the build (2026-12-22) against the asked:

| Cue | Asked | Measured | Done |
|---|---|---|---|
| M01 The Training Yard | F major, 76 BPM | C major, 99.4 BPM (76 is the tempogram's third pulse) | kept, tracked at 99.4 |
| M02 Practice Rhythm | F major, 100 BPM | C major, 103.4 BPM (68 is a triplet reading) | kept, tracked at 103.4 |

Both cues read C major, so they still share a key and cross-fade cleanly (the point of lesson
C4); a shift of five semitones to F would only colour both. `--shift=N` builds both shifted by N
semitones (pitch only, rubberband) should Guo want F by ear. The cue definitions in
packages/platform/src/media/academy.ts carry the tracked tempi, so the bar-boundary switches
(four bars for M02) fall on the music's own bars.

| Moment | Cue and state | Source |
|---|---|---|
| Academy screen, Free Practice set-up, My Combos | training-yard.menu (loop, 16 bars) | M01 part 1, from 20 s |
| *The Yard Opens*, *Two Paths* | training-yard.story (once, 16 bars, faded) | M01 part 2, the swell from 110 s |
| Demonstration | training-yard.demo (loop, 8 bars) | M01, the sparse zither-and-drone stretch from 88 s |
| Guided Practice, Free Practice, a finished lesson | practice-rhythm.low (loop, 16 bars) | M02 section 1, from 8 s |
| Independent Trial | practice-rhythm.main (loop, 16 bars) | M02 section 2, from 60 s |
| Mastery Goal | practice-rhythm.mastery (loop, 16 bars) | M02 section 3, from 125 s |

Stingers (2 to 5 s: the whole bars that fit in STING_MAX at the cue's tempo from the strongest
onset in a 12 s window, faded): practised (end of M02 section 1), certified (end of section 2),
mastered (end of section 3), technique acquired (section 3's flute figure), try again (one bar
of section 1, 6 dB softer: encouraging, never a buzzer), course opened (M01 part 1, the bell)
and achievement (M01's ending).

Writes apps/game/public/media/music/ac-*.mp3 and the manifest entries
`mus.academy.<cue>.<state>` and `mus.academy.sting.<role>`. `--plan` prints the sections
without writing. Requires numpy, librosa, soundfile and ffmpeg (with rubberband for --shift).
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import librosa
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_storm_score as storm  # noqa: E402  (loudness, analyse, fade, build)
import build_medicineroad_score as mr  # noqa: E402  (write, shifted)

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SR = storm.SR
TARGET_LUFS = storm.TARGET_LUFS

FILES = {"M01": "01_The Training Yard.mp3", "M02": "02_Practice Rhythm.mp3"}
# The tempo measured at the build (the beat tracker's start, lesson S2).
TEMPO = {"M01": 99, "M02": 103}

# id suffix -> (source, kind, start s, bars).
PLAN: dict[str, tuple[str, str, float, int]] = {
    "training-yard.menu": ("M01", "loop", 20.0, 16),
    "training-yard.story": ("M01", "once", 110.0, 16),
    "training-yard.demo": ("M01", "loop", 88.0, 8),
    "practice-rhythm.low": ("M02", "loop", 8.0, 16),
    "practice-rhythm.main": ("M02", "loop", 60.0, 16),
    "practice-rhythm.mastery": ("M02", "loop", 125.0, 16),
}

# role -> (source, window start s, longest s, gain dB).
STINGERS: dict[str, tuple[str, float, float, float]] = {
    "practised": ("M02", 46.0, 4.8, 0.0),
    "certified": ("M02", 98.0, 4.8, 0.0),
    "mastered": ("M02", 156.0, 4.8, 0.0),
    "technique": ("M02", 138.0, 4.8, 0.0),
    "retry": ("M02", 20.0, 2.5, -6.0),
    "course": ("M01", 30.0, 4.9, 0.0),
    "achievement": ("M01", 150.0, 4.9, 0.0),
}


def sting(y: np.ndarray, onset: np.ndarray, beats: np.ndarray, start: float, bpm: float, longest: float):
    """Whole bars at `bpm` that fit in `longest` s (at least one, cut to it), from the strongest
    onset in a 12 s window, snapped to a beat, faded."""
    n = y.shape[1] / SR
    lo, hi = librosa.time_to_frames([start, min(n - longest, start + 12)], sr=SR)
    f = lo + int(np.argmax(onset[lo:hi]))
    t0 = float(librosa.frames_to_time(f, sr=SR))
    t0 = float(beats[beats <= t0 + 0.02].max(initial=t0)) if len(beats) else t0
    bar = 4 * 60 / bpm
    length = min(longest, max(1, int(longest / bar)) * bar)
    seg = y[:, int(t0 * SR) : int((t0 + length) * SR)].copy()
    tail = int(min(0.8, length / 3) * SR)
    seg[:, -tail:] *= storm.fade(tail, True)
    seg[:, :64] *= storm.fade(64, False)
    return seg, {"start": round(t0, 3), "ms": round(seg.shape[1] / SR * 1000)}


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    src = Path(args[0]).resolve()
    plan_only = "--plan" in sys.argv
    semis = next((int(a.split("=", 1)[1]) for a in sys.argv[1:] if a.startswith("--shift=")), 0)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    cache: dict[str, tuple] = {}
    report: dict[str, dict] = {}
    tmpdir = tempfile.TemporaryDirectory()
    tmp = Path(tmpdir.name)

    def load(code: str):
        if code not in cache:
            path = src / FILES[code]
            if semis:
                path = mr.shifted(path, semis, tmp)
            y, _ = librosa.load(path, sr=SR, mono=False)
            y = np.atleast_2d(y)
            if y.shape[0] == 1:
                y = np.vstack([y, y])
            tempo, beats, onset = storm.analyse(y, TEMPO[code])
            lufs, _tp = storm.loudness(path)
            gain = 10 ** ((TARGET_LUFS - lufs) / 20)
            peak = float(np.abs(y).max())
            gain = min(gain, 10 ** (-1 / 20) / max(peak, 1e-6))
            cache[code] = (y * gain, tempo, beats, onset, gain)
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS -> gain {20 * np.log10(gain):+.1f} dB, shift {semis:+d}")
        return cache[code]

    def entry(name: str, code: str, edits: str, ms: int) -> dict:
        return {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": ms},
            "provenance": {
                "source": f"music/academy/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    shift_note = f"pitch {semis:+d} semitones (tempo kept); " if semis else ""
    for key, (code, kind, start, bars) in PLAN.items():
        y, tempo, beats, onset, gain = load(code)
        seg, info = storm.build(code, kind, start, bars, y, beats, onset)
        info["kind"] = kind
        report[key] = info
        print(f"  {key}: {info}")
        if plan_only:
            continue
        name = f"ac-{key.replace('.', '-')}"
        mr.write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        else:
            edits = f"{bars} bars from {info['start']} s, faded out"
        assets[f"mus.academy.{key}"] = entry(
            name, code, f"{shift_note}{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps", info["ms"]
        )
    for role, (code, start, longest, db) in STINGERS.items():
        y, tempo, beats, onset, gain = load(code)
        seg, info = sting(y, onset, beats, start, round(tempo), longest)
        seg *= 10 ** (db / 20)
        report[f"sting.{role}"] = info
        print(f"  sting.{role}: {info}")
        if plan_only:
            continue
        name = f"ac-sting-{role}"
        mr.write(seg, OUT / f"{name}.mp3")
        soft = f", {db:+.0f} dB" if db else ""
        assets[f"mus.academy.sting.{role}"] = entry(
            name,
            code,
            f"{shift_note}whole bars at {round(tempo)} BPM from the onset at {info['start']} s, under {longest:g} s, "
            f"faded{soft}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
            info["ms"],
        )
    tmpdir.cleanup()
    if plan_only:
        return
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
