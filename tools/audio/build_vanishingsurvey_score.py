#!/usr/bin/env python3
"""M37a: builds the *Vanishing Survey* score, *Lines That Must Remain*, from the ten approved
"Use" files (spec 1.1 §29, §34.6; M37a plan decision 8).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_vanishingsurvey_score.py ../pictures/FightForPeace/music/vanishingsurvey

The same method as tools/audio/build_stage6_score.py (and build_storm_score.py, whose helpers
it uses): loops of whole tracked bars with the bar before blended into the last bar, `once`
sections faded out, one linear gain per source file to -16 LUFS. The files were approved at
about -14.5 LUFS and are lowered; every file is limited to -1 dBFS.

Keys (lesson C4), measured at the build; nothing is shifted:

| Cue | Asked | Measured | Done |
|---|---|---|---|
| M01 The Missing Measure | B minor | D major (its relative major), about 81 BPM | kept |
| M02 False Consignment / Market of Many Hands | B minor | B minor, then A major, 117.5 | kept; both parts from one file |
| M03 Above the Old Cable / The Sorting Hall | B minor | B minor, 117.5 | kept; part 2 after the 2:00 dip |
| 04A-04E Ivo Serrin's phases and custody | F-sharp minor | F-sharp minor (04D reads C-sharp major), 130 | the standalone files (VS-12) |
| M04 The Broker's Last Lift (long) | F-sharp minor | C-sharp minor through its middle | three stingers only |
| M05 Every Line Restored | B minor to D major | B minor to D, about 70 | kept |

| Moment | Cue and state | Source |
|---|---|---|
| Hub case page, briefing | missing-measure.brief (loop) | M01, the quiet opening |
| *Lines That Protect* | missing-measure.intro (the first 27 s, faded) | M01 |
| Depot and its exercise | missing-measure.depot | M01, the steadier middle |
| Yard, *The Warning Bench* | false-consignment.yard | M02 part 1 |
| Market | false-consignment.market (*Market of Many Hands*) | M02 part 2 |
| Incline, cable-car rides | above-the-old-cable.incline | M03 part 1 |
| *Routes in the Margin*, Station | above-the-old-cable.station (*The Sorting Hall*) | M03 part 2 |
| *Reinforced Inventory* | brokers-last-lift.inventory | 04A |
| *Appraiser's Counter* | brokers-last-lift.counter | 04B |
| *The Last Cable* | brokers-last-lift.last-cable | 04C |
| *Final Appraisal* | brokers-last-lift.final | 04D |
| Custody | brokers-last-lift.custody (from 5.8 s, faded) | 04E |
| *Every Line Restored* | every-line-restored.coda (whole, from the first beat after the 1.3 s silent lead-in) | M05 |
| Results, Museum | every-line-restored.ending (loop) | M05, part 2 |

Fifteen stingers (each under 3 s: the whole bars that fit in 2.9 s at the cue's tempo, faded;
none like a warning, none different for a genuine case and a decoy): checkpoint, manifest
read, encounter cleared, case resolved, recovery tagged, group cleared, branch complete, cart
locked, Station Sealed, phase change, safety brake, Resolve broken, rank awarded, Atlas layer
added, preview recorded. Gameplay cue switching is wired in M37d.

Writes apps/game/public/media/music/vs-*.mp3 and the manifest entries
`mus.vanishing-survey.<cue>.<state>` and `mus.vanishing-survey.sting.<role>`. `--plan` prints
the sections without writing. Requires numpy, librosa, soundfile and ffmpeg.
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
    "M01": "01_The Missing Measure.mp3",
    "M02": "02_False Consignment.mp3",
    "M03": "03_Above the Old Cable.mp3",
    "M04": "04_Ivo Serrin_The Broker's Last Lift.mp3",
    "M04A": "04A_Reinforced Inventory.mp3",
    "M04B": "04B_Appraiser's Counter.mp3",
    "M04C": "04C_The Last Cable.mp3",
    "M04D": "04D_Final Appraisal.mp3",
    "M04E": "04E_Custody.mp3",
    "M05": "05_Every Line Restored.mp3",
}

# The tempo asked in the music prompt file (the beat tracker's start, lesson S2).
TEMPO = {"M01": 80, "M02": 116, "M03": 116, "M04": 130, "M04A": 130, "M04B": 130, "M04C": 130,
         "M04D": 130, "M04E": 130, "M05": 72}

# Semitones (none: see the key table above).
SHIFT: dict[str, int] = {}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "missing-measure.brief": ("M01", "loop", 20.0, 12, None),
    "missing-measure.intro": ("M01", "once", 0.0, None, 27.0),
    "missing-measure.depot": ("M01", "loop", 60.0, 16, None),
    "false-consignment.yard": ("M02", "loop", 8.0, 32, None),
    "false-consignment.market": ("M02", "loop", 130.0, 32, None),
    "above-the-old-cable.incline": ("M03", "loop", 10.0, 32, None),
    "above-the-old-cable.station": ("M03", "loop", 136.0, 24, None),
    "brokers-last-lift.inventory": ("M04A", "loop", 8.0, 32, None),
    "brokers-last-lift.counter": ("M04B", "loop", 20.0, 32, None),
    "brokers-last-lift.last-cable": ("M04C", "loop", 2.0, 24, None),
    "brokers-last-lift.final": ("M04D", "loop", 8.0, 32, None),
    "brokers-last-lift.custody": ("M04E", "tail", 5.8, None, 22.0),
    "every-line-restored.coda": ("M05", "once", 1.3, None, None),
    "every-line-restored.ending": ("M05", "loop", 100.0, 12, None),
}

# role -> (source, window start s; negative: seconds before the end).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("M01", 60.0),
    "manifest": ("M01", -20.0),
    "cleared": ("M02", 40.0),
    "resolved": ("M02", 60.0),
    "tagged": ("M02", 150.0),
    "group": ("M02", 170.0),
    "branch": ("M03", -25.0),
    "cart": ("M03", 50.0),
    "sealed": ("M03", 160.0),
    "phase": ("M04", 60.0),
    "brake": ("M04C", 40.0),
    "resolve": ("M04", 200.0),
    "rank": ("M05", 150.0),
    "atlas": ("M05", 170.0),
    "preview": ("M05", 185.0),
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
                "source": f"music/vanishingsurvey/{FILES[code]}",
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
        name = f"vs-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "tail":
            edits = f"{cap:.0f} s from {start} s, faded out over 3 s"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.vanishing-survey.{key}"] = entry(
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
        name = f"vs-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.vanishing-survey.sting.{role}"] = entry(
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
