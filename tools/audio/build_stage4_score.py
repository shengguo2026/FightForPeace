#!/usr/bin/env python3
"""M31c: builds the Stage 4 score (*Burden of Blood*) from the approved cues.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_stage4_score.py ../pictures/FightForPeace/music/stage4 [--plan]

The same method as tools/audio/build_storm_score.py: loops of whole tracked bars with the bar
before blended into the last bar, `once` sections faded out, one linear gain per source file
to -16 LUFS (the approved files are levelled to about -18 LUFS; APPROVED_VARIANTS.md Stage 4).
Five generations cover the seven cues of spec §17.2 (review 13, S4-12): *Doubt at the
Waystation* is the low passage of *Records in Transit* (0:20-1:00), and *Kael · Inherited
Weight* is one file cut into Measured Pursuit (0:00-1:16), Chain Control (1:16-1:40),
Burdened Resolve (the heavier end of that block, 1:40-2:05) and the capture ending (2:06-).

Stingers (music_prompts_stage4.md, "Stingers"): each is two bars of its source's tempo from
the strongest onset after a phrase point, 0.4 s faded tail: checkpoint and convoy released
(M01), encounter cleared, recorder recovered and safe dismount (M02, the last from its low
passage), rival withdraws (M03's withdrawal phrase), evidence authenticated (M05A part 1) and
branch complete (M05B). Kael's phase changes (Chain Control, Burdened Resolve) and his capture
are stingers of his own cue, two bars on its 126 BPM grid, as Garran's are.

Writes apps/game/public/media/music/s4-*.mp3 and the manifest entries
`mus.stage4.<cue>.<state>` and `mus.stage4.sting.<role>`. `--plan` prints the sections
without writing. Requires numpy, librosa, soundfile and ffmpeg.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SR = 44100
TARGET_LUFS = -16.0

FILES = {
    "01": "01_Records in Transit.mp3",
    "02": "02_Wheels under Pressure.mp3",
    "03": "03_Three Who Stand Together.mp3",
    "04": "04_Kael_Inherited Weight.mp3",
    "05A": "05A_Truth under Seal.mp3",
    "05B": "05B_A Road Chosen Freely.mp3",
}

# Starting tempo of the beat tracker (APPROVED_VARIANTS.md: the measured tempi).
TEMPO = {"01": 112, "02": 116, "03": 103, "04": 126, "05A": 74, "05B": 74}

# id suffix -> (source, kind, start s, bars or None, end s or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "records-in-transit.title": ("01", "loop", 8.0, 16, None),
    "records-in-transit.brief": ("01", "loop", 20.0, 16, None),
    "records-in-transit.explore": ("01", "loop", 62.0, 32, None),
    "wheels-under-pressure.combat": ("02", "loop", 25.0, 32, None),
    "wheels-under-pressure.pursuit": ("02", "loop", 92.0, 32, None),
    "wheels-under-pressure.low": ("02", "loop", 115.0, 12, None),
    "three-who-stand-together.opening": ("03", "once", 0.0, None, 75.0),
    "three-who-stand-together.rival": ("03", "loop", 72.0, 16, None),
    "three-who-stand-together.withdraw": ("03", "once", 125.0, None, None),
    "kael-inherited-weight.pursuit": ("04", "loop", 8.0, 32, None),
    "kael-inherited-weight.chain": ("04", "loop", 77.0, 12, None),
    "kael-inherited-weight.resolve": ("04", "loop", 101.0, 12, None),
    "kael-inherited-weight.capture": ("04", "once", 126.0, None, None),
    "truth-under-seal.review": ("05A", "once", 0.0, None, None),
    "a-road-chosen-freely.ending": ("05B", "loop", 8.0, 16, None),
    "a-road-chosen-freely.coda": ("05B", "once", 0.0, None, None),
    # Kael's phase-change stingers (two bars on his 126 BPM grid).
    "kael-inherited-weight.sting-chain": ("04", "sting", 74.0, 2, None),
    "kael-inherited-weight.sting-resolve": ("04", "sting", 98.0, 2, None),
    "kael-inherited-weight.sting-capture": ("04", "sting", 122.0, 2, None),
}

# Event stingers: role -> (source, search from s).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("01", 60.0),
    "released": ("01", 100.0),
    "cleared": ("02", 40.0),
    "recorder": ("02", 75.0),
    "dismount": ("02", 118.0),
    "withdraws": ("03", 125.0),
    "authenticated": ("05A", 10.0),
    "branch": ("05B", 60.0),
}


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBTP) via ffmpeg's loudnorm analysis."""
    err = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "loudnorm=print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    data = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S).group(0))
    return float(data["input_i"]), float(data["input_tp"])


# Steady cues: the tracker is held at the measured tempo (left free, it halved M02 to about
# 80 BPM at 44.1 kHz). The two rubato M05 files are tracked freely from their start tempo.
STEADY = {"01", "02", "03", "04"}


def analyse(y: np.ndarray, bpm: float, steady: bool) -> tuple[float, np.ndarray, np.ndarray]:
    mono = librosa.to_mono(y)
    fixed = {"bpm": bpm} if steady else {"start_bpm": bpm}
    tempo, frames = librosa.beat.beat_track(y=mono, sr=SR, tightness=400, **fixed)
    beats = librosa.frames_to_time(frames, sr=SR)
    onset = librosa.onset.onset_strength(y=mono, sr=SR)
    return float(np.atleast_1d(tempo)[0]), beats, onset


def fade(n: int, out: bool) -> np.ndarray:
    t = np.linspace(0, np.pi / 2, n)
    return np.cos(t) if out else np.sin(t)


def sting(y: np.ndarray, beats: np.ndarray, onset: np.ndarray, start: float, bpm: float):
    lo, hi = librosa.time_to_frames([start, start + 25], sr=SR)
    hi = min(hi, len(onset))
    f = lo + int(np.argmax(onset[lo:hi]))
    t0 = float(librosa.frames_to_time(f, sr=SR))
    # Snap to the nearest tracked beat at or before the onset (attack kept whole).
    t0 = float(beats[beats <= t0 + 0.02].max(initial=t0)) if len(beats) else t0
    length = 2 * 4 * 60 / bpm
    a, b = int(t0 * SR), min(y.shape[1], int((t0 + length) * SR))
    seg = y[:, a:b].copy()
    tail = int(0.4 * SR)
    seg[:, -tail:] *= fade(tail, True)
    seg[:, :64] *= fade(64, False)
    return seg, {"start": round(t0, 3), "ms": round((b - a) / SR * 1000)}


def build(code: str, kind: str, start: float, bars: int | None, end: float | None, y, beats, onset):
    n = y.shape[1]
    beat_s = float(np.median(np.diff(beats)))
    bar_s = 4 * beat_s
    if kind == "sting":
        return sting(y, beats, onset, start, TEMPO[code])
    i0 = int(np.searchsorted(beats, start))
    t0 = float(beats[i0]) if i0 < len(beats) else start
    if kind == "once":
        if start == 0.0:
            t0 = 0.0
        t1 = min(n / SR, end) if end is not None else n / SR
        a, b = int(t0 * SR), int(t1 * SR)
        seg = y[:, a:b].copy()
        tail = int(min(3.0, (t1 - t0) / 4) * SR)
        if t1 < n / SR:
            seg[:, -tail:] *= fade(tail, True)
        return seg, {"start": round(t0, 3), "ms": round((t1 - t0) * 1000)}
    # Loop: `bars` bars from beat i0 (end on the tracked beat 4*bars later when there is
    # one), the bar before t0 blended into the loop's last bar.
    i1 = i0 + 4 * bars
    t1 = float(beats[i1]) if i1 < len(beats) else t0 + bars * bar_s
    if t1 * SR > n or t0 - bar_s < 0:
        raise SystemExit(f"{code}: loop {t0:.2f}-{t1:.2f} s does not fit")
    a, b = int(t0 * SR), int(t1 * SR)
    seg = y[:, a:b].copy()
    x = int(bar_s * SR)
    pre = y[:, a - x : a]
    seg[:, -x:] = seg[:, -x:] * fade(x, True) + pre * fade(x, False)
    return seg, {"start": round(t0, 3), "ms": round((t1 - t0) * 1000), "bars": bars,
                 "bpm": round(60 * 4 * bars / (t1 - t0), 2)}


def write(seg: np.ndarray, dst: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        sf.write(wav, seg.T, SR, subtype="PCM_16")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)], check=True)


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    src = Path(args[0]).resolve()
    plan_only = "--plan" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    cache: dict[str, tuple] = {}

    def load(code: str):
        if code not in cache:
            path = src / FILES[code]
            y, _ = librosa.load(path, sr=SR, mono=False)
            y = np.atleast_2d(y)
            if y.shape[0] == 1:
                y = np.vstack([y, y])
            tempo, beats, onset = analyse(y, TEMPO[code], code in STEADY)
            lufs, _tp = loudness(path)
            gain = 10 ** ((TARGET_LUFS - lufs) / 20)
            peak = float(np.abs(y).max())
            gain = min(gain, 10 ** (-1 / 20) / max(peak, 1e-6))
            cache[code] = (y * gain, tempo, beats, onset, lufs, gain)
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS -> gain {20 * np.log10(gain):+.1f} dB")
        return cache[code]

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    report = {}
    jobs = [(f"mus.stage4.{k}", f"s4-{k.replace('.', '-')}", v) for k, v in PLAN.items()]
    jobs += [(f"mus.stage4.sting.{k}", f"s4-sting-{k}", (code, "sting", at, 2, None)) for k, (code, at) in STINGERS.items()]
    for key, name, (code, kind, start, bars, end) in jobs:
        y, tempo, beats, onset, lufs, gain = load(code)
        seg, info = build(code, kind, start, bars, end, y, beats, onset)
        info["kind"] = kind
        report[key] = info
        print(f"  {key}: {info}")
        if plan_only:
            continue
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "once":
            edits = f"section from {info['start']} s, faded out"
        else:
            edits = f"two bars at {TEMPO[code]} BPM from the onset at {info['start']} s, faded out"
        assets[key] = {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": info["ms"]},
            "provenance": {
                "source": f"music/stage4/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": f"{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
            },
        }
    if plan_only:
        return
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
