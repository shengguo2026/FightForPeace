#!/usr/bin/env python3
"""M40f: writes packages/platform/src/media/credits.gen.json, the data of the credits
*Those Who Built Peace* (Stage 8 spec §24, §27.6), from:

  * tools/credits/credits.yaml: the heroes, people and roles;
  * APPROVED_VARIANTS.md (the pictures repository): every reviewed batch with its review date
    (the creation date the credits show), one chapter line per section;
  * packages/platform/src/assets/manifest.json: every installed picture, clip and cue with its
    provenance (source file, tool, edits), counted by tool for the provenance chapter.

The use status shown for every generated asset is the one APPROVED_VARIANTS.md records: chosen
and approved by Guo Sheng for Fight for Peace, made with the tool named in its provenance under
that tool's terms on the creation date.

Usage (from the repository root): python3 tools/credits/build_credits.py ../pictures/FightForPeace
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "packages/platform/src/assets/manifest.json"
OUT = ROOT / "packages/platform/src/media/credits.gen.json"

KIND = {
    "Codex image generation": "pictures",
    "Codex": "pictures",
    "Google Flow": "pictures",
    "Google Flow (cast sheet)": "pictures",
    "Google Flow (Veo)": "clips",
    "Google Flow stills, sound by Guo": "clips",
}


def kind_of(tool: str) -> str:
    if tool.startswith("Google Flow Music"):
        return "music"
    return KIND.get(tool, "pictures")


def batches(md: str) -> list[dict]:
    """One entry per `## ` section: its title, the review dates of its `### ` parts, its rows."""
    out: list[dict] = []
    cur: dict | None = None
    for line in md.splitlines():
        if line.startswith("## "):
            cur = {"title": line[3:].strip(), "dates": [], "rows": 0}
            out.append(cur)
        elif cur is not None and line.startswith("### "):
            m = re.search(r"(\d{4}-\d{2}-\d{2})", line)
            if m:
                cur["dates"].append(m.group(1))
        elif cur is not None and line.startswith("| `"):
            cur["rows"] += 1
    keep = []
    for b in out:
        title = re.sub(r"`", "", b["title"])
        dates = sorted(set(b["dates"]))
        keep.append(
            {
                "title": title,
                "from": dates[0] if dates else None,
                "to": dates[-1] if dates else None,
                "entries": b["rows"],
            }
        )
    return keep


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    base = Path(sys.argv[1]).resolve()
    authored = yaml.safe_load((ROOT / "tools/credits/credits.yaml").read_text(encoding="utf-8"))
    md = (base / "APPROVED_VARIANTS.md").read_text(encoding="utf-8")
    assets = json.loads(MANIFEST.read_text(encoding="utf-8"))["assets"]
    tools: Counter[str] = Counter()
    kinds: Counter[str] = Counter()
    for a in assets.values():
        tool = (a.get("provenance") or {}).get("tool")
        if not tool:
            continue
        tools[tool] += 1
        kinds[kind_of(tool)] += 1
    data = {
        "heroes": authored["heroes"],
        "people": authored["people"],
        "roles": authored["roles"],
        "media": {
            "source": "APPROVED_VARIANTS.md",
            "use": "approved",
            "kinds": dict(sorted(kinds.items())),
            "tools": [{"tool": t, "assets": n} for t, n in sorted(tools.items(), key=lambda x: -x[1])],
            "batches": batches(md),
        },
    }
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}: {sum(kinds.values())} assets, {len(data['media']['batches'])} batches")


if __name__ == "__main__":
    main()
