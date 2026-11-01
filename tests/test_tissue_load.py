from cadence_study.tissue_load import compare_to_baseline, estimate_relative_tissue_load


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
