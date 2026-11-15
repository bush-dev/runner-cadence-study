#!/usr/bin/env python3
"""Fit ridge poly-2 surrogate on Van Hooren tissue summary table."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd

from cadence_study.tissue_surrogate import (
    default_surrogate_path,
    fit_ridge_surrogate,
)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--alpha", type=float, default=1.0)
    p.add_argument("--table", type=Path, default=None)
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1]
    table = args.table or (
        root / "data" / "processed" / "vanhooren" / "tissue_trial_summary.csv"
    )
    if not table.exists():
        raise SystemExit(
            f"Missing {table}. Run download_vanhooren_tissue.py then build_vanhooren_table.py"
        )
    df = pd.read_csv(table)
    model, metrics = fit_ridge_surrogate(df, alpha=args.alpha)
    out = model.save(default_surrogate_path(root))
    reports = root / "reports"
    reports.mkdir(parents=True, exist_ok=True)
    metrics_path = reports / "tissue_surrogate_metrics.json"
    metrics_path.write_text(
        json.dumps(
            {
                "model_path": str(out.relative_to(root)),
                "n_rows": int(len(df)),
                "metrics": metrics,
                "attribution": model.attribution,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote {out}")
    print(f"Wrote {metrics_path}")
    for t, m in metrics.get("loso", {}).items():
        print(f"LOSO {t}: R²={m['r2']:.3f} MAE={m['mae']:.3f}")


if __name__ == "__main__":
    main()
