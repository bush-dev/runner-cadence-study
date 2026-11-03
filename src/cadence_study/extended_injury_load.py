"""Model B — literature-pattern relative load for extra runner injury sites.

Van Hooren OpenSim (Model A) covers PFJ / tibia / Achilles only. This module
adds educational relative indices for other common running overuse sites
(Lopes ROI list; Willwacher 2022 BRF review; Heiderscheit cadence meta;
Bertelsen load×capacity framing).

Not OpenSim-fitted. Not a clinical predictor. Indices are relative
(1.0 ≈ 3.33 m/s, 0°, preferred cadence).
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

EXTENDED_SITES: tuple[str, ...] = ("patellar", "itb", "plantar", "hamstring")

_DEFAULT_PARAMS: dict[str, dict[str, float]] = {
    # Hills + speed → patellar tendon demand (clinical pattern).
    "patellar": {
        "speed_coef": 0.45,
        "grade_signed_coef": 0.0,
        "grade_abs_coef": 0.20,
        "cadence_coef": 1.15,
        "floor": 0.4,
    },
    # Downhill + long stride often aggravate ITBS.
    "itb": {
        "speed_coef": 0.15,
        "grade_signed_coef": -0.32,
        "grade_abs_coef": 0.0,
        "cadence_coef": 1.35,
        "floor": 0.4,
    },
    # Plantar fascia linked to higher VLR; cadence softens impact (Willwacher).
    "plantar": {
        "speed_coef": 0.35,
        "grade_signed_coef": -0.12,
        "grade_abs_coef": 0.0,
        "cadence_coef": 1.25,
        "floor": 0.4,
    },
    # Faster paces / longer stride → posterior chain demand.
    "hamstring": {
        "speed_coef": 0.55,
        "grade_signed_coef": 0.12,
        "grade_abs_coef": 0.0,
        "cadence_coef": 0.90,
        "floor": 0.4,
        "grade_positive_only": 1.0,
    },
}

_ATTRIBUTION = {
    "kind": "literature_multiplicative_v1",
    "not": "OpenSim / Van Hooren fitted surrogate",
    "sites": list(EXTENDED_SITES),
    "sources": [
        "Lopes et al. — common running injury locations (ROI list)",
        "Willwacher et al. 2022 — biomechanical risk factors by ROI (Sports Med)",
        "Heiderscheit meta — step-rate effects on knee/hip mechanics",
        "Bertelsen et al. — training load × tissue capacity framework",
        "Clinical patterns: ITBS↔downhill; patellar↔hills/speed; PF↔loading rate",
    ],
    "next_upgrade": (
        "Derive muscle/JRA proxies from Van Hooren OSF DO outputs "
        "(quads→patellar, hip abductors/TFL→ITB) when those folders are ingested."
    ),
}


def default_extended_model_path(repo_root: Path | None = None) -> Path:
    root = repo_root or Path(__file__).resolve().parents[2]
    return root / "models" / "extended_injury_heuristic.json"


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


@dataclass(frozen=True)
class ExtendedInjuryEstimate:
    patellar: float
    itb: float
    plantar: float
    hamstring: float
    speed_mps: float
    grade_deg: float
    cadence_delta_pct: float
    note: str = (
        "Literature-pattern relative indices (Model B). "
        "Educational what-if only — not OpenSim-fitted / not diagnosis."
    )

    def to_dict(self) -> dict:
        return asdict(self)

    def site(self, name: str) -> float:
        key = name.lower().strip()
        if key not in EXTENDED_SITES:
            raise KeyError(f"Unknown site {name!r}; expected one of {EXTENDED_SITES}")
        return float(getattr(self, key))


def estimate_extended_injury_load(
    *,
    speed_mps: float = 3.33,
    grade_deg: float = 0.0,
    cadence_delta_pct: float = 0.0,
    params: dict[str, dict[str, float]] | None = None,
) -> ExtendedInjuryEstimate:
    speed = _clamp(float(speed_mps), 2.5, 5.0)
    grade = _clamp(float(grade_deg), -8.0, 8.0)
    d_cad = _clamp(float(cadence_delta_pct), -0.12, 0.15)
    s_factor = speed / 3.33
    g = grade / 6.0
    cfg = params or _DEFAULT_PARAMS

    out: dict[str, float] = {}
    for site in EXTENDED_SITES:
        p = cfg[site]
        g_term = g
        if p.get("grade_positive_only"):
            g_term = max(0.0, g)
        grade_mult = 1.0 + float(p["grade_signed_coef"]) * g_term
        grade_mult *= 1.0 + float(p["grade_abs_coef"]) * abs(g)
        cad = _clamp(1.0 - float(p["cadence_coef"]) * d_cad, 0.72, 1.25)
        val = (1.0 + float(p["speed_coef"]) * (s_factor - 1.0)) * grade_mult * cad
        out[site] = round(max(float(p["floor"]), val), 3)

    return ExtendedInjuryEstimate(
        patellar=out["patellar"],
        itb=out["itb"],
        plantar=out["plantar"],
        hamstring=out["hamstring"],
        speed_mps=round(speed, 3),
        grade_deg=round(grade, 2),
        cadence_delta_pct=round(d_cad, 4),
    )


def export_extended_model_json(path: Path | None = None) -> Path:
    """Write versioned Model B JSON for Python + browser consumers."""
    dest = path or default_extended_model_path()
    dest.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "model_id": "extended_injury_heuristic_v1",
        "kind": "literature_multiplicative",
        "ref_speed_mps": 3.33,
        "ref_grade_deg": 0.0,
        "ref_cadence_delta_pct": 0.0,
        "preferred_spm_for_pct": 170.0,
        "sites": EXTENDED_SITES,
        "params": _DEFAULT_PARAMS,
        "attribution": _ATTRIBUTION,
    }
    dest.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return dest


def smoke_table(
    *,
    speed_mps: float = 3.33,
    grades: Iterable[float] = (-6.0, 0.0, 6.0),
    cadence_deltas: Iterable[float] = (0.0, 0.1),
) -> list[dict]:
    rows: list[dict] = []
    for g in grades:
        for d in cadence_deltas:
            est = estimate_extended_injury_load(
                speed_mps=speed_mps, grade_deg=float(g), cadence_delta_pct=float(d)
            )
            rows.append(est.to_dict())
    return rows
