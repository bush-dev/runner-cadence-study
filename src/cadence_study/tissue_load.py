"""Literature-inspired relative tissue-load what-if (no new subjects).

Anchored qualitatively in Van Hooren et al., Scand J Med Sci Sports
(speed / gradient / cadence → PFJ, tibia, Achilles cumulative damage proxies).

Educational demo — not a clinical predictor and not a refit of their
OpenSim/ANN pipeline (N=19). Indices are relative (1.0 = preferred cadence
at the given speed/grade reference), not absolute MPa or % strain.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Iterable, Literal

Site = Literal["pfj", "tibia", "achilles", "any"]

SITES: tuple[str, ...] = ("pfj", "tibia", "achilles")

_DISCLAIMER_HEURISTIC = (
    "Relative cumulative-damage index (hand-tuned Van Hooren-style patterns). "
    "Educational what-if only — not diagnosis / not CE-marked."
)
_DISCLAIMER_FITTED = (
    "Relative cumulative weighted-impulse index from a ridge surrogate fit to "
    "Van Hooren OSF OpenSim tissue-loading trials (N≈19). "
    "Educational what-if only — not diagnosis / not CE-marked / not subject-specific OpenSim."
)
_DISCLAIMER = _DISCLAIMER_HEURISTIC


@dataclass(frozen=True)
class TissueLoadEstimate:
    pfj: float
    tibia: float
    achilles: float
    speed_mps: float
    grade_deg: float
    cadence_delta_pct: float
    note: str = _DISCLAIMER

    def to_dict(self) -> dict:
        return asdict(self)

    def site(self, name: str) -> float:
        key = name.lower().strip()
        if key not in SITES:
            raise KeyError(f"Unknown site {name!r}; expected one of {SITES}")
        return float(getattr(self, key))

    def hottest(self) -> str:
        return max(SITES, key=lambda s: self.site(s))


def _clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def pace_min_per_km_to_mps(pace_min_per_km: float) -> float:
    """Convert min/km pace to m/s (e.g. 5.0 → 3.333)."""
    if pace_min_per_km <= 0:
        raise ValueError("pace_min_per_km must be > 0")
    return 1000.0 / (pace_min_per_km * 60.0)


def mps_to_pace_min_per_km(speed_mps: float) -> float:
    if speed_mps <= 0:
        raise ValueError("speed_mps must be > 0")
    return (1000.0 / speed_mps) / 60.0


def grade_pct_to_deg(grade_pct: float) -> float:
    """Percent grade → degrees (atan). 10% ≈ 5.71°."""
    import math

    return math.degrees(math.atan(grade_pct / 100.0))


def grade_deg_to_pct(grade_deg: float) -> float:
    import math

    return 100.0 * math.tan(math.radians(grade_deg))


def estimate_relative_tissue_load(
    *,
    speed_mps: float = 3.33,
    grade_deg: float = 0.0,
    cadence_delta_pct: float = 0.0,
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> TissueLoadEstimate:
    """Estimate relative load indices for PFJ / tibia / Achilles.

    Parameters
    ----------
    speed_mps:
        Running speed (m/s). Typical easy ~2.8–3.3; tempo ~4.0.
    grade_deg:
        Surface gradient in degrees (− downhill, + uphill). Demo range ≈ −8…+8.
    cadence_delta_pct:
        Change vs preferred cadence, e.g. +0.10 = +10% steps/min.
    backend:
        ``heuristic`` — hand-tuned pattern demo.
        ``fitted`` — ridge surrogate on Van Hooren OpenSim tissue trials.
    """
    if backend == "fitted":
        return _estimate_fitted(
            speed_mps=speed_mps,
            grade_deg=grade_deg,
            cadence_delta_pct=cadence_delta_pct,
        )
    return _estimate_heuristic(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=cadence_delta_pct,
    )


def _estimate_fitted(
    *,
    speed_mps: float,
    grade_deg: float,
    cadence_delta_pct: float,
) -> TissueLoadEstimate:
    from cadence_study.tissue_surrogate import TissueSurrogateModel

    speed = _clamp(float(speed_mps), 2.5, 5.0)
    grade = _clamp(float(grade_deg), -8.0, 8.0)
    d_cad = _clamp(float(cadence_delta_pct), -0.12, 0.15)
    model = TissueSurrogateModel.load()
    pred = model.predict_rel(
        speed_mps=speed, grade_deg=grade, cadence_delta_pct=d_cad
    )
    return TissueLoadEstimate(
        pfj=round(max(0.2, pred["pfj_rel_cum"]), 3),
        tibia=round(max(0.2, pred["tibia_rel_cum"]), 3),
        achilles=round(max(0.2, pred["achilles_rel_cum"]), 3),
        speed_mps=round(speed, 3),
        grade_deg=round(grade, 2),
        cadence_delta_pct=round(d_cad, 4),
        note=_DISCLAIMER_FITTED,
    )


def _estimate_heuristic(
    *,
    speed_mps: float,
    grade_deg: float,
    cadence_delta_pct: float,
) -> TissueLoadEstimate:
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
    cad_factor = 1.0 - 1.2 * d_cad  # +10% → 0.88
    cad_factor = _clamp(cad_factor, 0.75, 1.20)

    pfj = max(0.4, pfj_speed * pfj_grade * cad_factor)
    tibia = max(0.4, tib_speed * tib_grade * cad_factor)
    achilles = max(0.4, ach_speed * ach_grade * cad_factor)

    return TissueLoadEstimate(
        pfj=round(pfj, 3),
        tibia=round(tibia, 3),
        achilles=round(achilles, 3),
        speed_mps=round(speed, 3),
        grade_deg=round(grade, 2),
        cadence_delta_pct=round(d_cad, 4),
        note=_DISCLAIMER_HEURISTIC,
    )


def _pct_change(new: float, old: float) -> float:
    return round(100.0 * (new - old) / old, 1) if old else float("nan")


def compare_scenarios(
    *,
    a_speed_mps: float,
    a_grade_deg: float,
    a_cadence_delta_pct: float,
    b_speed_mps: float,
    b_grade_deg: float,
    b_cadence_delta_pct: float,
    focus: Site = "any",
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> dict:
    """Full A→B what-if (any combination of speed / grade / cadence)."""
    a = estimate_relative_tissue_load(
        speed_mps=a_speed_mps,
        grade_deg=a_grade_deg,
        cadence_delta_pct=a_cadence_delta_pct,
        backend=backend,
    )
    b = estimate_relative_tissue_load(
        speed_mps=b_speed_mps,
        grade_deg=b_grade_deg,
        cadence_delta_pct=b_cadence_delta_pct,
        backend=backend,
    )
    delta = {
        site: _pct_change(b.site(site), a.site(site)) for site in SITES
    }
    focus_key = focus if focus in SITES else b.hottest()
    return {
        "baseline": a.to_dict(),
        "scenario": b.to_dict(),
        "delta_pct": delta,
        "focus": focus_key,
        "focus_delta_pct": delta[focus_key],
        "hottest_baseline": a.hottest(),
        "hottest_scenario": b.hottest(),
        "pace_min_per_km": {
            "baseline": round(mps_to_pace_min_per_km(a.speed_mps), 2),
            "scenario": round(mps_to_pace_min_per_km(b.speed_mps), 2),
        },
        "grade_pct": {
            "baseline": round(grade_deg_to_pct(a.grade_deg), 1),
            "scenario": round(grade_deg_to_pct(b.grade_deg), 1),
        },
        "backend": backend,
        "disclaimer": a.note,
    }


def compare_to_baseline(
    *,
    speed_mps: float,
    grade_deg: float,
    cadence_delta_pct: float,
    baseline_cadence_delta_pct: float = 0.0,
    focus: Site = "any",
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> dict:
    """Same speed/grade; vary cadence vs preferred (legacy helper)."""
    out = compare_scenarios(
        a_speed_mps=speed_mps,
        a_grade_deg=grade_deg,
        a_cadence_delta_pct=baseline_cadence_delta_pct,
        b_speed_mps=speed_mps,
        b_grade_deg=grade_deg,
        b_cadence_delta_pct=cadence_delta_pct,
        focus=focus,
        backend=backend,
    )
    # Keep prior key for fused_risk / older callers
    out["delta_pct_vs_baseline_cadence"] = out["delta_pct"]
    return out


def sweep_cadence(
    *,
    speed_mps: float = 3.33,
    grade_deg: float = 0.0,
    deltas: Iterable[float] | None = None,
    focus: Site = "any",
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> list[dict]:
    """Table of relative loads across cadence deltas."""
    if deltas is None:
        deltas = (-0.05, 0.0, 0.05, 0.075, 0.10)
    rows: list[dict] = []
    base = estimate_relative_tissue_load(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=0.0,
        backend=backend,
    )
    focus_key = focus if focus in SITES else "pfj"
    for d in deltas:
        est = estimate_relative_tissue_load(
            speed_mps=speed_mps,
            grade_deg=grade_deg,
            cadence_delta_pct=float(d),
            backend=backend,
        )
        rows.append(
            {
                "cadence_delta_pct": est.cadence_delta_pct,
                "pfj": est.pfj,
                "tibia": est.tibia,
                "achilles": est.achilles,
                "focus": focus_key,
                "focus_index": est.site(focus_key),
                "focus_delta_pct_vs_preferred": _pct_change(
                    est.site(focus_key), base.site(focus_key)
                ),
                "hottest": est.hottest(),
            }
        )
    return rows


def sweep_grade(
    *,
    speed_mps: float = 3.33,
    cadence_delta_pct: float = 0.0,
    grades_deg: Iterable[float] | None = None,
    focus: Site = "any",
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> list[dict]:
    """Table of relative loads across grades."""
    if grades_deg is None:
        grades_deg = (-6.0, -3.0, 0.0, 3.0, 6.0)
    rows: list[dict] = []
    flat = estimate_relative_tissue_load(
        speed_mps=speed_mps,
        grade_deg=0.0,
        cadence_delta_pct=cadence_delta_pct,
        backend=backend,
    )
    focus_key = focus if focus in SITES else "pfj"
    for g in grades_deg:
        est = estimate_relative_tissue_load(
            speed_mps=speed_mps,
            grade_deg=float(g),
            cadence_delta_pct=cadence_delta_pct,
            backend=backend,
        )
        rows.append(
            {
                "grade_deg": est.grade_deg,
                "grade_pct": round(grade_deg_to_pct(est.grade_deg), 1),
                "pfj": est.pfj,
                "tibia": est.tibia,
                "achilles": est.achilles,
                "focus": focus_key,
                "focus_index": est.site(focus_key),
                "focus_delta_pct_vs_flat": _pct_change(
                    est.site(focus_key), flat.site(focus_key)
                ),
                "hottest": est.hottest(),
            }
        )
    return rows


def recommend_unload(
    *,
    speed_mps: float = 3.33,
    grade_deg: float = 0.0,
    cadence_delta_pct: float = 0.0,
    focus: Site = "pfj",
    backend: Literal["heuristic", "fitted"] = "heuristic",
) -> dict:
    """Suggest simple levers to unload a focus tissue (demo heuristics)."""
    site = focus if focus in SITES else "pfj"
    current = estimate_relative_tissue_load(
        speed_mps=speed_mps,
        grade_deg=grade_deg,
        cadence_delta_pct=cadence_delta_pct,
        backend=backend,
    )
    candidates: list[dict] = []

    # +7.5% / +10% cadence
    for d in (0.075, 0.10):
        if d <= cadence_delta_pct + 1e-9:
            continue
        scen = estimate_relative_tissue_load(
            speed_mps=speed_mps,
            grade_deg=grade_deg,
            cadence_delta_pct=d,
            backend=backend,
        )
        candidates.append(
            {
                "action": f"Raise cadence by {d:.0%} vs preferred",
                "lever": "cadence",
                "params": {"cadence_delta_pct": d},
                "focus_index": scen.site(site),
                "focus_delta_pct": _pct_change(scen.site(site), current.site(site)),
                "loads": scen.to_dict(),
            }
        )

    # Soften grade toward flat if uphill stresses Achilles/tibia or downhill PFJ
    if site == "pfj" and grade_deg < -1.0:
        flat = estimate_relative_tissue_load(
            speed_mps=speed_mps,
            grade_deg=0.0,
            cadence_delta_pct=cadence_delta_pct,
            backend=backend,
        )
        candidates.append(
            {
                "action": "Avoid / flatten downhill segments (grade → 0°)",
                "lever": "grade",
                "params": {"grade_deg": 0.0},
                "focus_index": flat.site(site),
                "focus_delta_pct": _pct_change(flat.site(site), current.site(site)),
                "loads": flat.to_dict(),
            }
        )
    if site in {"achilles", "tibia"} and grade_deg > 1.0:
        flat = estimate_relative_tissue_load(
            speed_mps=speed_mps,
            grade_deg=0.0,
            cadence_delta_pct=cadence_delta_pct,
            backend=backend,
        )
        candidates.append(
            {
                "action": "Reduce uphill / steep segments (grade → 0°)",
                "lever": "grade",
                "params": {"grade_deg": 0.0},
                "focus_index": flat.site(site),
                "focus_delta_pct": _pct_change(flat.site(site), current.site(site)),
                "loads": flat.to_dict(),
            }
        )

    # Slightly slower pace (−0.25 m/s) if still in range
    slower_speed = max(2.5, speed_mps - 0.25)
    if slower_speed < speed_mps - 1e-9:
        slower = estimate_relative_tissue_load(
            speed_mps=slower_speed,
            grade_deg=grade_deg,
            cadence_delta_pct=cadence_delta_pct,
            backend=backend,
        )
        candidates.append(
            {
                "action": (
                    f"Ease pace to ~{mps_to_pace_min_per_km(slower_speed):.2f} min/km "
                    f"({slower_speed:.2f} m/s)"
                ),
                "lever": "speed",
                "params": {"speed_mps": round(slower_speed, 3)},
                "focus_index": slower.site(site),
                "focus_delta_pct": _pct_change(slower.site(site), current.site(site)),
                "loads": slower.to_dict(),
            }
        )

    # Best = most negative focus_delta_pct
    ranked = sorted(candidates, key=lambda c: c["focus_delta_pct"])
    return {
        "focus": site,
        "current": current.to_dict(),
        "current_focus_index": current.site(site),
        "recommendations": ranked,
        "best": ranked[0] if ranked else None,
        "disclaimer": _DISCLAIMER,
    }
