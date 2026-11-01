"""Literature-inspired relative tissue-load what-if (no new subjects).

Anchored qualitatively in Van Hooren et al., Scand J Med Sci Sports
(speed / gradient / cadence → PFJ, tibia, Achilles cumulative damage proxies).

This is an **educational demo**, not a clinical predictor and not a refit of
their OpenSim/ANN pipeline (N=19). Numbers are relative indices (1.0 = baseline
condition), not absolute MPa or % strain.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class TissueLoadEstimate:
    pfj: float
    tibia: float
    achilles: float
    speed_mps: float
    grade_deg: float
    cadence_delta_pct: float
    note: str = (
        "Relative cumulative-damage index vs preferred cadence at given speed/grade. "
        "Demo only (Van Hooren-style patterns)."
    )

    def to_dict(self) -> dict:
        return asdict(self)


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def estimate_relative_tissue_load(
    *,
    speed_mps: float = 3.33,
    grade_deg: float = 0.0,
    cadence_delta_pct: float = 0.0,
) -> TissueLoadEstimate:
    """Estimate relative load indices for PFJ / tibia / Achilles.

    Parameters
    ----------
    speed_mps:
        Running speed (m/s). Typical easy ~2.8–3.3; tempo ~4.0.
    grade_deg:
        Surface gradient in degrees (− downhill, + uphill). Demo range ≈ −6…+6.
    cadence_delta_pct:
        Change vs preferred cadence, e.g. +0.10 = +10% steps/min.
    """
    speed = _clamp(float(speed_mps), 2.5, 5.0)
    grade = _clamp(float(grade_deg), -8.0, 8.0)
    d_cad = _clamp(float(cadence_delta_pct), -0.12, 0.15)

    # Speed: PFJ cumulative damage rises most clearly; tibia/AT milder.
    # Reference speed 3.33 m/s → 1.0
    s_ref = 3.33
    s_factor = speed / s_ref
    pfj_speed = 1.0 + 0.55 * (s_factor - 1.0)
    tib_speed = 1.0 + 0.25 * (s_factor - 1.0)
    ach_speed = 1.0 + 0.20 * (s_factor - 1.0)

    # Grade: uphill ↑ tibia & Achilles, ↓ PFJ; downhill opposite (paper pattern).
    g = grade / 6.0  # normalize to ±1 at ±6°
    pfj_grade = 1.0 - 0.18 * g
    tib_grade = 1.0 + 0.22 * g
    ach_grade = 1.0 + 0.28 * g

    # Cadence: ↑ cadence reduces damage at all three sites (paper).
    # ~10% cadence → order-of-magnitude mid-teens % relief in many reports;
    # use smooth conservative factor.
    cad_factor = 1.0 - 1.2 * d_cad  # +10% → 0.88
    cad_factor = _clamp(cad_factor, 0.75, 1.20)

    pfj = max(0.4, pfj_speed * pfj_grade * cad_factor)
    tibia = max(0.4, tib_speed * tib_grade * cad_factor)
    achilles = max(0.4, ach_speed * ach_grade * cad_factor)

    return TissueLoadEstimate(
        pfj=round(pfj, 3),
        tibia=round(tibia, 3),
        achilles=round(achilles, 3),
        speed_mps=speed,
        grade_deg=grade,
        cadence_delta_pct=d_cad,
    )


def compare_to_baseline(
    *,
    speed_mps: float,
    grade_deg: float,
    cadence_delta_pct: float,
    baseline_cadence_delta_pct: float = 0.0,
) -> dict:
    """Return scenario + % change vs same speed/grade at baseline cadence."""
    base = estimate_relative_tissue_load(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=baseline_cadence_delta_pct,
    )
    scen = estimate_relative_tissue_load(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=cadence_delta_pct,
    )

    def pct(a: float, b: float) -> float:
        return round(100.0 * (a - b) / b, 1) if b else float("nan")

    return {
        "baseline": base.to_dict(),
        "scenario": scen.to_dict(),
        "delta_pct_vs_baseline_cadence": {
            "pfj": pct(scen.pfj, base.pfj),
            "tibia": pct(scen.tibia, base.tibia),
            "achilles": pct(scen.achilles, base.achilles),
        },
        "disclaimer": base.note,
    }
