#!/usr/bin/env python3
"""CLI what-if: speed / grade / cadence → relative PFJ, tibia, Achilles load."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from cadence_study.tissue_load import (  # noqa: E402
    compare_scenarios,
    compare_to_baseline,
    grade_pct_to_deg,
    pace_min_per_km_to_mps,
    recommend_unload,
    sweep_cadence,
    sweep_grade,
)


def _resolve_speed(args: argparse.Namespace) -> float:
    if args.pace is not None:
        return pace_min_per_km_to_mps(args.pace)
    return float(args.speed)


def _resolve_grade(args: argparse.Namespace) -> float:
    if args.grade_pct is not None:
        return grade_pct_to_deg(args.grade_pct)
    return float(args.grade)


def _resolve_compare_speed(args: argparse.Namespace, default: float) -> float:
    if args.compare_pace is not None:
        return pace_min_per_km_to_mps(args.compare_pace)
    if args.compare_speed is not None:
        return float(args.compare_speed)
    return default


def _resolve_compare_grade(args: argparse.Namespace, default: float) -> float:
    if args.compare_grade_pct is not None:
        return grade_pct_to_deg(args.compare_grade_pct)
    if args.compare_grade is not None:
        return float(args.compare_grade)
    return default


def _print_table(rows: list[dict], columns: list[str]) -> None:
    widths = {c: max(len(c), *(len(f"{r.get(c, '')}") for r in rows)) for c in columns}
    header = "  ".join(c.ljust(widths[c]) for c in columns)
    print(header)
    print("  ".join("-" * widths[c] for c in columns))
    for r in rows:
        print("  ".join(str(r.get(c, "")).ljust(widths[c]) for c in columns))


def main() -> int:
    p = argparse.ArgumentParser(
        description="Educational tissue-load what-if (no subjects / no video)"
    )
    p.add_argument("--speed", type=float, default=3.33, help="m/s (default ~12 km/h)")
    p.add_argument(
        "--pace",
        type=float,
        default=None,
        help="min/km (overrides --speed), e.g. 5.0",
    )
    p.add_argument("--grade", type=float, default=0.0, help="degrees (+ uphill)")
    p.add_argument(
        "--grade-pct",
        type=float,
        default=None,
        help="percent grade (overrides --grade), e.g. -8",
    )
    p.add_argument(
        "--cadence-pct",
        type=float,
        default=0.0,
        help="scenario cadence change vs preferred, e.g. 0.10 = +10%% (default 0)",
    )
    p.add_argument(
        "--focus",
        choices=["pfj", "tibia", "achilles", "any"],
        default="any",
        help="tissue to highlight / unload",
    )
    p.add_argument(
        "--mode",
        choices=["compare", "sweep-cadence", "sweep-grade", "recommend"],
        default="compare",
        help="compare scenarios | cadence table | grade table | unload tips",
    )
    # Optional second scenario (full A→B). Defaults = same speed/grade, preferred cadence.
    p.add_argument("--compare-speed", type=float, default=None)
    p.add_argument("--compare-pace", type=float, default=None)
    p.add_argument("--compare-grade", type=float, default=None)
    p.add_argument("--compare-grade-pct", type=float, default=None)
    p.add_argument(
        "--baseline-cadence-pct",
        type=float,
        default=0.0,
        help="baseline cadence delta for compare mode (default preferred=0)",
    )
    p.add_argument(
        "--backend",
        choices=["heuristic", "fitted"],
        default="heuristic",
        help="heuristic patterns or Van Hooren OpenSim ridge surrogate",
    )
    p.add_argument("--json", action="store_true")
    args = p.parse_args()

    speed = _resolve_speed(args)
    grade = _resolve_grade(args)

    if args.mode == "sweep-cadence":
        rows = sweep_cadence(
            speed_mps=speed, grade_deg=grade, focus=args.focus, backend=args.backend
        )
        payload = {
            "mode": "sweep-cadence",
            "speed_mps": speed,
            "grade_deg": grade,
            "focus": args.focus,
            "rows": rows,
        }
        if args.json:
            print(json.dumps(payload, indent=2))
            return 0
        print(f"Cadence sweep @ {speed:.2f} m/s, grade {grade:.1f}° (focus={args.focus})")
        _print_table(
            rows,
            [
                "cadence_delta_pct",
                "pfj",
                "tibia",
                "achilles",
                "focus_delta_pct_vs_preferred",
                "hottest",
            ],
        )
        print("Educational demo — not diagnosis / not CE.")
        return 0

    if args.mode == "sweep-grade":
        rows = sweep_grade(
            speed_mps=speed,
            cadence_delta_pct=args.cadence_pct,
            focus=args.focus,
            backend=args.backend,
        )
        payload = {
            "mode": "sweep-grade",
            "speed_mps": speed,
            "cadence_delta_pct": args.cadence_pct,
            "focus": args.focus,
            "rows": rows,
        }
        if args.json:
            print(json.dumps(payload, indent=2))
            return 0
        print(
            f"Grade sweep @ {speed:.2f} m/s, cadence {args.cadence_pct:+.0%} "
            f"(focus={args.focus})"
        )
        _print_table(
            rows,
            [
                "grade_deg",
                "grade_pct",
                "pfj",
                "tibia",
                "achilles",
                "focus_delta_pct_vs_flat",
                "hottest",
            ],
        )
        print("Educational demo — not diagnosis / not CE.")
        return 0

    if args.mode == "recommend":
        out = recommend_unload(
            speed_mps=speed,
            grade_deg=grade,
            cadence_delta_pct=args.cadence_pct,
            focus=args.focus if args.focus != "any" else "pfj",
            backend=args.backend,
        )
        if args.json:
            print(json.dumps(out, indent=2))
            return 0
        cur = out["current"]
        print(
            f"Current: {cur['speed_mps']} m/s, grade {cur['grade_deg']}°, "
            f"cadence {cur['cadence_delta_pct']:+.0%} | focus={out['focus']} "
            f"index={out['current_focus_index']:.3f}"
        )
        if not out["recommendations"]:
            print("No unload levers left in demo range.")
            return 0
        print("Suggested levers (ranked by focus relief):")
        for i, rec in enumerate(out["recommendations"], 1):
            print(
                f"  {i}. {rec['action']} → focus {rec['focus_delta_pct']:+.1f}% "
                f"(index {rec['focus_index']:.3f})"
            )
        print(out["disclaimer"])
        return 0

    # compare mode: full A→B if compare-* set; else cadence-only baseline helper
    b_speed = _resolve_compare_speed(args, speed)
    b_grade = _resolve_compare_grade(args, grade)
    full_compare = any(
        v is not None
        for v in (
            args.compare_speed,
            args.compare_pace,
            args.compare_grade,
            args.compare_grade_pct,
        )
    )
    if full_compare:
        out = compare_scenarios(
            a_speed_mps=speed,
            a_grade_deg=grade,
            a_cadence_delta_pct=args.baseline_cadence_pct,
            b_speed_mps=b_speed,
            b_grade_deg=b_grade,
            b_cadence_delta_pct=args.cadence_pct,
            focus=args.focus,
            backend=args.backend,
        )
    else:
        out = compare_to_baseline(
            speed_mps=speed,
            grade_deg=grade,
            cadence_delta_pct=args.cadence_pct,
            baseline_cadence_delta_pct=args.baseline_cadence_pct,
            focus=args.focus,
            backend=args.backend,
        )

    if args.json:
        print(json.dumps(out, indent=2))
        return 0

    a = out["baseline"]
    b = out["scenario"]
    d = out["delta_pct"]
    print(
        f"A (baseline): {a['speed_mps']} m/s, grade {a['grade_deg']}°, "
        f"cadence {a['cadence_delta_pct']:+.0%}"
    )
    print(
        f"B (scenario): {b['speed_mps']} m/s, grade {b['grade_deg']}°, "
        f"cadence {b['cadence_delta_pct']:+.0%}"
    )
    print(
        f"Relative load B: PFJ {b['pfj']}, tibia {b['tibia']}, Achilles {b['achilles']} "
        f"(hottest={out['hottest_scenario']})"
    )
    print(
        f"Δ B vs A: PFJ {d['pfj']:+.1f}%, tibia {d['tibia']:+.1f}%, "
        f"Achilles {d['achilles']:+.1f}% | focus={out['focus']} "
        f"{out['focus_delta_pct']:+.1f}%"
    )
    print(out["disclaimer"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
