#!/usr/bin/env python3
"""CLI: fused tissue × load × symptoms × capacity risk index."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from cadence_study.fused_risk import FusedRiskInput, fuse_risk  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(
        description="Explainable fused overload risk (not a validated injury predictor)"
    )
    p.add_argument("--speed", type=float, default=3.33)
    p.add_argument("--grade", type=float, default=0.0)
    p.add_argument("--cadence-pct", type=float, default=0.0)
    p.add_argument(
        "--focus",
        default="any",
        choices=["any", "pfj", "tibia", "achilles"],
        help="Optional tissue focus (e.g. knee front → pfj)",
    )
    p.add_argument(
        "--km7",
        default="similar",
        choices=["down", "similar", "up_10_20", "up_20_40", "up_40", "chaos"],
    )
    p.add_argument("--hard14", type=int, default=1)
    p.add_argument(
        "--long14",
        default="similar",
        choices=["none", "shorter", "similar", "up_10_20", "up_20_40", "up_40"],
    )
    p.add_argument(
        "--event",
        action="append",
        default=[],
        choices=[
            "new_shoes",
            "km_spike",
            "first_quality",
            "first_hills",
            "race",
            "return_7d",
        ],
    )
    p.add_argument("--pain-days", type=int, default=0)
    p.add_argument("--prior-injury", action="store_true")
    p.add_argument(
        "--impact",
        default="none",
        choices=["none", "run_through", "reduced", "missed_2", "break", "returning"],
    )
    p.add_argument("--strength14", type=int, default=1)
    p.add_argument(
        "--sleep",
        default="7_8",
        choices=["lt6", "6_7", "7_8", "gt8", "variable"],
    )
    p.add_argument("--rest-days", type=int, default=2)
    p.add_argument("--json", action="store_true")
    args = p.parse_args()

    inp = FusedRiskInput(
        speed_mps=args.speed,
        grade_deg=args.grade,
        cadence_delta_pct=args.cadence_pct,
        focus_site=args.focus,
        km_last7_vs_typical=args.km7,
        hard_sessions_14d=args.hard14,
        longest_vs_typical=args.long14,
        events=args.event or [],
        pain_days_14d=args.pain_days,
        prior_injury_12m=args.prior_injury,
        training_impact=args.impact,
        strength_sessions_14d=args.strength14,
        sleep_band=args.sleep,
        rest_days_per_week=args.rest_days,
    )
    res = fuse_risk(inp)
    if args.json:
        print(json.dumps(res.to_dict(), indent=2, ensure_ascii=False))
        return 0

    print(f"Score {res.score_0_100}/100  ·  level={res.level}")
    print(
        f"Tissue focus={res.tissue.get('focus')}  "
        f"rel PFJ/tib/AT={res.tissue['pfj']}/{res.tissue['tibia']}/{res.tissue['achilles']}"
    )
    print("Components:", res.components)
    print("Powody:")
    for r in res.reasons:
        print(f"  - {r}")
    print("Akcje:")
    for a in res.actions:
        print(f"  - {a}")
    print(res.disclaimer)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
