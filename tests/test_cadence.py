import numpy as np

from cadence_study.cadence import estimate_cadence_from_ankle_series
from cadence_study.cue import cue_target_spm


def _synthetic_ankle(spm: float, fps: float = 60.0, seconds: float = 8.0) -> np.ndarray:
    n = int(fps * seconds)
    t = np.arange(n) / fps
    # Two feet ≈ spm contacts/min → contact freq = spm/60
    f = spm / 60.0
    # Height: higher in swing; use cosine so minima ≈ contacts
    y = 0.2 * np.cos(2 * np.pi * f * t) + 0.01 * np.random.default_rng(0).normal(size=n)
    return y


def test_estimates_known_cadence():
    spm_true = 170.0
    y = _synthetic_ankle(spm_true)
    res = estimate_cadence_from_ankle_series(y, fps=60.0)
    assert res.quality in {"ok", "marginal_intervals"}
    assert abs(res.steps_per_min - spm_true) < 8.0


def test_cue_target():
    out = cue_target_spm(160.0, pct=0.10)
    assert out["target_spm"] == 176.0
    assert out["metronome_bpm"] == 176.0
