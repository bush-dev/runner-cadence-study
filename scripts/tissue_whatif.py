#!/usr/bin/env python3
"""CLI what-if: speed / grade / cadence → relative PFJ, tibia, Achilles load."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from cadence_study.tissue_load import compare_to_baseline  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(
        description="Educational tissue-load what-if (no subjects / no video)"
    )
    p.add_argument("--speed", type=float, default=3.33, help="m/s (default ~12 km/h)")
    p.add_argument("--grade", type=float, default=0.0, help="degrees (+ uphill)")
    p.add_argument(
        "--cadence-pct",
        type=float,
        default=0.10,
        help="cadence change vs preferred, e.g. 0.10 = +10%%",
    )
    p.add_argument("--json", action="store_true")
    args = p.parse_args()

    out = compare_to_baseline(
        speed_mps=args.speed,
        grade_deg=args.grade,
        cadence_delta_pct=args.cadence_pct,
    )
    if args.json:
        print(json.dumps(out, indent=2))
        return 0

    d = out["delta_pct_vs_baseline_cadence"]
    s = out["scenario"]
    print(
        f"Warunek: {s['speed_mps']} m/s, grade {s['grade_deg']}°, "
        f"kadencja {s['cadence_delta_pct']:+.0%} vs preferred"
    )
    print(
        f"Względne obciążenie (1.0 ≈ preferred cadence): "
        f"PFJ {s['pfj']}, tibia {s['tibia']}, Achilles {s['achilles']}"
    )
    print(
        f"Zmiana vs ta sama prędkość/nachylenie bez cue kadencji: "
        f"PFJ {d['pfj']:+.1f}%, tibia {d['tibia']:+.1f}%, Achilles {d['achilles']:+.1f}%"
    )
    print("Demo edukacyjne (wzorzec Van Hooren) — nie diagnoza / nie CE.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
