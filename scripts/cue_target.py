#!/usr/bin/env python3
"""CLI: baseline SPM → metronome target (+7.5–10%)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from cadence_study.cue import cue_target_spm  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--baseline-spm", type=float, required=True)
    p.add_argument("--pct", type=float, default=0.10, help="Default +10%%; use 0.075 for +7.5%%")
    p.add_argument("--json", action="store_true")
    args = p.parse_args()
    out = cue_target_spm(args.baseline_spm, pct=args.pct)
    if args.json:
        print(json.dumps(out, indent=2))
    else:
        print(
            f"Baseline {out['baseline_spm']} spm → target {out['target_spm']} spm "
            f"(+{out['delta_spm']}). Metronome ≈ {out['metronome_bpm']} BPM."
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
