#!/usr/bin/env python3
"""M32c: builds the Stage 5 score (*Warning Remembered*) from the approved cues.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_stage5_score.py ../pictures/FightForPeace/music/stage5 [--plan]

The same method as tools/audio/build_stage4_score.py: loops of whole tracked bars with the bar
before blended into the last bar, `once` sections faded out, one linear gain per source file
to -16 LUFS (the approved files are levelled to about -18 LUFS; APPROVED_VARIANTS.md Stage 5).
Five generations (M04 as its four standalone parts 04A-04D; the full M04 stays a spare
source) cover the cues of plan decision 6:

  * *Records under Lamplight*: the quiet opening of M05 (0:00-0:17), the present-day frames.
  * *Before the Bell* (M01, 76 BPM): the title (quiet opening), act 1 (the fuller middle
    1:00-2:00) and the briefing bed (the quiet close).
  * *False Colours at the Gate*: the quiet opening of M02 (the reveal in act 2).
  * *The Bell Carries* (M02, 81 BPM): acts 2 and 3 in a fight, the ride, the low loop.
  * *Timber and Duty* (M03, 76 BPM): act 4, the wagon passage, the storehouse, Liang's stand.
  * Rovan by phase: 04A *Mounted Road-Cutter*, 04B *Convoy Weapon Control*, 04C *Last Stand*
    (its fullest block from 2:00), 04D *Capture*; his phase changes are two-bar stingers of
    the part they lead into.
  * *What Judgment Left Behind* (M05, 59 BPM, rubato: tracked freely): the Month of
    Reckoning, the results and the Museum.

Event stingers: two bars of their source's tempo from the strongest onset after a phrase
point, 0.4 s faded tail: checkpoint (M01), Warning Raised (M02's opening, the near bell),
arena cleared and a rider dismounted (M02), reserve secured (M03), Rovan withdraws (04A),
evidence committed and branch complete (M05).

Writes apps/game/public/media/music/s5-*.mp3 and the manifest entries
`mus.stage5.<cue>.<state>` and `mus.stage5.sting.<role>`. `--plan` prints the sections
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
    "01": "01_Before the Bell.mp3",
    "02": "02_The Bell Carries.mp3",
    "03": "03_Timber and Duty.mp3",
    "04A": "04A_Mounted Road-Cutter.mp3",
    "04B": "04B_Convoy Weapon Control.mp3",
    "04C": "04C_Last Stand.mp3",
    "04D": "04D_Capture.mp3",
    "05": "05_What Judgment Left Behind.mp3",
}

# Starting tempo of the beat tracker (APPROVED_VARIANTS.md: the measured tempi; 04B's pulse
# was measured at 65, half of about 129).
TEMPO = {"01": 76, "02": 81, "03": 76, "04A": 123, "04B": 129, "04C": 123, "04D": 123, "05": 59}

# id suffix -> (source, kind, start s, bars or None, end s or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "records-under-lamplight.opening": ("05", "once", 0.0, None, 17.0),
    "records-under-lamplight.bed": ("05", "loop", 4.5, 3, None),
    "before-the-bell.title": ("01", "loop", 4.0, 8, None),
    "before-the-bell.explore": ("01", "loop", 60.0, 16, None),
    "before-the-bell.brief": ("01", "loop", 148.0, 6, None),
    "false-colours-at-the-gate.reveal": ("02", "once", 0.0, None, 25.0),
    "the-bell-carries.combat": ("02", "loop", 80.0, 16, None),
    "the-bell-carries.ride": ("02", "loop", 30.0, 16, None),
    "the-bell-carries.low": ("02", "loop", 4.0, 6, None),
    "timber-and-duty.combat": ("03", "loop", 10.0, 24, None),
    "timber-and-duty.wagon": ("03", "loop", 60.0, 16, None),
    "rovan.mounted": ("04A", "loop", 24.0, 32, None),
    "rovan.weapons": ("04B", "loop", 20.0, 32, None),
    "rovan.last-stand": ("04C", "loop", 120.0, 24, None),
    "rovan.capture": ("04D", "once", 0.0, None, None),
    "what-judgment-left-behind.reckoning": ("05", "once", 0.0, None, None),
    "what-judgment-left-behind.ending": ("05", "loop", 18.0, 8, None),
    # Rovan's phase-change stingers (two bars on the grid of the part they lead into).
    "rovan.sting-weapons": ("04B", "sting", 1.0, 2, None),
    "rovan.sting-last-stand": ("04C", "sting", 100.0, 2, None),
    "rovan.sting-capture": ("04D", "sting", 0.5, 2, None),
}

# Event stingers: role -> (source, search from s).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("01", 60.0),
    "warning": ("02", 0.5),
    "cleared": ("02", 80.0),
    "dismount": ("02", 120.0),
    "reserve": ("03", 40.0),
    "withdraws": ("04A", 125.0),
    "committed": ("05", 17.0),
    "branch": ("05", 50.0),
}


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBTP) via ffmpeg's loudnorm analysis."""
    err = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "loudnorm=print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    data = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S).group(0))
    return float(data["input_i"]), float(data["input_tp"])


# Steady cues: the tracker is held at the measured tempo (lesson S2). The rubato M05 is
# tracked freely from its start tempo.
STEADY = {"01", "02", "03", "04A", "04B", "04C", "04D"}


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
    jobs = [(f"mus.stage5.{k}", f"s5-{k.replace('.', '-')}", v) for k, v in PLAN.items()]
    jobs += [(f"mus.stage5.sting.{k}", f"s5-sting-{k}", (code, "sting", at, 2, None)) for k, (code, at) in STINGERS.items()]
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
                "source": f"music/stage5/{FILES[code]}",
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
