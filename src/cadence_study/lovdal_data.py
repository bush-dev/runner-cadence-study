"""Lövdal / Groningen day-approach loaders (CC0-1.0, DOI 10.34894/UWU9PV)."""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

DAY_FEATURE_BASE = [
    "nr. sessions",
    "total km",
    "km Z3-4",
    "km Z5-T1-T2",
    "km sprinting",
    "strength training",
    "hours alternative",
    "perceived exertion",
    "perceived trainingSuccess",
    "perceived recovery",
]

N_DAYS = 7
N_FEATS = len(DAY_FEATURE_BASE)  # 10


def default_day_csv(repo_root: Path | None = None) -> Path:
    root = repo_root or Path(__file__).resolve().parents[2]
    return root / "data" / "raw" / "lovdal" / "day_approach_maskedID_timeseries.csv"


def day_feature_columns() -> list[str]:
    cols: list[str] = []
    for d in range(N_DAYS):
        suffix = "" if d == 0 else f".{d}"
        cols.extend(f"{name}{suffix}" for name in DAY_FEATURE_BASE)
    return cols


def load_day_frame(csv_path: Path | None = None) -> pd.DataFrame:
    path = Path(csv_path) if csv_path else default_day_csv()
    if not path.exists():
        raise FileNotFoundError(
            f"Missing {path}. Run: python scripts/download_lovdal.py"
        )
    df = pd.read_csv(path)
    need = day_feature_columns() + ["Athlete ID", "injury", "Date"]
    missing = [c for c in need if c not in df.columns]
    if missing:
        raise ValueError(f"Unexpected day CSV schema, missing: {missing[:5]}")
    return df


def paper_athlete_split(
    df: pd.DataFrame, *, n_test_athletes: int = 10
) -> tuple[np.ndarray, np.ndarray]:
    """Last N sorted Athlete IDs = test (replication of authors' notebook)."""
    athletes = np.array(sorted(df["Athlete ID"].unique()))
    if n_test_athletes >= len(athletes):
        raise ValueError("n_test_athletes must be < n athletes")
    test_ids = athletes[-n_test_athletes:]
    train_ids = athletes[:-n_test_athletes]
    return train_ids, test_ids


def healthy_mean_std(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    feats = day_feature_columns()
    healthy = df.loc[df["injury"] == 0, ["Athlete ID", *feats]]
    mean = healthy.groupby("Athlete ID")[feats].mean()
    std = healthy.groupby("Athlete ID")[feats].std().replace(0.0, 0.01).fillna(0.01)
    return mean, std


def normalize_features(
    df: pd.DataFrame, mean: pd.DataFrame, std: pd.DataFrame
) -> np.ndarray:
    """Athlete-wise z-score of the 70 day features → (n, 70)."""
    feats = day_feature_columns()
    X = df[feats].to_numpy(dtype=np.float64)
    ids = df["Athlete ID"].to_numpy()
    out = np.empty_like(X)
    # vectorize per athlete
    for aid in np.unique(ids):
        mask = ids == aid
        if aid not in mean.index:
            # unseen athlete: fall back to global healthy stats
            mu = mean.mean().to_numpy()
            su = std.mean().to_numpy()
        else:
            mu = mean.loc[aid].to_numpy()
            su = std.loc[aid].to_numpy()
        su = np.where(su == 0, 0.01, su)
        out[mask] = (X[mask] - mu) / su
    return np.nan_to_num(out, nan=0.0, posinf=0.0, neginf=0.0)


def to_sequences(X70: np.ndarray) -> np.ndarray:
    """(n, 70) → (n, 7, 10). Day index 0 = 7 days before event; 6 = day before."""
    if X70.ndim != 2 or X70.shape[1] != N_DAYS * N_FEATS:
        raise ValueError(f"Expected (n, {N_DAYS * N_FEATS}), got {X70.shape}")
    return X70.reshape(-1, N_DAYS, N_FEATS)


def balanced_indices(
    y: np.ndarray,
    athlete_ids: np.ndarray,
    *,
    samples_per_class: int,
    rng: np.random.Generator,
) -> np.ndarray:
    """With-replacement balanced sample across athletes that have both classes."""
    athletes = []
    for aid in np.unique(athlete_ids):
        mask = athlete_ids == aid
        if (y[mask] == 0).any() and (y[mask] == 1).any():
            athletes.append(aid)
    if not athletes:
        raise RuntimeError("No athlete with both injury and healthy events")
    per = max(1, samples_per_class // len(athletes))
    picks: list[int] = []
    index = np.arange(len(y))
    for aid in athletes:
        mask = athlete_ids == aid
        neg = index[mask & (y == 0)]
        pos = index[mask & (y == 1)]
        picks.extend(rng.choice(neg, size=per, replace=True).tolist())
        picks.extend(rng.choice(pos, size=per, replace=True).tolist())
    return np.array(picks, dtype=np.int64)
