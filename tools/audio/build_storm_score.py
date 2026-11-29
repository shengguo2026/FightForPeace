#!/usr/bin/env python3
"""M30: builds the *Storm over Qinglan* score (Hands through the Rain) from the approved cues.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_storm_score.py ../pictures/FightForPeace/music/storm

The same method as tools/audio/build_stage3_score.py: loops of whole tracked bars with the
bar before blended into the last bar, `once` sections faded out, one linear gain per source
file to -16 LUFS. Mara's cue *The Storm Jackal* has the states Recovery Hook (04A), Pry-Bar
Clinch (04B), Brake Release (04C) and the capture ending (the end of 04C).

Stingers (review 13; the cuts Guo accepted on 2026-11-25, APPROVED_VARIANTS.md): people
sheltered 06-C2, checkpoint 06-C3, optional task done 06-C5, anchor secured 06-C1, boss
captured 06-C4 (converted only), and the difficult-but-safe result, the last chord of
05 Shelter Lights, cut here (the last onset in the final 12 s to the end, faded).

Writes apps/game/public/media/music/sq-*.mp3 and the manifest entries
`mus.storm.<cue>.<state>` and `mus.storm.sting.<role>`. `--plan` prints the sections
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
    "01": "01_Rain over Qinglan.mp3",
    "02": "02_Road beneath the Runoff.mp3",
    "03": "03_Guide Them Home.mp3",
    "04A": "04A_The Storm Jackal_Recovery Hook.mp3",
    "04B": "04B_The Storm Jackal_Pry-Bar Clinch.mp3",
    "04C": "04C_The Storm Jackal_Brake Release.mp3",
    "05": "05_Shelter Lights.mp3",
}

# Starting tempo of the beat tracker (the prompts' ranges).
TEMPO = {"01": 80, "02": 116, "03": 100, "04A": 108, "04B": 116, "04C": 124, "05": 76}

# Stinger length grid (two bars at this tempo), as in the Stage 3 script.
JACKAL_BPM = 116.0

# id suffix -> (source, kind, start s, bars or None).
PLAN: dict[str, tuple[str, str, float, int | None]] = {
    "rain-over-qinglan.intro": ("01", "once", 0.0, None),
    "rain-over-qinglan.brief": ("01", "loop", 8.0, 16),
    "road-beneath-the-runoff.explore": ("02", "loop", 12.0, 16),
    "road-beneath-the-runoff.combat": ("02", "loop", 40.0, 32),
    "guide-them-home.danger": ("03", "loop", 12.0, 32),
    "the-storm-jackal.hook": ("04A", "loop", 12.0, 32),
    "the-storm-jackal.clinch": ("04B", "loop", 12.0, 32),
    "the-storm-jackal.brake": ("04C", "loop", 8.0, 24),
    "the-storm-jackal.capture": ("04C", "once", 80.0, None),
    "shelter-lights.ending": ("05", "loop", 8.0, 16),
    "shelter-lights.coda": ("05", "once", 0.0, None),
}

# The five accepted cuts (delivered cut and levelled): converted only.
STINGERS = {
    "sheltered": "06-C2_Storm stinger.mp3",
    "checkpoint": "06-C3_Storm stinger.mp3",
    "branch": "06-C5_Storm stinger.mp3",
    "anchor": "06-C1_Storm stinger.mp3",
    "capture": "06-C4_Storm stinger.mp3",
}
# The difficult-but-safe result: the last chord of 05 Shelter Lights (cut here).
DIFFICULT = ("05", 12.0)


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBTP) via ffmpeg's loudnorm analysis."""
    err = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "loudnorm=print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    data = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S).group(0))
    return float(data["input_i"]), float(data["input_tp"])


def analyse(y: np.ndarray, bpm: float) -> tuple[float, np.ndarray, np.ndarray]:
    mono = librosa.to_mono(y)
    tempo, frames = librosa.beat.beat_track(y=mono, sr=SR, start_bpm=bpm, tightness=400)
    beats = librosa.frames_to_time(frames, sr=SR)
    onset = librosa.onset.onset_strength(y=mono, sr=SR)
    return float(np.atleast_1d(tempo)[0]), beats, onset


def fade(n: int, out: bool) -> np.ndarray:
    t = np.linspace(0, np.pi / 2, n)
    return np.cos(t) if out else np.sin(t)


def build(code: str, kind: str, start: float, bars: int | None, y: np.ndarray, beats: np.ndarray, onset: np.ndarray):
    n = y.shape[1]
    beat_s = float(np.median(np.diff(beats)))
    bar_s = 4 * beat_s
    if kind == "sting":
        lo, hi = librosa.time_to_frames([start, start + 25], sr=SR)
        f = lo + int(np.argmax(onset[lo:hi]))
        t0 = librosa.frames_to_time(f, sr=SR)
        # Snap to the nearest tracked beat at or before the onset (attack kept whole).
        t0 = float(beats[beats <= t0 + 0.02].max(initial=t0)) if len(beats) else t0
        length = 2 * 4 * 60 / JACKAL_BPM
        a, b = int(t0 * SR), int((t0 + length) * SR)
        seg = y[:, a:b].copy()
        tail = int(0.4 * SR)
        seg[:, -tail:] *= fade(tail, True)
        seg[:, :64] *= fade(64, False)
        return seg, {"start": round(t0, 3), "ms": round(length * 1000)}
    i0 = int(np.searchsorted(beats, start))
    t0 = float(beats[i0]) if i0 < len(beats) else start
    if kind == "once":
        t1 = n / SR if bars is None else min(n / SR, t0 + bars * bar_s)
        if bars is None and start == 0.0:
            t0 = 0.0
        a, b = int(t0 * SR), int(t1 * SR)
        seg = y[:, a:b].copy()
        tail = int(min(3.0, (t1 - t0) / 4) * SR)
        if bars is not None or t1 < n / SR:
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


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        raise SystemExit(__doc__)
    src = Path(args[0]).resolve()
    plan_only = "--plan" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    cache: dict[str, tuple] = {}
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = manifest["assets"]
    report = {}
    for key, (code, kind, start, bars) in PLAN.items():
        if code not in cache:
            path = src / FILES[code]
            y, _ = librosa.load(path, sr=SR, mono=False)
            y = np.atleast_2d(y)
            if y.shape[0] == 1:
                y = np.vstack([y, y])
            tempo, beats, onset = analyse(y, TEMPO[code])
            lufs, _tp = loudness(path)
            gain = 10 ** ((TARGET_LUFS - lufs) / 20)
            peak = float(np.abs(y).max())
            gain = min(gain, 10 ** (-1 / 20) / max(peak, 1e-6))
            cache[code] = (y * gain, tempo, beats, onset, lufs, gain)
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS -> gain {20 * np.log10(gain):+.1f} dB")
        y, tempo, beats, onset, lufs, gain = cache[code]
        seg, info = build(code, kind, start, bars, y, beats, onset)
        info["kind"] = kind
        report[key] = info
        print(f"  {key}: {info}")
        if plan_only:
            continue
        name = f"sq-{key.replace('.', '-')}"
        dst = OUT / f"{name}.mp3"
        with tempfile.TemporaryDirectory() as tmp:
            wav = Path(tmp) / "x.wav"
            sf.write(wav, seg.T, SR, subtype="PCM_16")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)], check=True)
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "once":
            edits = f"section from {info['start']} s, faded out"
        else:
            edits = f"two bars at {JACKAL_BPM} BPM from the onset at {info['start']} s, faded out"
        assets[f"mus.storm.{key}"] = {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": info["ms"]},
            "provenance": {
                "source": f"music/storm/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": f"{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
            },
        }
    if plan_only:
        return
    def mp3_ms(dst: Path) -> int:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dst)], capture_output=True, text=True, check=True).stdout
        return round(float(out) * 1000)

    for key, rel in STINGERS.items():
        name = f"sq-sting-{key}"
        dst = OUT / f"{name}.mp3"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src / rel), "-ac", "2", "-ar", str(SR), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)], check=True)
        assets[f"mus.storm.sting.{key}"] = {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": mp3_ms(dst)},
            "provenance": {
                "source": f"music/storm/{rel}",
                "tool": "Google Flow Music (Lyria)",
                "edits": "cut and levelled at approval (Guo 2026-11-25); MP3 160 kbps",
            },
        }
    # The difficult-but-safe result: from the last strong onset in the final seconds of 05.
    code, window = DIFFICULT
    y, tempo, beats, onset, lufs, gain = cache[code]
    n = y.shape[1]
    lo, hi = librosa.time_to_frames([n / SR - window, n / SR - 2.0], sr=SR)
    f = lo + int(np.argmax(onset[lo:hi]))
    t0 = float(librosa.frames_to_time(f, sr=SR)) - 0.05
    seg = y[:, int(t0 * SR):].copy()
    seg[:, :64] *= fade(64, False)
    tail = int(min(1.5, seg.shape[1] / SR / 3) * SR)
    seg[:, -tail:] *= fade(tail, True)
    name = "sq-sting-difficult"
    dst = OUT / f"{name}.mp3"
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        sf.write(wav, seg.T, SR, subtype="PCM_16")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)], check=True)
    assets["mus.storm.sting.difficult"] = {
        "url": f"media/music/{name}.mp3",
        "audio": {"ms": mp3_ms(dst)},
        "provenance": {
            "source": f"music/storm/{FILES[code]}",
            "tool": "Google Flow Music (Lyria)",
            "edits": f"the last chord, from the onset at {t0:.2f} s to the end, faded; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
        },
    }
    print(f"difficult: {t0:.2f} s, {mp3_ms(dst)} ms")
    manifest["assets"] = dict(sorted(assets.items()))
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    subprocess.run(["npx", "prettier", "--write", str(MANIFEST)], cwd=ROOT, check=False, shell=sys.platform == "win32")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
