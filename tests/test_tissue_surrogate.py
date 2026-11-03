from pathlib import Path

import pytest

from cadence_study.tissue_load import estimate_relative_tissue_load
from cadence_study.tissue_surrogate import TissueSurrogateModel, default_surrogate_path


@pytest.mark.skipif(
    not default_surrogate_path().exists(),
    reason="fitted surrogate JSON not present",
)
def test_fitted_reference_is_one():
    est = estimate_relative_tissue_load(
        speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0, backend="fitted"
    )
    assert est.pfj == pytest.approx(1.0, abs=1e-6)
    assert est.tibia == pytest.approx(1.0, abs=1e-6)
    assert est.achilles == pytest.approx(1.0, abs=1e-6)


@pytest.mark.skipif(
    not default_surrogate_path().exists(),
    reason="fitted surrogate JSON not present",
)
def test_fitted_plus10spm_lowers_pfj():
    # Paper cadence cue is ±10 steps/min ≈ 10/170 in our pct mapping.
    base = estimate_relative_tissue_load(
        speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0, backend="fitted"
    )
    up = estimate_relative_tissue_load(
        speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=10 / 170, backend="fitted"
    )
    assert up.pfj < base.pfj
    assert up.tibia < base.tibia
    assert up.achilles < base.achilles


@pytest.mark.skipif(
    not default_surrogate_path().exists(),
    reason="fitted surrogate JSON not present",
)
def test_fitted_downhill_raises_pfj_lowers_achilles():
    flat = estimate_relative_tissue_load(
        speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0, backend="fitted"
    )
    down = estimate_relative_tissue_load(
        speed_mps=3.33, grade_deg=-6.0, cadence_delta_pct=0.0, backend="fitted"
    )
    assert down.pfj > flat.pfj
    assert down.achilles < flat.achilles


def test_surrogate_roundtrip_json(tmp_path: Path):
    model = TissueSurrogateModel(
        coefs={
            "pfj_rel_cum": [0.0] * 10,
            "tibia_rel_cum": [0.0] * 10,
            "achilles_rel_cum": [0.0] * 10,
        }
    )
    path = tmp_path / "s.json"
    model.save(path)
    loaded = TissueSurrogateModel.load(path)
    pred = loaded.predict_rel(speed_mps=3.33, grade_deg=0.0, cadence_delta_pct=0.0)
    assert pred["pfj_rel_cum"] == pytest.approx(1.0)
