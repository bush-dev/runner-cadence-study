#!/usr/bin/env python3
"""Summarize TimeNorm DOforMean muscle forces → processed Model B2 table."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd

from cadence_study.vanhooren_do_io import add_relative_to_baseline, summarize_timenorm_xlsx


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument(
        "--raw-dir",
        type=Path,
        default=None,
        help="Directory with Sub_*_TimeNorm.xlsx",
    )
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1]
    raw = args.raw_dir or (root / "data" / "raw" / "vanhooren" / "timenorm")
    out_dir = root / "data" / "processed" / "vanhooren"
    out_dir.mkdir(parents=True, exist_ok=True)

    paths = sorted(raw.glob("Sub_*_TimeNorm.xlsx"))
    paths = [p for p in paths if "_trunklean_" not in p.name]
    if not paths:
        raise SystemExit(
            f"No TimeNorm xlsx in {raw}. Run scripts/download_vanhooren_timenorm.py"
        )

    rows = []
    for i, path in enumerate(paths, 1):
        try:
            rows.append(summarize_timenorm_xlsx(path))
        except Exception as exc:  # noqa: BLE001
            print(f"FAIL {path.name}: {exc}")
            continue
        if i % 10 == 0:
            print(f"summarized {i}/{len(paths)}")

    df = pd.DataFrame(rows)
    df = add_relative_to_baseline(df)
    csv_path = out_dir / "do_proxy_trial_summary.csv"
    pq_path = out_dir / "do_proxy_trial_summary.parquet"
    df.to_csv(csv_path, index=False)
    try:
        df.to_parquet(pq_path, index=False)
    except Exception as exc:  # noqa: BLE001
        print(f"parquet skipped: {exc}")
    meta = {
        "n_trials": int(len(df)),
        "n_subjects": int(df["subject"].nunique()),
        "conditions": sorted(df["condition"].unique().tolist()),
        "source": "OSF 7qbxc folder 09 Time-normalized data / DOforMean",
        "doi": "10.17605/OSF.IO/7QBXC",
        "proxies": {
            "patellar": "quads (recfem + vasti)",
            "rectus": "isolated rectus femoris (proximal attachment proxy)",
            "iliopsoas": "iliacus + psoas (deep hip-flexor proxy)",
            "glute_med": "gluteus medius only (GTPS / greater trochanter proxy)",
            "itb": "TFL + gluteus medius (ITB-complex proxy)",
            "hamstring": "BF LH/SH + SM/ST (proximal hamstring / ischial proxy)",
            "plantar": "FHL + FDL + tibialis posterior",
        },
    }
    (out_dir / "do_proxy_trial_summary.meta.json").write_text(
        json.dumps(meta, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Wrote {csv_path} ({len(df)} rows, {meta['n_subjects']} subjects)")


if __name__ == "__main__":
    main()
