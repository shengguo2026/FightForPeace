#!/usr/bin/env python3
"""M39a: builds the Stage 7 score, *Lines behind the Ledger*, from the five approved "Use" files
(spec 1.1 §20 and §25.5; M39a plan decision 7; Pictures APPROVED_VARIANTS.md, music review of
2026-12-23).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_stage7_score.py ../pictures/FightForPeace/music/stage7 [--m39d]

`--m39d` builds only Silas's four layers and custody (M39D below) and keeps every other file.

The same method as tools/audio/build_roadbetween_score.py (and build_storm_score.py, whose
helpers it uses): loops of whole tracked bars with the bar before blended into the last bar,
`once` sections faded out, one linear gain per source file to -16 LUFS. The files were approved at
about -14.5 LUFS and are lowered; every file is limited to -1 dBFS.

Keys (lesson C4; the estimates of the music review): every file kept as delivered. M01 to M03
all read C-sharp minor, so the links meet in one key; M02 (about 115 BPM) and M03 (about 120 BPM)
are each built at their own tracked tempo and change through a fade or a stinger, never a
straight crossfade. Silas's four layers and custody are cut from the long M04 in M39d; M39a takes
only his two stingers from it.

| Cue | Asked | Measured at approval | Done |
|---|---|---|---|
| M01 Converging Testimony | C-sharp minor, 76 | C-sharp minor, E major middle, 76 | kept |
| M02 Locked Offices / Freight under Seal | C-sharp minor, 118 | C-sharp minor, about 115 | kept; both parts from one file |
| M03 The Public Face / Three Keys Aligned | C-sharp minor, 118 | C-sharp minor, about 120 | kept; both parts from one file |
| M04 Silas Kern · The Erasure Chief | E-flat minor, 136 | A minor, 136 | kept; two stingers (M39a), four layers and custody (M39d) |
| M05 The Name behind the Ledger | C-sharp minor to E major, 70 | E major, C-sharp minor middle, 70 | kept |

| Moment | Cue and state | Source |
|---|---|---|
| Stage select, briefing | converging-testimony.title (loop) | M01, the quiet opening |
| *Converging Testimony* | converging-testimony.intro (the first 30 s, faded) | M01 |
| Forward Office | converging-testimony.office (loop) | M01, the E major middle |
| Consultancy | ledger-lines.locked-offices (loop) | M02 part 1, after the quiet first 50 s |
| Corridor, Exchange | ledger-lines.freight-under-seal (loop) | M02 part 2 |
| Forum, archive | public-face.public-face (loop) | M03 part 1 |
| *Hold the Three Keys*, the reveal | public-face.three-keys (loop) | M03 part 2, after the dip at 2:00 to 2:20 |
| Silas, Controlled Access | erasure-chief.access (loop) | M04, the steady first section after the 15 s intro |
| Silas, Suppression Geometry | erasure-chief.geometry (loop) | M04, the rebuild after the dip at 1:40 |
| Silas, Last Redaction | erasure-chief.redaction (loop) | M04, the loudest section from 2:38 |
| Silas, Closed File | erasure-chief.closed-file (loop) | M04, the last full section before the fade |
| Silas in custody | erasure-chief.custody (tail, 30 s) | M04, the quiet end from 4:22, faded |
| *The Name behind the Ledger* | name-behind.coda (once, whole, the silent tail cut) | M05 |
| Results, Museum | name-behind.ending (loop) | M05, the quiet end |

Twelve stingers (each under 3 s: the whole bars that fit in 2.9 s at the cue's tempo, faded;
none like a warning): checkpoint, encounter cleared, record secured, record authenticated,
witnesses safe, route restored, gate passed, robot ready, branch complete, phase change (Silas),
Resolve broken (Silas), rank awarded. Gameplay cue switching is wired in M39e.

Writes apps/game/public/media/music/s7-*.mp3 and the manifest entries
`mus.stage7.<cue>.<state>` and `mus.stage7.sting.<role>`. `--plan` prints the sections without
writing. Requires numpy, librosa, soundfile and ffmpeg.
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
    "M01": "01_Converging Testimony.mp3",
    "M02": "02_Locked Offices_Freight under Seal.mp3",
    "M03": "03_The Public Face_Three Keys Aligned.mp3",
    "M04": "04_Silas Kern_The Erasure Chief.mp3",
    "M05": "05_The Name behind the Ledger.mp3",
}

# The tempo measured at approval (the beat tracker's start, lesson S2).
TEMPO = {"M01": 76, "M02": 115, "M03": 120, "M04": 136, "M05": 70}

# Semitones: none (every key kept as delivered, see the key table above).
SHIFT: dict[str, int] = {}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "converging-testimony.title": ("M01", "loop", 8.0, 8, None),
    "converging-testimony.intro": ("M01", "once", 0.0, None, 30.0),
    "converging-testimony.office": ("M01", "loop", 68.0, 16, None),
    "ledger-lines.locked-offices": ("M02", "loop", 52.0, 32, None),
    "ledger-lines.freight-under-seal": ("M02", "loop", 150.0, 32, None),
    "public-face.public-face": ("M03", "loop", 12.0, 32, None),
    "public-face.three-keys": ("M03", "loop", 142.0, 32, None),
    "name-behind.coda": ("M05", "once", 0.0, None, 207.0),
    "name-behind.ending": ("M05", "loop", 178.0, 8, None),
}

# M39d: Silas's four layers and custody, cut from the long M04 (measured: quiet intro to 0:15,
# steady to 1:40, a dip to 1:55, the rebuild, the loudest section 2:35 to 4:25, the fade to 5:00).
M39D: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "erasure-chief.access": ("M04", "loop", 20.0, 32, None),
    "erasure-chief.geometry": ("M04", "loop", 116.0, 16, None),
    "erasure-chief.redaction": ("M04", "loop", 158.0, 32, None),
    "erasure-chief.closed-file": ("M04", "loop", 214.0, 24, None),
    "erasure-chief.custody": ("M04", "tail", 262.0, None, 30.0),
}
PLAN.update(M39D)

# role -> (source, window start s; negative: seconds before the end).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("M01", 60.0),
    "cleared": ("M02", 80.0),
    "record-secured": ("M02", 120.0),
    "authenticated": ("M03", 150.0),
    "witnesses": ("M01", 100.0),
    "route": ("M02", 180.0),
    "gate": ("M02", 200.0),
    "robot": ("M03", 40.0),
    "branch": ("M05", 120.0),
    "phase": ("M04", 100.0),
    "resolve": ("M04", 230.0),
    "rank": ("M05", 150.0),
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
    only_m39d = "--m39d" in sys.argv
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
                "source": f"music/stage7/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    def shift_note(semis: int) -> str:
        return f"pitch {semis:+d} semitones (tempo kept); " if semis else ""

    for key, (code, kind, start, bars, cap) in (M39D if only_m39d else PLAN).items():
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
        name = f"s7-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "tail":
            edits = f"{cap:.0f} s from {start} s, faded out over 3 s"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.stage7.{key}"] = entry(
            name,
            code,
            f"{shift_note(semis)}{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
            info["ms"],
        )
    for role, (code, start) in ({} if only_m39d else STINGERS).items():
        y, tempo, beats, onset, gain, semis = load(code)
        seg, info = sting(y, onset, beats, start, round(tempo))
        report[f"sting.{role}"] = info
        print(f"  sting.{role}: {info}")
        if plan_only:
            continue
        name = f"s7-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.stage7.sting.{role}"] = entry(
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
