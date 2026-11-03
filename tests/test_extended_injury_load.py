from cadence_study.extended_injury_load import (
    BONE_SITES,
    EXTENDED_SITES,
    estimate_extended_injury_load,
    export_extended_model_json,
)


def test_reference_near_one():
    est = estimate_extended_injury_load(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0)
    for site in EXTENDED_SITES:
        assert est.site(site) == 1.0


def test_downhill_raises_itb_and_plantar():
    flat = estimate_extended_injury_load(speed_mps=3.33, grade_deg=0.0)
    down = estimate_extended_injury_load(speed_mps=3.33, grade_deg=-6.0)
    assert down.itb > flat.itb
    assert down.plantar > flat.plantar


def test_uphill_raises_hamstring_and_patellar_abs():
    flat = estimate_extended_injury_load(speed_mps=3.33, grade_deg=0.0)
    up = estimate_extended_injury_load(speed_mps=3.33, grade_deg=6.0)
    assert up.hamstring > flat.hamstring
    assert up.patellar > flat.patellar


def test_cadence_lowers_sites():
    base = estimate_extended_injury_load(speed_mps=3.33, grade_deg=-4.0, cadence_delta_pct=0.0)
    up = estimate_extended_injury_load(speed_mps=3.33, grade_deg=-4.0, cadence_delta_pct=0.10)
    assert up.itb < base.itb
    assert up.plantar < base.plantar


def test_bsi_sites_respond_to_speed_and_cadence():
    easy = estimate_extended_injury_load(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0)
    hard = estimate_extended_injury_load(speed_mps=4.5, grade_deg=0.0, cadence_delta_pct=-0.05)
    soft = estimate_extended_injury_load(speed_mps=4.5, grade_deg=0.0, cadence_delta_pct=0.10)
    assert hard.metatarsal > easy.metatarsal
    assert soft.metatarsal < hard.metatarsal
    assert hard.femoral_neck > easy.femoral_neck
    assert set(BONE_SITES) == {"metatarsal", "femoral_neck"}


def test_export_json(tmp_path):
    path = export_extended_model_json(tmp_path / "extended_injury_heuristic.json")
    text = path.read_text(encoding="utf-8")
    assert "extended_injury_heuristic_v2" in text
    assert "metatarsal" in text
    assert "femoral_neck" in text
    assert "Kliethermes" in text
