"""Parse Van Hooren OSF TimeNorm DO muscle forces (folder 09) into Model B2 proxies.

Maps OpenSim dynamic-optimization muscle tendon forces to educational soft-tissue
demand proxies:

- patellar ← quads (recfem + vasti) — distal / knee-extensor demand
- rectus ← isolated rectus femoris — proximal attachment / hip-flexor demand proxy
- iliopsoas ← iliacus + psoas — deep hip-flexor demand (differential vs rectus)
- glute_med ← gluteus medius compartments — GTPS / greater-trochanter demand proxy
- itb ← TFL + gluteus medius — ITB-complex demand (shares glmed with GTPS proxy)
- hamstring ← BF + SM/ST — proximal hamstring / ischial demand proxy
- plantar ← deep plantarflexors (FHL + FDL + tibialis posterior)

These are **muscle-force proxies**, not direct tissue-stress OpenSim targets
like Model A (PFJ / tibia / Achilles). Bone sites stay on Model B literature.
"""

from __future__ import annotations

import re
from pathlib import Path

import numpy as np
import pandas as pd

from cadence_study.vanhooren_io import TrialMeta, parse_trial_filename

_TN_STEM_RE = re.compile(r"^Sub_(\d+)_(.+)_TimeNorm$", re.I)

# Mean force over % gait cycle (DOforMean sheet).
MUSCLE_GROUPS: dict[str, tuple[str, ...]] = {
    "patellar": (
        "recfem_r",
        "vasint_r",
        "vaslat_r",
        "vasmed_r",
        "recfem_l",
        "vasint_l",
        "vaslat_l",
        "vasmed_l",
    ),
    # Isolated RF — educational proxy for proximal rectus / AIIS-region demand.
    # Not the same as patellar (quads aggregate) and not a validated enthesis model.
    "rectus": (
        "recfem_r",
        "recfem_l",
    ),
    "iliopsoas": (
        "iliacus_r",
        "iliacus_l",
        "psoas_r",
        "psoas_l",
    ),
    # Isolated glute med — educational proxy for GTPS / lateral hip insertion demand.
    "glute_med": (
        "glmed1_r",
        "glmed2_r",
        "glmed3_r",
        "glmed1_l",
        "glmed2_l",
        "glmed3_l",
    ),
    "itb": (
        "tfl_r",
        "tfl_l",
        "glmed1_r",
        "glmed2_r",
        "glmed3_r",
        "glmed1_l",
        "glmed2_l",
        "glmed3_l",
    ),
    "hamstring": (
        "bflh_r",
        "bfsh_r",
        "semimem_r",
        "semiten_r",
        "bflh_l",
        "bfsh_l",
        "semimem_l",
        "semiten_l",
    ),
    "plantar": (
        "fhl_r",
        "fdl_r",
        "tibpost_r",
        "fhl_l",
        "fdl_l",
        "tibpost_l",
    ),
}

PROXY_SITES: tuple[str, ...] = tuple(MUSCLE_GROUPS.keys())
REL_TARGET_NAMES: tuple[str, ...] = tuple(f"{s}_rel" for s in PROXY_SITES)


def parse_timenorm_filename(path: Path | str) -> TrialMeta:
    """Reuse tissue condition factors; TimeNorm stems end with _TimeNorm."""
    p = Path(path)
    m = _TN_STEM_RE.match(p.stem)
    if not m:
        raise ValueError(f"Unrecognized TimeNorm file name: {p.name}")
    # Adapt to tissue parser shape: Sub_XX_<cond>_FS
    fake = p.with_name(f"Sub_{int(m.group(1)):02d}_{m.group(2)}_FS.xlsx")
    meta = parse_trial_filename(fake)
    return TrialMeta(
        subject=meta.subject,
        condition=meta.condition,
        speed_mps=meta.speed_mps,
        grade_deg=meta.grade_deg,
        cadence_delta_spm=meta.cadence_delta_spm,
        path=str(p),
    )


def _group_mean_force(df: pd.DataFrame, muscles: tuple[str, ...]) -> float:
    missing = [c for c in muscles if c not in df.columns]
    if missing:
        raise ValueError(f"Missing muscle columns: {missing[:4]}")
    return float(np.nanmean([df[c].to_numpy(dtype=np.float64).mean() for c in muscles]))


def summarize_timenorm_xlsx(path: Path | str) -> dict:
    """Per-trial mean DO muscle force by Model B2 proxy group."""
    path = Path(path)
    meta = parse_timenorm_filename(path)
    df = pd.read_excel(path, sheet_name="DOforMean")
    out = meta.to_dict()
    for site, muscles in MUSCLE_GROUPS.items():
        out[f"{site}_force"] = _group_mean_force(df, muscles)
    out["n_samples"] = int(len(df))
    return out


def add_relative_to_baseline(df: pd.DataFrame) -> pd.DataFrame:
    """Divide proxy forces by each subject's 333ms flat preferred trial."""
    out = df.copy()
    base = out[out["condition"] == "333ms"].set_index("subject")
    if base.empty:
        raise RuntimeError("No 333ms baseline trials found")
    for site in PROXY_SITES:
        col = f"{site}_force"
        rel = []
        for _, row in out.iterrows():
            b = base.loc[row["subject"], col] if row["subject"] in base.index else np.nan
            rel.append(
                float(row[col] / b) if b and np.isfinite(b) and b != 0 else np.nan
            )
        out[f"{site}_rel"] = rel
    out["cadence_delta_pct"] = out["cadence_delta_spm"] / 170.0
    return out
