#!/usr/bin/env python3
"""Offline: RIC run stride rate vs injured (no new subjects / no video).

Uses local runphenotype processed tables if present.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument(
        "--ric-root",
        type=Path,
        default=Path.home() / "Repos/runphenotype/data/processed",
    )
    p.add_argument("--out", type=Path, default=Path("data/processed/ric_stride_rate_summary.json"))
    args = p.parse_args()

    feat = args.ric_root / "ric_discrete_features.parquet"
    lab = args.ric_root / "sessions_labeled.parquet"
    if not feat.exists() or not lab.exists():
        print(f"Missing RIC tables under {args.ric_root}", file=sys.stderr)
        return 2

    F = pd.read_parquet(feat)
    L = pd.read_parquet(lab)
    # Join on filename if present
    key = "filename" if "filename" in F.columns and "filename" in L.columns else None
    if key is None:
        print("No shared filename key", file=sys.stderr)
        return 2
    rate_col = "run_mean_STRIDE_RATE"
    f_sub = F[[key, rate_col]].rename(columns={rate_col: "stride_rate"})
    df = L.drop(columns=[rate_col], errors="ignore").merge(f_sub, on=key, how="inner")
    if "modality" in df.columns:
        df = df[df["modality"].astype(str).str.lower().eq("run")]
    # RIC: "No injury" = healthy; other InjDefn values = injured-at-test
    inj_defn = df["InjDefn"].astype(str)
    injured = inj_defn.notna() & ~inj_defn.isin({"No injury", "nan", "None", ""})

    sr = pd.to_numeric(df["stride_rate"], errors="coerce")
    mask = sr.notna()
    sr, injured = sr[mask], injured[mask]

    def stats(x: pd.Series) -> dict:
        return {
            "n": int(x.shape[0]),
            "mean": round(float(x.mean()), 3),
            "std": round(float(x.std(ddof=1)), 3) if len(x) > 1 else None,
            "median": round(float(x.median()), 3),
        }

    out = {
        "n_total": int(mask.sum()),
        "n_injured": int(injured.sum()),
        "n_healthy": int((~injured).sum()),
        "stride_rate_injured": stats(sr[injured]),
        "stride_rate_healthy": stats(sr[~injured]),
        "mean_diff_injured_minus_healthy": round(
            float(sr[injured].mean() - sr[~injured].mean()), 3
        ),
        "disclaimer": (
            "Cross-sectional RIC association only — not causal, not gait-retraining evidence. "
            "No new subjects; uses existing local extract."
        ),
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(out, indent=2))
    print(json.dumps(out, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
