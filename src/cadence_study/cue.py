"""Metronome / target step-rate helpers."""

from __future__ import annotations


def cue_target_spm(baseline_spm: float, pct: float = 0.10) -> dict[str, float]:
    """Return target steps/min and bpm for a metronome app.

    Literature often uses +7.5–10% cadence for PFPS / load redistribution.
    """
    if baseline_spm <= 0:
        raise ValueError("baseline_spm must be positive")
    if not 0 < pct <= 0.20:
        raise ValueError("pct should be in (0, 0.20], typical 0.075–0.10")
    target = baseline_spm * (1.0 + pct)
    # One beep per footstrike ≈ SPM; many apps want BPM = SPM.
    return {
        "baseline_spm": round(baseline_spm, 1),
        "pct": pct,
        "target_spm": round(target, 1),
        "metronome_bpm": round(target, 0),
        "delta_spm": round(target - baseline_spm, 1),
    }
