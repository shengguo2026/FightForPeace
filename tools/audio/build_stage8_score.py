#!/usr/bin/env python3
"""M40a: builds the Stage 8 score, *Strength in Service of Peace*, from the approved "Use" files
(spec 1.1 §24 and §27.5; M40a plan decision 7), and the two River Returned cuts for the credits
medley of M40f.

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_stage8_score.py ../pictures/FightForPeace/music

(the folder that holds stage8/ and stage1/). The same method as build_stage7_score.py (and
build_storm_score.py, whose helpers it uses): loops of whole tracked bars with the bar before
blended into the last bar, `once` sections faded out, one linear gain per source file to -16 LUFS,
every file limited to -1 dBFS. Keys kept as delivered (lesson C4); each cue at its tracked tempo.

| Moment | Cue and state | Source |
|---|---|---|
| Stage select, briefing | mandate.title (loop) | M01, the quiet opening |
| *Mandate to Protect* | mandate.intro (the first 36 s, faded) | M01 |
| Staging area | mandate.staging (loop) | M01, the even middle |
| Entry, Atrium, Employee Services, care wing | service.forum-doors (loop) | M02 part 1 |
| Archive, spine, vault, Damon's suite | service.hold-what-remains (loop) | M02 part 2 |
| Operations Yard, command floor | command.command-line (loop) | M03 part 1 |
| Withdrawal route, Hub | command.withdrawal (loop) | M03 part 2, the lift of the last minute |
| Rhea, Vector Authority | vector.authority (loop) | 04A |
| Rhea, Baton Directive | vector.baton (loop) | 04B |
| Rhea, Last Order | vector.last-order (loop) | 04C, the fuller second half |
| Rhea in custody | vector.custody (once, whole) | 04D |
| Review transitions | last-order.review (loop) | M05, the quiet first part |
| *The Last Order Ends* | last-order.coda (once, whole) | M05 |
| Results | last-order.results (loop) | M05, the fuller part |
| *Peace Is Built*, chapter 1 | peace.repair (the first 100 s, faded) | M06, the quiet opening |
| Kael's choice | peace.choice (loop) | M06, the fuller middle |
| *Peace Is Built*, chapter 3 | peace.homecoming (once, to the end) | M06, the warm full section |
| Museum, Campaign Completed | peace.ending (loop) | M06, the warm last section |
| Credits medley (M40f) | river-returned.theme (loop), river-returned.whole (once) | Stage 1, 07 River Returned |

Fifteen stingers (each under 3 s: the whole bars that fit in 2.9 s at the cue's tempo, faded;
none like a warning): checkpoint, briefing confirmed, encounter cleared, cohort Secure, archive
token secured, branch complete, gate secured, withdrawal stopped, phase change and Resolve broken
(Rhea), leader in custody, rank awarded, achievement, Museum entry, campaign completed. Gameplay
cue switching is wired in M40b to M40f.

Writes apps/game/public/media/music/s8-*.mp3 and the manifest entries `mus.stage8.<cue>.<state>`
and `mus.stage8.sting.<role>`. `--plan` prints the sections without writing. Requires numpy,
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

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/game/public/media/music"
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
SR = storm.SR
TARGET_LUFS = storm.TARGET_LUFS

FILES = {
    "M01": "stage8/01_Mandate to Protect.mp3",
    "M02": "stage8/02_Open the Forum Doors_Hold What Must Remain.mp3",
    "M03": "stage8/03_Break the Command Line_Cut Off the Withdrawal.mp3",
    "M04": "stage8/04_Rhea Calder_Vector Command.mp3",
    "04A": "stage8/04A_Vector Authority.mp3",
    "04B": "stage8/04B_Baton Directive.mp3",
    "04C": "stage8/04C_Last Order.mp3",
    "04D": "stage8/04D_Custody.mp3",
    "M05": "stage8/05_The Last Order Ends.mp3",
    "M06": "stage8/06_Peace Is Built.mp3",
    "M07": "stage1/07_River Returned.mp3",
}

# The tempo measured at review (the beat tracker's start, lesson S2).
TEMPO = {
    "M01": 80, "M02": 117, "M03": 123, "M04": 144, "04A": 140, "04B": 140, "04C": 138,
    "04D": 120, "M05": 72, "M06": 68, "M07": 83,
}

# Semitones: none (every key kept as delivered).
SHIFT: dict[str, int] = {}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "mandate.title": ("M01", "loop", 8.0, 8, None),
    "mandate.intro": ("M01", "once", 0.0, None, 36.0),
    "mandate.staging": ("M01", "loop", 60.0, 16, None),
    "service.forum-doors": ("M02", "loop", 72.0, 32, None),
    "service.hold-what-remains": ("M02", "loop", 148.0, 32, None),
    "command.command-line": ("M03", "loop", 20.0, 32, None),
    "command.withdrawal": ("M03", "loop", 150.0, 32, None),
    "vector.authority": ("04A", "loop", 10.0, 32, None),
    "vector.baton": ("04B", "loop", 10.0, 32, None),
    "vector.last-order": ("04C", "loop", 52.0, 16, None),
    "vector.custody": ("04D", "once", 0.0, None, None),
    "last-order.review": ("M05", "loop", 30.0, 8, None),
    "last-order.coda": ("M05", "once", 0.0, None, None),
    "last-order.results": ("M05", "loop", 100.0, 8, None),
    "peace.repair": ("M06", "once", 0.0, None, 100.0),
    "peace.choice": ("M06", "loop", 100.0, 8, None),
    "peace.homecoming": ("M06", "once", 160.0, None, None),
    "peace.ending": ("M06", "loop", 200.0, 8, None),
    "river-returned.theme": ("M07", "loop", 10.0, 16, None),
    "river-returned.whole": ("M07", "once", 0.0, None, None),
}

# role -> (source, window start s; negative: seconds before the end).
STINGERS: dict[str, tuple[str, float]] = {
    "checkpoint": ("M01", 60.0),
    "briefing": ("M01", 20.0),
    "cleared": ("M02", 80.0),
    "cohort": ("M02", 120.0),
    "token": ("M02", 180.0),
    "branch": ("M02", 200.0),
    "gate": ("M03", 60.0),
    "withdrawal": ("M03", 170.0),
    "phase": ("M04", 20.0),
    "resolve": ("M04", 45.0),
    "custody": ("M05", 40.0),
    "rank": ("M05", 110.0),
    "achievement": ("M06", 120.0),
    "museum": ("M06", 180.0),
    "campaign": ("M06", 220.0),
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
                "source": f"music/{FILES[code]}",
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
        name = f"s8-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif kind == "tail":
            edits = f"{cap:.0f} s from {start} s, faded out over 3 s"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.stage8.{key}"] = entry(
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
        name = f"s8-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.stage8.sting.{role}"] = entry(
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
