"""Fitted surrogate of Van Hooren OpenSim tissue cumulative-damage indices."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

FEATURE_NAMES = ("speed_mps", "grade_deg", "cadence_delta_spm")
TARGET_NAMES = ("pfj_rel_cum", "tibia_rel_cum", "achilles_rel_cum")


def default_surrogate_path(repo_root: Path | None = None) -> Path:
    root = repo_root or Path(__file__).resolve().parents[2]
    return root / "models" / "tissue_surrogate_ridge.json"


def _poly2_features(speed: float, grade: float, cad_spm: float) -> np.ndarray:
    """Manual degree-2 polynomial (bias + linear + pairwise + squares)."""
    x0, x1, x2 = float(speed), float(grade), float(cad_spm)
    return np.array(
        [
            1.0,
            x0,
            x1,
            x2,
            x0 * x0,
            x1 * x1,
            x2 * x2,
            x0 * x1,
            x0 * x2,
            x1 * x2,
        ],
        dtype=np.float64,
    )


@dataclass
class TissueSurrogateModel:
    """Multi-output ridge on poly-2 features; JSON-serializable.

    Targets are fit in log-space; predictions are exp() then divided by the
    prediction at the reference condition (3.33 m/s, 0°, preferred cadence)
    so the reference maps to 1.0.
    """

    coefs: dict[str, list[float]]  # target → length-10 weights (log space)
    feature_names: tuple[str, ...] = FEATURE_NAMES
    target_names: tuple[str, ...] = TARGET_NAMES
    preferred_spm_for_pct: float = 170.0
    ref_speed_mps: float = 3.33
    ref_grade_deg: float = 0.0
    ref_cadence_delta_spm: float = 0.0
    train_metrics: dict | None = None
    attribution: dict | None = None

    def _raw_log_pred(self, speed: float, grade: float, cad_spm: float) -> dict[str, float]:
        phi = _poly2_features(speed, grade, cad_spm)
        out: dict[str, float] = {}
        for name in self.target_names:
            w = np.asarray(self.coefs[name], dtype=np.float64)
            out[name] = float(np.dot(w, phi))
        return out

    def predict_rel(
        self,
        *,
        speed_mps: float,
        grade_deg: float,
        cadence_delta_pct: float = 0.0,
    ) -> dict[str, float]:
        cad_spm = float(cadence_delta_pct) * float(self.preferred_spm_for_pct)
        raw = self._raw_log_pred(speed_mps, grade_deg, cad_spm)
        ref = self._raw_log_pred(
            self.ref_speed_mps, self.ref_grade_deg, self.ref_cadence_delta_spm
        )
        out: dict[str, float] = {}
        for name in self.target_names:
            # exp(log_y - log_y_ref) = y / y_ref_hat → reference ≈ 1.0
            out[name] = float(np.exp(raw[name] - ref[name]))
        return out

    def to_json_dict(self) -> dict:
        return {
            "coefs": self.coefs,
            "feature_names": list(self.feature_names),
            "target_names": list(self.target_names),
            "preferred_spm_for_pct": self.preferred_spm_for_pct,
            "ref_speed_mps": self.ref_speed_mps,
            "ref_grade_deg": self.ref_grade_deg,
            "ref_cadence_delta_spm": self.ref_cadence_delta_spm,
            "train_metrics": self.train_metrics,
            "attribution": self.attribution,
            "feature_map": "poly2(bias, x, x^2, interactions)",
            "target_transform": "log(rel_cum); predict exp(log_y - log_y_ref)",
        }

    @classmethod
    def from_json_dict(cls, payload: dict) -> "TissueSurrogateModel":
        return cls(
            coefs={k: list(map(float, v)) for k, v in payload["coefs"].items()},
            feature_names=tuple(payload.get("feature_names", FEATURE_NAMES)),
            target_names=tuple(payload.get("target_names", TARGET_NAMES)),
            preferred_spm_for_pct=float(payload.get("preferred_spm_for_pct", 170.0)),
            ref_speed_mps=float(payload.get("ref_speed_mps", 3.33)),
            ref_grade_deg=float(payload.get("ref_grade_deg", 0.0)),
            ref_cadence_delta_spm=float(payload.get("ref_cadence_delta_spm", 0.0)),
            train_metrics=payload.get("train_metrics"),
            attribution=payload.get("attribution"),
        )

    def save(self, path: Path | None = None) -> Path:
        path = path or default_surrogate_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(self.to_json_dict(), indent=2) + "\n", encoding="utf-8")
        return path

    @classmethod
    def load(cls, path: Path | None = None) -> "TissueSurrogateModel":
        path = path or default_surrogate_path()
        if not path.exists():
            raise FileNotFoundError(
                f"Missing fitted surrogate at {path}. "
                "Run scripts/train_tissue_surrogate.py after building the Van Hooren table."
            )
        return cls.from_json_dict(json.loads(path.read_text(encoding="utf-8")))


def design_matrix(df) -> np.ndarray:
    rows = [
        _poly2_features(r.speed_mps, r.grade_deg, r.cadence_delta_spm)
        for r in df.itertuples(index=False)
    ]
    return np.asarray(rows, dtype=np.float64)


def fit_ridge_surrogate(
    df,
    *,
    alpha: float = 1.0,
    preferred_spm_for_pct: float = 170.0,
) -> tuple[TissueSurrogateModel, dict]:
    """Fit multi-output ridge; also report leave-one-subject-out R²."""
    from sklearn.linear_model import Ridge
    from sklearn.metrics import mean_absolute_error, r2_score

    # drop trunklean / nan relatives
    work = df.dropna(subset=list(TARGET_NAMES)).copy()
    X = design_matrix(work)
    metrics: dict = {"targets": {}, "loso": {}}
    coefs: dict[str, list[float]] = {}

    # Floor for log; tiny relatives (e.g. Achilles downhill) still informative.
    eps = 1e-4

    for target in TARGET_NAMES:
        y = np.clip(work[target].to_numpy(dtype=np.float64), eps, None)
        y_log = np.log(y)
        model = Ridge(alpha=alpha, fit_intercept=False)
        model.fit(X, y_log)
        coefs[target] = [float(v) for v in model.coef_]

        # In-sample on original relative scale with ref calibration
        pred_log = model.predict(X)
        # calibrate by mean log at 333ms rows if present
        ref_mask = (
            (work["speed_mps"] == 3.33)
            & (work["grade_deg"] == 0.0)
            & (work["cadence_delta_spm"] == 0.0)
        )
        if ref_mask.any():
            ref_log = float(np.mean(pred_log[ref_mask.to_numpy()]))
        else:
            ref_log = float(model.predict(_poly2_features(3.33, 0.0, 0.0).reshape(1, -1))[0])
        pred = np.exp(pred_log - ref_log)
        metrics["targets"][target] = {
            "r2_in_sample": float(r2_score(y, pred)),
            "mae_in_sample": float(mean_absolute_error(y, pred)),
            "mae_log_in_sample": float(mean_absolute_error(y_log, pred_log)),
        }

        # LOSO on original scale with per-fold ref calibration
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
            ref_log_fold = float(m.predict(_poly2_features(3.33, 0.0, 0.0).reshape(1, -1))[0])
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
        "dataset": "Van Hooren OSF 7qbxc tissue loading (OpenSim-derived)",
        "doi": "10.17605/OSF.IO/7QBXC",
        "paper": "Van Hooren et al., Scand J Med Sci Sports 2024",
        "target": "within-subject relative cumulative weighted impulse vs 3.33 m/s flat preferred",
        "license_note": "OSF node marked No License — research/demo use; verify before commercial",
    }
    surrogate = TissueSurrogateModel(
        coefs=coefs,
        preferred_spm_for_pct=preferred_spm_for_pct,
        train_metrics=metrics,
        attribution=attribution,
    )
    return surrogate, metrics
