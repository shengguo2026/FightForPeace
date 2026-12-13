#!/usr/bin/env python3
"""M33c: builds the *No Escape at Reedwater* score from the nine approved cues (§34.6).

Usage (from the repository root, with the pictures repository checked out beside it):

    python3 tools/audio/build_reedwater_score.py ../pictures/FightForPeace/music/reedwater

The same method as tools/audio/build_storm_score.py (whose helpers it uses): loops of whole
tracked bars with the bar before blended into the last bar, `once` sections faded out, one
linear gain per source file to -16 LUFS. The files were levelled to -18 LUFS at approval
(APPROVED_VARIANTS.md); the game's other scores sit at -16, so they get up to +2 dB (less
where a peak would pass -1 dBFS).

| Moment | Cue and state | File |
|---|---|---|
| Hub case page, briefing, quiet transitions | before-the-bell.brief | M01 |
| *The Toll at Dawn* | before-the-bell.intro | M01 |
| Links 1 and 2 | close-the-crossing.explore / .combat | M02 part 1 |
| Links 3 and 4 | close-the-crossing.lines / .lines-combat | M02 part 2 (same key, crossfaded) |
| *Mounted Toll Run* | tollmasters-last-run.ride | M03 part A |
| *Deck Counter-Control* | tollmasters-last-run.deck | M03 part B |
| *The Last Tollgate* | tollmasters-last-run.gate | M03 part C |
| Custody of Cassian | tollmasters-last-run.custody (30 s, faded; §23 asks 20-40 s) | M03 part D |
| *Passage Restored*, results | passage-restored.ending (loop) and .coda | M04 |
| Museum | tollmasters-last-run.full (the one-piece track) | M03 |

Stingers (lesson S2: the tracker starts from each cue's tempo): two bars at the tracked tempo from
the strongest onset in a window, faded: a Ledger asset disabled (M02 part 1), a Ledger
asset used against the heroes (M03 part B), a civilian zone cleared (M01), a key custody
completed (M03 part D) and the emergency gate interrupted (M03 part C).

Writes apps/game/public/media/music/rw-*.mp3 and the manifest entries
`mus.reedwater.<cue>.<state>` and `mus.reedwater.sting.<role>`. `--plan` prints the sections
without writing. Requires numpy, librosa, soundfile and ffmpeg.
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
    "M01": "01_Reedwater Before the Bell.mp3",
    "M02A": "02_Close the Crossing_Part 1.mp3",
    "M02B": "02_Close the Crossing_Part 2.mp3",
    "M03": "03_Cassian_The Tollmaster's Last Run.mp3",
    "M03A": "03A_Mounted Toll Run.mp3",
    "M03B": "03B_Deck Counter-Control.mp3",
    "M03C": "03C_The Last Tollgate.mp3",
    "M03D": "03D_Custody.mp3",
    "M04": "04_Passage Restored.mp3",
}

# The tempo measured at approval (APPROVED_VARIANTS.md), the beat tracker's start (S2).
TEMPO = {
    "M01": 80,
    "M02A": 126,
    "M02B": 120,
    "M03": 130,
    "M03A": 134,
    "M03B": 128,
    "M03C": 120,
    "M03D": 132,
    "M04": 74,
}

# id suffix -> (source, kind, start s, bars or None, seconds cap or None).
PLAN: dict[str, tuple[str, str, float, int | None, float | None]] = {
    "before-the-bell.brief": ("M01", "loop", 8.0, 16, None),
    "before-the-bell.intro": ("M01", "once", 0.0, 24, None),
    "close-the-crossing.explore": ("M02A", "loop", 12.0, 16, None),
    "close-the-crossing.combat": ("M02A", "loop", 60.0, 32, None),
    "close-the-crossing.lines": ("M02B", "loop", 12.0, 16, None),
    "close-the-crossing.lines-combat": ("M02B", "loop", 60.0, 32, None),
    "tollmasters-last-run.ride": ("M03A", "loop", 12.0, 32, None),
    "tollmasters-last-run.deck": ("M03B", "loop", 12.0, 32, None),
    "tollmasters-last-run.gate": ("M03C", "loop", 12.0, 32, None),
    "tollmasters-last-run.custody": ("M03D", "once", 0.0, None, 30.0),
    "tollmasters-last-run.full": ("M03", "once", 0.0, None, None),
    "passage-restored.ending": ("M04", "loop", 4.0, 12, None),
    "passage-restored.coda": ("M04", "once", 0.0, None, None),
}

# role -> (source, window start s).
STINGERS: dict[str, tuple[str, float]] = {
    "disabled": ("M02A", 30.0),
    "used": ("M03B", 30.0),
    "cleared": ("M01", 40.0),
    "custody": ("M03D", 20.0),
    "gate": ("M03C", 30.0),
}


def sting(y: np.ndarray, onset: np.ndarray, beats: np.ndarray, start: float, bpm: float):
    """Two bars at `bpm` from the strongest onset in [start, start + 25 s], snapped to a beat."""
    lo, hi = librosa.time_to_frames([start, start + 25], sr=SR)
    f = lo + int(np.argmax(onset[lo:hi]))
    t0 = float(librosa.frames_to_time(f, sr=SR))
    t0 = float(beats[beats <= t0 + 0.02].max(initial=t0)) if len(beats) else t0
    length = 2 * 4 * 60 / bpm
    seg = y[:, int(t0 * SR) : int((t0 + length) * SR)].copy()
    tail = int(0.4 * SR)
    seg[:, -tail:] *= storm.fade(tail, True)
    seg[:, :64] *= storm.fade(64, False)
    return seg, {"start": round(t0, 3), "ms": round(length * 1000)}


def write(seg: np.ndarray, dst: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "x.wav"
        sf.write(wav, seg.T, SR, subtype="PCM_16")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "160k", str(dst)],
            check=True,
        )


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
    report: dict[str, dict] = {}

    def load(code: str):
        if code not in cache:
            path = src / FILES[code]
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
            print(f"{code}: {tempo:.1f} BPM, {lufs:.1f} LUFS -> gain {20 * np.log10(gain):+.1f} dB")
        return cache[code]

    def entry(name: str, code: str, edits: str, ms: int) -> dict:
        return {
            "url": f"media/music/{name}.mp3",
            "audio": {"ms": ms},
            "provenance": {
                "source": f"music/reedwater/{FILES[code]}",
                "tool": "Google Flow Music (Lyria)",
                "edits": edits,
            },
        }

    for key, (code, kind, start, bars, cap) in PLAN.items():
        y, tempo, beats, onset, gain = load(code)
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
        name = f"rw-{key.replace('.', '-')}"
        write(seg, OUT / f"{name}.mp3")
        if kind == "loop":
            edits = f"{info['bars']} bars from {info['start']} s, the bar before blended into the last bar"
        elif cap is not None:
            edits = f"the first {cap:.0f} s, faded out over 3 s"
        else:
            edits = f"section from {info['start']} s" + (", faded out" if bars else ", whole")
        assets[f"mus.reedwater.{key}"] = entry(
            name, code, f"{edits}; {20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps", info["ms"]
        )
    for role, (code, start) in STINGERS.items():
        y, tempo, beats, onset, gain = load(code)
        seg, info = sting(y, onset, beats, start, round(tempo))
        report[f"sting.{role}"] = info
        print(f"  sting.{role}: {info}")
        if plan_only:
            continue
        name = f"rw-sting-{role}"
        write(seg, OUT / f"{name}.mp3")
        assets[f"mus.reedwater.sting.{role}"] = entry(
            name,
            code,
            f"two bars at {round(tempo)} BPM from the onset at {info['start']} s, faded; "
            f"{20 * np.log10(gain):+.1f} dB to {TARGET_LUFS:.0f} LUFS; MP3 160 kbps",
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
