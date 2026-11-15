"""Parse Van Hooren OSF tissue-loading Excel trials (folder 08)."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
import pandas as pd

# Filename stem patterns after Sub_XX_
_CONDITION_MAP: list[tuple[re.Pattern[str], dict]] = [
    (re.compile(r"^(\d+)ms$", re.I), {}),  # filled below via speed
    (re.compile(r"^(\d+(?:\.\d+)?)ms$", re.I), {}),
]

# Explicit map from filename token → experimental factors
# Speeds in paper: 2.78, 3.0, 3.33, 4.0, 5.0 m/s
# Grades: ±3°, ±6°; cadence ±10 steps/min; trunk lean ignored for surrogate v1
CONDITION_FACTORS: dict[str, dict[str, float]] = {
    "278ms": {"speed_mps": 2.78, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
    "3ms": {"speed_mps": 3.0, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
    "333ms": {"speed_mps": 3.33, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
    "4ms": {"speed_mps": 4.0, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
    "5ms": {"speed_mps": 5.0, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
    "3deg_up": {"speed_mps": 3.33, "grade_deg": 3.0, "cadence_delta_spm": 0.0},
    "3deg_down": {"speed_mps": 3.33, "grade_deg": -3.0, "cadence_delta_spm": 0.0},
    "6deg_up": {"speed_mps": 3.33, "grade_deg": 6.0, "cadence_delta_spm": 0.0},
    "6deg_down": {"speed_mps": 3.33, "grade_deg": -6.0, "cadence_delta_spm": 0.0},
    "highfreq": {"speed_mps": 3.33, "grade_deg": 0.0, "cadence_delta_spm": 10.0},
    "lowfreq": {"speed_mps": 3.33, "grade_deg": 0.0, "cadence_delta_spm": -10.0},
    "trunklean": {"speed_mps": 3.33, "grade_deg": 0.0, "cadence_delta_spm": 0.0},
}

# Columns used for peak / cumulative damage proxies (paper-style)
_PEAK_COLS = {
    "pfj_stress_r": "Patellofemoral_Stress_r",
    "pfj_stress_l": "Patellofemoral_Stress_l",
    "tibia_stress_r": "Tibia_Stress_r",
    "tibia_stress_l": "Tibia_Stress_l",
    "achilles_force_r": "AchillesTendon_Force_r",
    "achilles_force_l": "AchillesTendon_Force_l",
}
_IMPULSE_COLS = {
    "pfj_wimp_r": "Patellofemoral_WeightedImpulse_r",
    "pfj_wimp_l": "Patellofemoral_WeightedImpulse_l",
    "tibia_wimp_r": "Tibia_WeightedImpulse_r",
    "tibia_wimp_l": "Tibia_WeightedImpulse_l",
    "achilles_wimp_r": "AchillesTendon_WeightedImpulse_r",
    "achilles_wimp_l": "AchillesTendon_WeightedImpulse_l",
}

_STEM_RE = re.compile(r"^Sub_(\d+)_(.+)_FS$", re.I)


@dataclass(frozen=True)
class TrialMeta:
    subject: int
    condition: str
    speed_mps: float
    grade_deg: float
    cadence_delta_spm: float
    path: str

    def to_dict(self) -> dict:
        return asdict(self)


def parse_trial_filename(path: Path | str) -> TrialMeta:
    p = Path(path)
    stem = p.stem
    m = _STEM_RE.match(stem)
    if not m:
        raise ValueError(f"Unrecognized tissue file name: {p.name}")
    subject = int(m.group(1))
    condition = m.group(2)
    if condition not in CONDITION_FACTORS:
        raise ValueError(f"Unknown condition token {condition!r} in {p.name}")
    factors = CONDITION_FACTORS[condition]
    return TrialMeta(
        subject=subject,
        condition=condition,
        speed_mps=float(factors["speed_mps"]),
        grade_deg=float(factors["grade_deg"]),
        cadence_delta_spm=float(factors["cadence_delta_spm"]),
        path=str(p),
    )


def _read_trial_frame(path: Path) -> pd.DataFrame:
    # Last sheet holds the time series (Dutch dummy sheets Blad1.. are empty).
    xl = pd.ExcelFile(path)
    sheet = xl.sheet_names[-1]
    df = pd.read_excel(xl, sheet_name=sheet)
    return df


def summarize_trial_xlsx(path: Path | str) -> dict:
    """Peak + cumulative weighted-impulse summaries (mean of L/R)."""
    path = Path(path)
    meta = parse_trial_filename(path)
    df = _read_trial_frame(path)
    missing = [
        c
        for c in list(_PEAK_COLS.values()) + list(_IMPULSE_COLS.values())
        if c not in df.columns
    ]
    if missing:
        raise ValueError(f"{path.name} missing columns: {missing[:4]}")

    def peak_mean(r_col: str, l_col: str) -> float:
        return float(np.nanmean([df[r_col].max(skipna=True), df[l_col].max(skipna=True)]))

    def cum_mean(r_col: str, l_col: str) -> float:
        # WeightedImpulse in file is per-sample contribution; sum over time ≈ cumulative.
        return float(
            np.nanmean([df[r_col].sum(skipna=True), df[l_col].sum(skipna=True)])
        )

    out = meta.to_dict()
    out.update(
        {
            "pfj_peak_stress": peak_mean(
                _PEAK_COLS["pfj_stress_r"], _PEAK_COLS["pfj_stress_l"]
            ),
            "tibia_peak_stress": peak_mean(
                _PEAK_COLS["tibia_stress_r"], _PEAK_COLS["tibia_stress_l"]
            ),
            "achilles_peak_force": peak_mean(
                _PEAK_COLS["achilles_force_r"], _PEAK_COLS["achilles_force_l"]
            ),
            "pfj_cum_wimp": cum_mean(
                _IMPULSE_COLS["pfj_wimp_r"], _IMPULSE_COLS["pfj_wimp_l"]
            ),
            "tibia_cum_wimp": cum_mean(
                _IMPULSE_COLS["tibia_wimp_r"], _IMPULSE_COLS["tibia_wimp_l"]
            ),
            "achilles_cum_wimp": cum_mean(
                _IMPULSE_COLS["achilles_wimp_r"], _IMPULSE_COLS["achilles_wimp_l"]
            ),
            "n_samples": int(len(df)),
        }
    )
    return out


def add_relative_to_baseline(df: pd.DataFrame) -> pd.DataFrame:
    """Divide cumulative damage by each subject's 333ms flat preferred trial."""
    out = df.copy()
    base = out[out["condition"] == "333ms"].set_index("subject")
    if base.empty:
        raise RuntimeError("No 333ms baseline trials found")
    for site, col in [
        ("pfj", "pfj_cum_wimp"),
        ("tibia", "tibia_cum_wimp"),
        ("achilles", "achilles_cum_wimp"),
    ]:
        rel = []
        for _, row in out.iterrows():
            b = base.loc[row["subject"], col] if row["subject"] in base.index else np.nan
            rel.append(float(row[col] / b) if b and np.isfinite(b) and b != 0 else np.nan)
        out[f"{site}_rel_cum"] = rel
    # Approximate cadence_delta_pct assuming preferred ~170 spm (for API parity).
    out["cadence_delta_pct"] = out["cadence_delta_spm"] / 170.0
    return out
