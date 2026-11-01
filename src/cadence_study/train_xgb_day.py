"""Bagged XGBoost day-approach baseline (Lövdal-style)."""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
from sklearn.metrics import average_precision_score, roc_auc_score
from xgboost import XGBClassifier

from cadence_study.lovdal_data import (
    balanced_indices,
    healthy_mean_std,
    load_day_frame,
    normalize_features,
    paper_athlete_split,
)


@dataclass
class XgbRunConfig:
    n_test_athletes: int = 10
    n_bags: int = 9
    n_exp: int = 5
    samples_per_class: int = 2048
    calibration: str = "sigmoid"
    depths: tuple[int, ...] = (2, 3)
    n_estimators: tuple[int, ...] = (256, 512)
    learning_rate: float = 0.01
    seed: int = 42


def _fit_bag(
    X_train: np.ndarray,
    y_train: np.ndarray,
    *,
    depth: int,
    n_estimators: int,
    lr: float,
    seed: int,
) -> XGBClassifier:
    # AUC comparison does not need Platt scaling; sklearn≥1.6 dropped cv="prefit".
    model = XGBClassifier(
        objective="binary:logistic",
        learning_rate=lr,
        max_depth=depth,
        n_estimators=n_estimators,
        eval_metric="auc",
        importance_type="total_gain",
        n_jobs=1,
        random_state=seed,
        verbosity=0,
    )
    model.fit(X_train, y_train)
    return model


def run_xgb_day(cfg: XgbRunConfig | None = None) -> dict:
    cfg = cfg or XgbRunConfig()
    df = load_day_frame()
    train_ids, test_ids = paper_athlete_split(df, n_test_athletes=cfg.n_test_athletes)
    train_df = df[df["Athlete ID"].isin(train_ids)].copy()
    test_df = df[df["Athlete ID"].isin(test_ids)].copy()

    train_mean, train_std = healthy_mean_std(train_df)
    test_mean, test_std = healthy_mean_std(test_df)

    X_train_full = normalize_features(train_df, train_mean, train_std)
    y_train_full = train_df["injury"].to_numpy(dtype=int)
    aid_train = train_df["Athlete ID"].to_numpy()

    X_test = normalize_features(test_df, test_mean, test_std)
    y_test = test_df["injury"].to_numpy(dtype=int)

    exp_aucs: list[float]
    exp_aps: list[float]
    exp_aucs = []
    exp_aps = []

    for exp in range(cfg.n_exp):
        models = []
        for bag in range(cfg.n_bags):
            bag_rng = np.random.default_rng(cfg.seed + exp * 100 + bag)
            tr_idx = balanced_indices(
                y_train_full,
                aid_train,
                samples_per_class=cfg.samples_per_class,
                rng=bag_rng,
            )
            depth = int(bag_rng.choice(cfg.depths))
            n_est = int(bag_rng.choice(cfg.n_estimators))
            models.append(
                _fit_bag(
                    X_train_full[tr_idx],
                    y_train_full[tr_idx],
                    depth=depth,
                    n_estimators=n_est,
                    lr=cfg.learning_rate,
                    seed=int(bag_rng.integers(0, 1_000_000)),
                )
            )
        probs = np.mean([m.predict_proba(X_test)[:, 1] for m in models], axis=0)
        exp_aucs.append(float(roc_auc_score(y_test, probs)))
        exp_aps.append(float(average_precision_score(y_test, probs)))

    return {
        "model": "bagged_xgboost_day",
        "config": asdict(cfg),
        "n_train_rows": int(len(train_df)),
        "n_test_rows": int(len(test_df)),
        "n_train_athletes": int(len(train_ids)),
        "n_test_athletes": int(len(test_ids)),
        "test_injury_rate": float(y_test.mean()),
        "test_athletes": [int(x) for x in test_ids],
        "exp_roc_auc": exp_aucs,
        "exp_pr_auc": exp_aps,
        "mean_roc_auc": float(np.mean(exp_aucs)),
        "std_roc_auc": float(np.std(exp_aucs)),
        "mean_pr_auc": float(np.mean(exp_aps)),
        "paper_reported_day_auc": 0.724,
    }
