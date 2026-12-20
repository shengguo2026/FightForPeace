#!/usr/bin/env python3
"""M34a: builds the *The Medicine Road* score, *Roads of Care*, from the eleven approved files
(spec §21, §32.5 MR-8; M34a plan decision 8).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_medicineroad_score.py ../pictures/FightForPeace/music/medicineroad

The same method as tools/audio/build_reedwater_score.py (and build_storm_score.py, whose
helpers it uses): loops of whole tracked bars with the bar before blended into the last bar,
`once` sections faded out, one linear gain per source file to -16 LUFS. The files were
levelled to -18 LUFS at approval; every other score of the game sits at -16, so they get up to
+2 dB (less where a peak would pass -1 dBFS), as Reedwater's did.

Keys (lesson C4: cues that switch share a key; a shift keeps the tempo). Claude's chroma
estimate at the build (Krumhansl profiles, 2026-12-20) against the asked key:

| Cue | Asked | Measured | Done |
|---|---|---|---|
| M01 Dawn Dispatch | A minor | D minor | kept: plays alone (menus, *Before the Long Road*) |
| M02 part 1 | A minor | A major | kept: a shift cannot change the mode (plan decision 8) |
| M02 part 2 | A minor | D major/minor | kept: the same tonic as M03, which follows it on the road |
| M03 parts 1 and 2 | A minor | D minor | kept: both parts agree with each other and with M02 part 2 |
| M04A Road Closure Run | D minor | F (major or minor) | shifted down 3 semitones to the D tonic |
| M04B Baton Interception | D minor | D minor (weak) | kept; tracked at its half-time pulse (61.5, i.e. 123 BPM) |
| M04C Cornered Leader | D minor | C (major or minor) | shifted up 2 semitones to D |
| M04D Custody | D minor settling on A | E minor | shifted down 2 semitones to D minor |
| M05 The Road Reaches Them | A minor to C major | C major | kept: ends in C major as asked |

So Luo Jian's three phases and his custody share the D tonic and crossfade at each phase
change. The shifts use ffmpeg's rubberband filter (pitch only, tempo and length unchanged).
Guo checks them by ear (Guo_tests.md M34a); `--no-shift` builds without them.

| Moment | Cue and state | File |
|---|---|---|
| Hub case page, briefing | dawn-dispatch.brief (loop) | M01 |
| *Before the Long Road* | dawn-dispatch.intro (the first 60 s, faded) | M01 |
| Dispatch Yard, travel on the switchbacks | wheels-along-changling.travel | M02 part 1 |
| First Bend, Cedar Rest Raid, Harrier Run | wheels-along-changling.blockade | M02 part 2 |
| Old Service Tunnel, Tunnel Breakdown, repairs | service-tunnel.tunnel | M03 part 1 |
| Viaduct Seizure, Turnout Repair Siege | service-tunnel.viaduct | M03 part 2 |
| *Road Closure Run* | roadmasters-demand.run | M04A |
| *Baton Interception* | roadmasters-demand.baton | M04B |
| *Cornered Leader* | roadmasters-demand.cornered | M04C |
| Luo's custody | roadmasters-demand.custody (30 s, faded; §21 asks 20-40 s) | M04D |
| *The Road Reaches Them* | road-reaches-them.coda (whole) | M05 |
| Results, Museum | road-reaches-them.ending (loop) | M05 |

Stingers (each under 3 s: the whole bars that fit in 2.9 s at the cue's tempo, faded): a
checkpoint reached (the end of M02 part 1), a repair completed (the end of M03 part 1), a case
recovered (the end of M03 part 2), a branch done (the end of M02 part 2) and Luo Jian
dismounted (M04, the spare long cue).

Writes apps/game/public/media/music/mr-*.mp3 and the manifest entries
`mus.medicine-road.<cue>.<state>` and `mus.medicine-road.sting.<role>`. `--plan` prints the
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
    "M01": "01_Dawn Dispatch.mp3",
    "M02A": "02_Wheels Along Changling Part 1.mp3",
    "M02B": "02_Wheels Along Changling Part 2.mp3",
    "M03A": "03_Light in the Service Tunnel Part 1.mp3",
    "M03B": "03_Light in the Service Tunnel Part 2.mp3",
    "M04": "04_Luo Jian_The Roadmaster's Demand.mp3",
    "M04A": "04A_Luo Jian_The Roadmaster's Demand.mp3",
    "M04B": "04B_Luo Jian_The Roadmaster's Demand.mp3",
    "M04C": "04C_Luo Jian_The Roadmaster's Demand.mp3",
    "M04D": "04D_Luo Jian_The Roadmaster's Demand.mp3",
    "M05": "05_The Road Reaches Them.mp3",
}

# The tempo measured at the build (the beat tracker's start, lesson S2).
TEMPO = {
    "M01": 78,
    "M02A": 112,
    "M02B": 112,
    "M03A": 112,
    "M03B": 112,
    "M04": 89,
    "M04A": 136,
    # The tempogram's strongest pulse is 61.5 BPM (123 doubled); started higher, the tracker
    # locks on a spurious 161.5. Tracked at the half-time pulse: 16 tracked bars = 32 at 123.
    "M04B": 62,
    "M04C": 136,
    "M04D": 136,
    "M05": 72,
}

# Semitones (pitch only; see the key table above).
SHIFT = {"M04A": -3, "M04C": 2, "M04D": -2}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "dawn-dispatch.brief": ("M01", "loop", 8.0, 16, None),
    # From the opening flute call (the first tracked beat is at 14.8 s): the first 60 s.
    "dawn-dispatch.intro": ("M01", "once", 0.0, None, 60.0),
    "wheels-along-changling.travel": ("M02A", "loop", 12.0, 32, None),
    "wheels-along-changling.blockade": ("M02B", "loop", 12.0, 32, None),
    "service-tunnel.tunnel": ("M03A", "loop", 12.0, 32, None),
    "service-tunnel.viaduct": ("M03B", "loop", 12.0, 32, None),
    "roadmasters-demand.run": ("M04A", "loop", 12.0, 32, None),
    "roadmasters-demand.baton": ("M04B", "loop", 12.0, 16, None),
    "roadmasters-demand.cornered": ("M04C", "loop", 12.0, 32, None),
    "roadmasters-demand.custody": ("M04D", "once", 0.0, None, 30.0),
    "road-reaches-them.coda": ("M05", "once", 0.0, None, None),
    "road-reaches-them.ending": ("M05", "loop", 4.0, 12, None),
}

# role -> (source, window start s; negative: seconds before the end).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("M02A", -14.0),
    "repair": ("M03A", -14.0),
    "recovered": ("M03B", -14.0),
    "branch": ("M02B", -14.0),
    "dismount": ("M04", 20.0),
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
                "source": f"music/medicineroad/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    def shift_note(semis: int) -> str:
        return f"pitch {semis:+d} semitones (tempo kept); " if semis else ""

    for key, (code, kind, start, bars, cap) in PLAN.items():
        y, tempo, beats, onset, gain, semis = load(code)
        if kind == "once" and bars is None and start == 0.0:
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
        name = f"mr-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.medicine-road.{key}"] = entry(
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
        name = f"mr-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.medicine-road.sting.{role}"] = entry(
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
