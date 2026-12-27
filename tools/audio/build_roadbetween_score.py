#!/usr/bin/env python3
"""M38a: builds the *Road Between* score, *Three Paths, One Road*, from the seven approved "Use"
files (spec 1.0 §12; M38a plan decision 10; Pictures APPROVED_VARIANTS.md, music review of
2026-12-22).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_roadbetween_score.py ../pictures/FightForPeace/music/roadbetween

The same method as tools/audio/build_vanishingsurvey_score.py (and build_storm_score.py, whose
helpers it uses): loops of whole tracked bars with the bar before blended into the last bar,
`once` sections faded out, one linear gain per source file to -16 LUFS. The files were approved at
about -14.5 LUFS and are lowered; every file is limited to -1 dBFS.

Keys (lesson C4; the estimates of the music review): kept as delivered, except 03B, which is
shifted down one semitone so that *No Guide Left* meets *Toll of the Staff* (03A, B minor) in the
same key at the warned disarm, as the review allowed.

| Cue | Asked | Measured at approval | Done |
|---|---|---|---|
| M01 The First Contract | F minor, 80 | A minor to C major, about 80 | kept |
| M02 Over the Old Pass / Lantern Shelter | F minor, 112 | D minor, 112 | kept; both parts from one file |
| 03A Toll of the Staff | B-flat minor, 128 | B minor, 128 | kept |
| 03B No Guide Left | B-flat minor, 128 | C major (a semitone above 03A) | -1 semitone |
| 03C Custody | | E minor | kept |
| M03 The Pass Keeper's Toll (long) | B-flat minor, 128 | B minor | three stingers only |
| M04 Nothing Taken, Nothing Owed | F minor to A-flat major, 72 | F major, 72 | kept |

| Moment | Cue and state | Source |
|---|---|---|
| Hub page, briefing | first-contract.brief (loop) | M01, the quiet opening |
| *The First Contract* | first-contract.intro (the first 30 s, faded) | M01 |
| Caravan Camp | first-contract.camp (loop) | M01, the steadier middle |
| Gorge, bridge, Cache Hut | old-pass.gorge (loop) | M02 part 1 |
| Lantern Pass | old-pass.shelter (loop, *Lantern Shelter*) | M02 part 2, after the lift at 1:30 |
| *Toll of the Staff* | pass-keeper.toll (loop) | 03A |
| *No Guide Left* | pass-keeper.no-guide (loop) | 03B, one semitone down |
| Custody | pass-keeper.custody (once, its silent tail cut) | 03C |
| *Nothing Taken, Nothing Owed* | nothing-taken.coda (once, whole, the silent tail cut) | M04 |
| Results, Museum | nothing-taken.ending (loop) | M04, part 2 |

Twelve stingers (each under 3 s: the whole bars that fit in 2.9 s at the cue's tempo, faded;
none like a warning): checkpoint, encounter cleared, crate secured, crate recovered, rocks
cleared, truck repaired, travellers safe, branch complete, phase change, disarm, Resolve broken,
rank awarded. Gameplay cue switching is wired in M38d.

Writes apps/game/public/media/music/rb-*.mp3 and the manifest entries
`mus.road-between.<cue>.<state>` and `mus.road-between.sting.<role>`. `--plan` prints the
sections without writing. Requires numpy, librosa, soundfile and ffmpeg (with rubberband).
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

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SR = storm.SR
TARGET_LUFS = storm.TARGET_LUFS

FILES = {
    "M01": "01_The First Contract.mp3",
    "M02": "02_Over the Old Pass.mp3",
    "M03": "03_Ren Qiao_The Pass Keeper's Toll.mp3",
    "M03A": "03A_Toll of the Staff.mp3",
    "M03B": "03B_No Guide Left.mp3",
    "M03C": "03C_Custody.mp3",
    "M04": "04_Nothing Taken, Nothing Owed.mp3",
}

# The tempo asked in the music prompt file (the beat tracker's start, lesson S2).
TEMPO = {"M01": 80, "M02": 112, "M03": 128, "M03A": 128, "M03B": 128, "M03C": 128, "M04": 72}

# Semitones: 03B down one to meet 03A at the disarm (see the key table above).
SHIFT: dict[str, int] = {"M03B": -1}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "first-contract.brief": ("M01", "loop", 10.0, 8, None),
    "first-contract.intro": ("M01", "once", 0.0, None, 30.0),
    "first-contract.camp": ("M01", "loop", 60.0, 16, None),
    "old-pass.gorge": ("M02", "loop", 10.0, 32, None),
    "old-pass.shelter": ("M02", "loop", 92.0, 32, None),
    "pass-keeper.toll": ("M03A", "loop", 5.0, 32, None),
    "pass-keeper.no-guide": ("M03B", "loop", 15.0, 32, None),
    "pass-keeper.custody": ("M03C", "once", 0.0, None, 28.8),
    "nothing-taken.coda": ("M04", "once", 0.0, None, 206.5),
    "nothing-taken.ending": ("M04", "loop", 100.0, 12, None),
}

# role -> (source, window start s; negative: seconds before the end).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("M01", 60.0),
    "cleared": ("M02", 40.0),
    "crate-secured": ("M01", -25.0),
    "crate-recovered": ("M02", 150.0),
    "rocks": ("M02", 60.0),
    "repaired": ("M02", 170.0),
    "travellers": ("M01", 90.0),
    "branch": ("M04", 150.0),
    "phase": ("M03", 60.0),
    "disarm": ("M03", 120.0),
    "resolve": ("M03", 200.0),
    "rank": ("M04", 185.0),
}
STING_MAX = 2.9


def sting(y: np.ndarray, onset: np.ndarray, beats: np.ndarray, start: float, bpm: float):
    """The whole bars at `bpm` that fit in STING_MAX s (at least one, cut to STING_MAX), from
    the strongest onset in a 12 s window, snapped to a beat, faded."""
    n = y.shape[1] / SR
    s0 = start if start >= 0 else max(0.0, n + start - 3.0)
    lo, hi = librosa.time_to_frames([s0, min(n - 3.0, s0 + 12)], sr=SR)
    f = lo + int(np.argmax(onset[lo:hi]))
    t0 = float(librosa.frames_to_time(f, sr=SR))
    t0 = float(beats[beats <= t0 + 0.02].max(initial=t0)) if len(beats) else t0
    bar = 4 * 60 / bpm
    length = min(STING_MAX, max(1, int(STING_MAX / bar)) * bar)
    seg = y[:, int(t0 * SR) : int((t0 + length) * SR)].copy()
    tail = int(0.4 * SR)
    seg[:, -tail:] *= storm.fade(tail, True)
    seg[:, :64] *= storm.fade(64, False)
    return seg, {"start": round(t0, 3), "ms": round(seg.shape[1] / SR * 1000)}


def write(seg: np.ndarray, dst: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        sf.write(wav, seg.T, SR, subtype="PCM_16")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)],
            check=True,
        )


def shifted(path: Path, semis: int, tmp: Path) -> Path:
    """The file pitch-shifted by `semis` semitones, tempo and length unchanged (rubberband)."""
    out = tmp / f"{path.stem}_shift{semis:+d}.wav"
    ratio = 2 ** (semis / 12)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(path), "-af", f"rubberband=pitch={ratio:.6f}:formant=preserved", "-ar", str(SR), str(out)],
        check=True,
    )
    return out


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    src = Path(args[0]).resolve()
    plan_only = "--plan" in sys.argv
    no_shift = "--no-shift" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    cache: dict[str, tuple] = {}
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    report: dict[str, dict] = {}
    tmpdir = tempfile.TemporaryDirectory()
    tmp = Path(tmpdir.name)

    def load(code: str):
        if code not in cache:
            path = src / FILES[code]
            semis = 0 if no_shift else SHIFT.get(code, 0)
            if semis:
                path = shifted(path, semis, tmp)
            y, _ = librosa.load(path, sr=SR, mono=False)
            y = np.atleast_2d(y)
            if y.shape[0] == 1:
                y = np.vstack([y, y])
            tempo, beats, onset = storm.analyse(y, TEMPO[code])
            lufs, _tp = storm.loudness(path)
            gain = 10 ** ((TARGET_LUFS - lufs) / 20)
            peak = float(np.abs(y).max())
            gain = min(gain, 10 ** (-1 / 20) / max(peak, 1e-6))
            cache[code] = (y * gain, tempo, beats, onset, gain, semis)
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS -> gain {20 * np.log10(gain):+.1f} dB, shift {semis:+d}")
        return cache[code]

    def entry(name: str, code: str, edits: str, ms: int) -> dict:
        return {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": ms},
            "provenance": {
                "source": f"music/roadbetween/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    def shift_note(semis: int) -> str:
        return f"pitch {semis:+d} semitones (tempo kept); " if semis else ""

    for key, (code, kind, start, bars, cap) in PLAN.items():
        y, tempo, beats, onset, gain, semis = load(code)
        if kind == "tail":
            # A section from a set time (custody: the quiet end), `cap` s, faded over 3 s.
            seg = y[:, int(start * SR) : int((start + cap) * SR)].copy()
            tail = int(3.0 * SR)
            seg[:, -tail:] *= storm.fade(tail, True)
            seg[:, :64] *= storm.fade(64, False)
            info = {"start": start, "ms": round(seg.shape[1] / SR * 1000)}
        elif kind == "once" and bars is None and start == 0.0:
            seg = y.copy()
            if cap is not None:
                seg = seg[:, : int(cap * SR)]
                tail = int(3.0 * SR)
                seg[:, -tail:] *= storm.fade(tail, True)
            info = {"start": 0.0, "ms": round(seg.shape[1] / SR * 1000)}
        else:
            seg, info = storm.build(code, kind, start, bars, y, beats, onset)
        info["kind"] = kind
        report[key] = info
        print(f"  {key}: {info}")
        if plan_only:
            continue
        name = f"rb-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "tail":
            edits = f"{cap:.0f} s from {start} s, faded out over 3 s"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.road-between.{key}"] = entry(
            name,
            code,
            f"{shift_note(semis)}{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
            info["ms"],
        )
    for role, (code, start) in STINGERS.items():
        y, tempo, beats, onset, gain, semis = load(code)
        seg, info = sting(y, onset, beats, start, round(tempo))
        report[f"sting.{role}"] = info
        print(f"  sting.{role}: {info}")
        if plan_only:
            continue
        name = f"rb-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.road-between.sting.{role}"] = entry(
            name,
            code,
            f"{shift_note(semis)}whole bars at {round(tempo)} BPM from the onset at {info['start']} s, under 3 s, faded; "
            f"{20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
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
