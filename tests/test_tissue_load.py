from cadence_study.tissue_load import (
    compare_scenarios,
    compare_to_baseline,
    estimate_relative_tissue_load,
    grade_pct_to_deg,
    pace_min_per_km_to_mps,
    recommend_unload,
    sweep_cadence,
    sweep_grade,
)


def test_higher_cadence_lowers_all_sites():
    base = estimate_relative_tissue_load(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0)
    up = estimate_relative_tissue_load(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.10)
    assert up.pfj < base.pfj
    assert up.tibia < base.tibia
    assert up.achilles < base.achilles


def test_uphill_shifts_load_from_pfj_to_achilles():
    flat = estimate_relative_tissue_load(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0)
    up = estimate_relative_tissue_load(speed_mps=3.33, grade_deg=6.0, cadence_delta_pct=0.0)
    assert up.pfj < flat.pfj
    assert up.achilles > flat.achilles
    assert up.tibia > flat.tibia


def test_compare_delta_negative_for_plus10():
    out = compare_to_baseline(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.10)
    d = out["delta_pct_vs_baseline_cadence"]
    assert d["pfj"] < 0 and d["tibia"] < 0 and d["achilles"] < 0


def test_pace_conversion_roundtrip():
    mps = pace_min_per_km_to_mps(5.0)
    assert abs(mps - 3.333) < 0.01


def test_grade_pct_negative_downhill():
    assert grade_pct_to_deg(-10.0) < 0


def test_compare_scenarios_downhill_raises_pfj():
    out = compare_scenarios(
        a_speed_mps=3.33,
        a_grade_deg=0.0,
        a_cadence_delta_pct=0.0,
        b_speed_mps=3.33,
        b_grade_deg=-6.0,
        b_cadence_delta_pct=0.0,
        focus="pfj",
    )
    assert out["delta_pct"]["pfj"] > 0
    assert out["focus"] == "pfj"


def test_sweep_cadence_ordered():
    rows = sweep_cadence(speed_mps=3.33, grade_deg=0.0, focus="pfj")
    assert len(rows) >= 3
    preferred = next(r for r in rows if r["cadence_delta_pct"] == 0.0)
    plus10 = next(r for r in rows if abs(r["cadence_delta_pct"] - 0.10) < 1e-9)
    assert plus10["pfj"] < preferred["pfj"]


def test_sweep_grade_uphill_hot_achilles():
    rows = sweep_grade(speed_mps=3.33, cadence_delta_pct=0.0, focus="achilles")
    up = next(r for r in rows if r["grade_deg"] == 6.0)
    flat = next(r for r in rows if r["grade_deg"] == 0.0)
    assert up["achilles"] > flat["achilles"]


def test_recommend_unload_pfj_prefers_cadence_or_flatten():
    out = recommend_unload(
        speed_mps=3.33, grade_deg=-4.0, cadence_delta_pct=0.0, focus="pfj"
    )
    assert out["best"] is not None
    assert out["best"]["focus_delta_pct"] < 0
