"""Estimate running cadence from a 1-D ankle vertical series."""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np


@dataclass(frozen=True)
class CadenceResult:
    steps_per_min: float
    n_steps: int
    duration_s: float
    fps: float
    method: str
    quality: str
    notes: str = ""

    def to_dict(self) -> dict:
        return asdict(self)


def _find_peaks(y: np.ndarray, *, min_distance: int, prominence: float) -> np.ndarray:
    """Minimal peak finder (local maxima) without scipy dependency."""
    if len(y) < 3:
        return np.array([], dtype=int)
    peaks: list[int] = []
    last = -min_distance
    for i in range(1, len(y) - 1):
        if y[i] >= y[i - 1] and y[i] > y[i + 1]:
            left = max(0, i - min_distance)
            right = min(len(y), i + min_distance + 1)
            local_min = float(np.min(y[left:right]))
            if y[i] - local_min >= prominence and i - last >= min_distance:
                peaks.append(i)
                last = i
    return np.asarray(peaks, dtype=int)


def estimate_cadence_from_ankle_series(
    y: np.ndarray,
    fps: float,
    *,
    min_spm: float = 140.0,
    max_spm: float = 220.0,
) -> CadenceResult:
    """Estimate steps/min from normalized ankle vertical trajectory.

    Expects higher values = foot higher (image y often inverted upstream).
    Contacts ≈ local minima of height → we peak-detect the inverted series.
    """
    y = np.asarray(y, dtype=float)
    if fps <= 0:
        raise ValueError("fps must be positive")
    if len(y) < int(fps):
        return CadenceResult(
            steps_per_min=float("nan"),
            n_steps=0,
            duration_s=len(y) / fps if fps else 0.0,
            fps=fps,
            method="ankle_minima",
            quality="insufficient_frames",
            notes="Need ≥1 s of tracked frames",
        )

    # Detrend gently
    t = np.arange(len(y))
    coef = np.polyfit(t, y, 1)
    yd = y - np.polyval(coef, t)
    # Contacts = minima of height → maxima of -height
    signal = -yd
    # Min distance between steps (~max cadence 220 spm → 60/220 s)
    min_dist = max(1, int(fps * 60.0 / max_spm))
    prom = float(np.std(signal) * 0.35) if np.std(signal) > 1e-6 else 0.01
    peaks = _find_peaks(signal, min_distance=min_dist, prominence=prom)

    duration_s = (len(y) - 1) / fps
    if len(peaks) < 4 or duration_s < 2.0:
        return CadenceResult(
            steps_per_min=float("nan"),
            n_steps=int(len(peaks)),
            duration_s=duration_s,
            fps=fps,
            method="ankle_minima",
            quality="low_steps",
            notes="Need ≥4 detected steps and ≥2 s",
        )

    # Prefer interval-based cadence (robust to edge truncation)
    intervals = np.diff(peaks) / fps
    # Drop absurd intervals
    lo, hi = 60.0 / max_spm, 60.0 / min_spm
    ok = intervals[(intervals >= lo) & (intervals <= hi)]
    if len(ok) < 3:
        spm = (len(peaks) - 1) * 60.0 / ((peaks[-1] - peaks[0]) / fps)
        quality = "marginal_intervals"
    else:
        spm = 60.0 / float(np.median(ok))
        quality = "ok"

    if not (min_spm <= spm <= max_spm):
        quality = "out_of_range"

    return CadenceResult(
        steps_per_min=round(float(spm), 1),
        n_steps=int(len(peaks)),
        duration_s=round(duration_s, 2),
        fps=fps,
        method="ankle_minima",
        quality=quality,
        notes=f"peaks={len(peaks)}, median_interval_n={len(ok) if len(peaks) else 0}",
    )
