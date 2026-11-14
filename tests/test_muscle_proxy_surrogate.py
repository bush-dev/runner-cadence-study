from pathlib import Path

import pytest

from cadence_study.muscle_proxy_surrogate import (
    default_muscle_proxy_path,
    load_muscle_proxy,
    predict_proxy_sites,
)
from cadence_study.tissue_surrogate import TissueSurrogateModel


@pytest.mark.skipif(
    not default_muscle_proxy_path().exists(),
    reason="muscle-proxy surrogate JSON not present",
)
def test_proxy_reference_is_one():
    model = load_muscle_proxy()
    pred = predict_proxy_sites(
        model, speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0
    )
    for site, val in pred.items():
        assert val == pytest.approx(1.0, abs=1e-6), site


@pytest.mark.skipif(
    not default_muscle_proxy_path().exists(),
    reason="muscle-proxy surrogate JSON not present",
)
def test_proxy_plus10spm_lowers_patellar():
    model = load_muscle_proxy()
    base = predict_proxy_sites(
        model, speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0
    )
    up = predict_proxy_sites(
        model, speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=10 / 170
    )
    assert up["patellar"] < base["patellar"]


@pytest.mark.skipif(
    not default_muscle_proxy_path().exists(),
    reason="muscle-proxy surrogate JSON not present",
)
def test_proxy_includes_rectus_iliopsoas_glute():
    model = load_muscle_proxy()
    pred = predict_proxy_sites(
        model, speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0
    )
    for site in ("rectus", "iliopsoas", "glute_med"):
        assert site in pred
        assert pred[site] == pytest.approx(1.0, abs=1e-6)


def test_proxy_roundtrip_json(tmp_path: Path):
    model = TissueSurrogateModel(
        coefs={
            "patellar_rel": [0.0] * 10,
            "rectus_rel": [0.0] * 10,
            "iliopsoas_rel": [0.0] * 10,
            "glute_med_rel": [0.0] * 10,
            "itb_rel": [0.0] * 10,
            "hamstring_rel": [0.0] * 10,
            "plantar_rel": [0.0] * 10,
        },
        target_names=(
            "patellar_rel",
            "rectus_rel",
            "iliopsoas_rel",
            "glute_med_rel",
            "itb_rel",
            "hamstring_rel",
            "plantar_rel",
        ),
    )
    path = tmp_path / "m.json"
    model.save(path)
    loaded = TissueSurrogateModel.load(path)
    pred = predict_proxy_sites(
        loaded, speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0
    )
    assert pred["patellar"] == pytest.approx(1.0)
