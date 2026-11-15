"""Model B2 — ridge surrogate of Van Hooren DO muscle-force proxies."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from cadence_study.tissue_surrogate import (
    FEATURE_NAMES,
    TissueSurrogateModel,
    _poly2_features,
    design_matrix,
)
from cadence_study.vanhooren_do_io import PROXY_SITES, REL_TARGET_NAMES

PROXY_SITE_TO_TARGET = {site: f"{site}_rel" for site in PROXY_SITES}


def default_muscle_proxy_path(repo_root: Path | None = None) -> Path:
    root = repo_root or Path(__file__).resolve().parents[2]
    return root / "models" / "muscle_proxy_surrogate_ridge.json"


def fit_muscle_proxy_surrogate(
    df,
    *,
    alpha: float = 1.0,
    preferred_spm_for_pct: float = 170.0,
) -> tuple[TissueSurrogateModel, dict]:
    """Same ridge poly-2 recipe as Model A, targets = DO muscle-group relatives."""
    from sklearn.linear_model import Ridge
    from sklearn.metrics import mean_absolute_error, r2_score

    targets = list(REL_TARGET_NAMES)
    work = df.dropna(subset=targets).copy()
    X = design_matrix(work)
    metrics: dict = {"targets": {}, "loso": {}}
    coefs: dict[str, list[float]] = {}
    eps = 1e-4

    for target in targets:
        y = np.clip(work[target].to_numpy(dtype=np.float64), eps, None)
        y_log = np.log(y)
        model = Ridge(alpha=alpha, fit_intercept=False)
        model.fit(X, y_log)
        coefs[target] = [float(v) for v in model.coef_]

        pred_log = model.predict(X)
        ref_mask = (
            (work["speed_mps"] == 3.33)
            & (work["grade_deg"] == 0.0)
            & (work["cadence_delta_spm"] == 0.0)
        )
        if ref_mask.any():
            ref_log = float(np.mean(pred_log[ref_mask.to_numpy()]))
        else:
            ref_log = float(
                model.predict(_poly2_features(3.33, 0.0, 0.0).reshape(1, -1))[0]
            )
        pred = np.exp(pred_log - ref_log)
        metrics["targets"][target] = {
            "r2_in_sample": float(r2_score(y, pred)),
            "mae_in_sample": float(mean_absolute_error(y, pred)),
            "mae_log_in_sample": float(mean_absolute_error(y_log, pred_log)),
        }

        subjects = sorted(work["subject"].unique())
        y_true_all: list[float] = []
        y_pred_all: list[float] = []
        for sid in subjects:
            train = work[work["subject"] != sid]
            test = work[work["subject"] == sid]
            if train.empty or test.empty:
                continue
            y_tr = np.clip(train[target].to_numpy(dtype=np.float64), eps, None)
            m = Ridge(alpha=alpha, fit_intercept=False)
            m.fit(design_matrix(train), np.log(y_tr))
            pred_log_te = m.predict(design_matrix(test))
            ref_log_fold = float(
                m.predict(_poly2_features(3.33, 0.0, 0.0).reshape(1, -1))[0]
            )
            pred_te = np.exp(pred_log_te - ref_log_fold)
            y_true_all.extend(test[target].tolist())
            y_pred_all.extend(pred_te.tolist())
        if y_true_all:
            metrics["loso"][target] = {
                "r2": float(r2_score(y_true_all, y_pred_all)),
                "mae": float(mean_absolute_error(y_true_all, y_pred_all)),
                "n_subjects": int(len(subjects)),
            }

    attribution = {
        "dataset": "Van Hooren OSF 7qbxc TimeNorm DOforMean (OpenSim DO muscle forces)",
        "doi": "10.17605/OSF.IO/7QBXC",
        "paper": "Van Hooren et al., Scand J Med Sci Sports 2024",
        "kind": "muscle_force_proxy_ridge_v1",
        "proxies": {
            "patellar": "quads (recfem + vasti) mean tendon force",
            "rectus": "isolated rectus femoris mean tendon force (proximal-RF / hip-flexor proxy)",
            "iliopsoas": "iliacus + psoas mean tendon force (deep hip-flexor proxy)",
            "glute_med": "gluteus medius compartments mean tendon force (GTPS / trochanter proxy)",
            "itb": "TFL + gluteus medius mean tendon force (ITB-complex proxy)",
            "hamstring": "BF + SM/ST mean tendon force (proximal hamstring / ischial proxy)",
            "plantar": "FHL + FDL + tibialis posterior mean tendon force",
        },
        "not": (
            "direct PFJ/tibia/Achilles tissue stress; not validated enthesis stress "
            "(RF / ischial / iliopsoas / GTPS); ITB bar is not pure IT-band strain"
        ),
        "license_note": "OSF node marked No License — research/demo use; verify before commercial",
    }
    surrogate = TissueSurrogateModel(
        coefs=coefs,
        feature_names=FEATURE_NAMES,
        target_names=tuple(targets),
        preferred_spm_for_pct=preferred_spm_for_pct,
        train_metrics=metrics,
        attribution=attribution,
    )
    return surrogate, metrics


def predict_proxy_sites(
    model: TissueSurrogateModel,
    *,
    speed_mps: float,
    grade_deg: float,
    cadence_delta_pct: float = 0.0,
) -> dict[str, float]:
    """Return site→relative keys without `_rel` suffix."""
    raw = model.predict_rel(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=cadence_delta_pct,
    )
    out: dict[str, float] = {}
    for site, target in PROXY_SITE_TO_TARGET.items():
        if target in raw:
            out[site] = float(raw[target])
    return out


def load_muscle_proxy(path: Path | None = None) -> TissueSurrogateModel:
    path = path or default_muscle_proxy_path()
    if not path.exists():
        raise FileNotFoundError(
            f"Missing muscle-proxy surrogate at {path}. "
            "Run scripts/train_muscle_proxy_surrogate.py after building the DO table."
        )
    payload = json.loads(path.read_text(encoding="utf-8"))
    return TissueSurrogateModel.from_json_dict(payload)
