#!/usr/bin/env python3
"""Train bagged XGB (+ optional day Transformer) on Lövdal day-approach."""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from cadence_study.train_transformer_day import TransformerRunConfig, run_transformer_day
from cadence_study.train_xgb_day import XgbRunConfig, run_xgb_day


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--skip-transformer", action="store_true")
    p.add_argument("--xgb-exp", type=int, default=5)
    p.add_argument("--xgb-bags", type=int, default=9)
    p.add_argument("--tf-exp", type=int, default=3)
    p.add_argument("--tf-epochs", type=int, default=12)
    p.add_argument("--samples-per-class", type=int, default=2048)
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1]
    reports = root / "reports"
    reports.mkdir(parents=True, exist_ok=True)

    print("=== bagged XGBoost (day) ===")
    xgb = run_xgb_day(
        XgbRunConfig(
            n_exp=args.xgb_exp,
            n_bags=args.xgb_bags,
            samples_per_class=args.samples_per_class,
            seed=args.seed,
        )
    )
    print(
        f"XGB mean ROC-AUC={xgb['mean_roc_auc']:.4f} ± {xgb['std_roc_auc']:.4f} "
        f"(paper day≈{xgb['paper_reported_day_auc']})"
    )

    tf = None
    if not args.skip_transformer:
        print("=== day TransformerEncoder ===")
        tf = run_transformer_day(
            TransformerRunConfig(
                n_exp=args.tf_exp,
                epochs=args.tf_epochs,
                samples_per_class=args.samples_per_class,
                seed=args.seed,
            )
        )
        print(
            f"TF  mean ROC-AUC={tf['mean_roc_auc']:.4f} ± {tf['std_roc_auc']:.4f}"
        )

    payload = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "name": "Lövdal injury prediction replication data",
            "doi": "10.34894/UWU9PV",
            "license": "CC0-1.0",
            "approach": "day",
            "split": "last_10_sorted_athlete_ids",
        },
        "xgboost": xgb,
        "transformer": tf,
        "verdict": _verdict(xgb, tf),
    }
    out = reports / "lovdal_day_metrics.json"
    out.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out}")


def _verdict(xgb: dict, tf: dict | None) -> str:
    if tf is None:
        return (
            f"Bagged XGB mean ROC-AUC {xgb['mean_roc_auc']:.3f} "
            f"(paper day 0.724). Transformer skipped."
        )
    delta = tf["mean_roc_auc"] - xgb["mean_roc_auc"]
    if delta > 0.01:
        winner = "Transformer edged XGB"
    elif delta < -0.01:
        winner = "XGB edged Transformer"
    else:
        winner = "XGB ≈ Transformer"
    return (
        f"{winner}: XGB {xgb['mean_roc_auc']:.3f} vs TF {tf['mean_roc_auc']:.3f} "
        f"(Δ={delta:+.3f}); paper day AUC≈0.724. Not a recreational fused-risk model."
    )


if __name__ == "__main__":
    main()
