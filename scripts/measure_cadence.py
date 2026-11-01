#!/usr/bin/env python3
"""CLI: video → cadence (steps/min)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from cadence_study.pose_video import measure_cadence  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(description="Estimate running cadence from a side-view phone video")
    p.add_argument("video", type=Path)
    p.add_argument("--stride", type=int, default=1, help="Process every Nth frame")
    p.add_argument("--json", action="store_true")
    args = p.parse_args()

    result, meta = measure_cadence(args.video, stride=args.stride)
    payload = {"cadence": result.to_dict(), "meta": meta}
    if args.json:
        print(json.dumps(payload, indent=2))
    else:
        print(f"steps/min: {result.steps_per_min}  quality={result.quality}")
        print(f"steps detected: {result.n_steps}  duration={result.duration_s}s  fps={result.fps}")
        print(f"notes: {result.notes}")
        print(f"frames used/missing: {meta['frames_used']}/{meta['frames_missing_pose']}")
    return 0 if result.quality in {"ok", "marginal_intervals", "out_of_range"} else 1


if __name__ == "__main__":
    raise SystemExit(main())
