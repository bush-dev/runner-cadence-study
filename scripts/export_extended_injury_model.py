#!/usr/bin/env python3
"""Export Model B JSON into models/ and web/tissue-load/."""

from __future__ import annotations

import argparse
import shutil
from pathlib import Path

from cadence_study.extended_injury_load import (
    default_extended_model_path,
    export_extended_model_json,
    smoke_table,
)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1])
    args = ap.parse_args()
    root: Path = args.repo
    dest = default_extended_model_path(root)
    export_extended_model_json(dest)
    web = root / "web" / "tissue-load" / "extended_injury_heuristic.json"
    web.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(dest, web)
    rows = smoke_table()
    print(f"wrote {dest}")
    print(f"copied {web}")
    print("smoke_rows", len(rows))
    for r in rows[:3]:
        print(
            f"  grade={r['grade_deg']:+.1f} cad={r['cadence_delta_pct']:+.2f} "
            f"pat={r['patellar']} itb={r['itb']} pla={r['plantar']} ham={r['hamstring']}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
