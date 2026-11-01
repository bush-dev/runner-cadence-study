"""Extract ankle vertical series from a side-view running video (MediaPipe Pose)."""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np

from cadence_study.cadence import CadenceResult, estimate_cadence_from_ankle_series


def _ankle_y_from_landmarks(landmarks, w: int, h: int) -> float | None:
    # MediaPipe Pose: 27=left ankle, 28=right ankle
    try:
        la = landmarks[27]
        ra = landmarks[28]
    except Exception:
        return None
    # Prefer the more visible / lower ankle (stance side often lower in side view)
    candidates = []
    for lm in (la, ra):
        if lm.visibility < 0.5:
            continue
        candidates.append(lm.y * h)
    if not candidates:
        return None
    # Image coords: larger y = lower on screen = closer to ground
    # Convert to "height above bottom" so peaks = swing
    y_img = float(np.mean(candidates))
    return float(h - y_img)


def extract_ankle_series(
    video_path: str | Path,
    *,
    max_frames: int | None = None,
    stride: int = 1,
) -> tuple[np.ndarray, float, dict]:
    """Return (ankle_height_series, fps, meta)."""
    path = Path(video_path)
    if not path.exists():
        raise FileNotFoundError(path)

    import mediapipe as mp

    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {path}")

    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    if fps <= 1e-3:
        fps = 30.0

    # MediaPipe Tasks PoseLandmarker (0.10+)
    from mediapipe.tasks.python import BaseOptions
    from mediapipe.tasks.python.vision import (
        PoseLandmarker,
        PoseLandmarkerOptions,
        RunningMode,
    )

    model_path = _ensure_pose_model()
    options = PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(model_path)),
        running_mode=RunningMode.VIDEO,
        num_poses=1,
        min_pose_detection_confidence=0.5,
        min_pose_presence_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    series: list[float] = []
    missing = 0
    frame_i = 0
    used = 0

    with PoseLandmarker.create_from_options(options) as landmarker:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if frame_i % stride != 0:
                frame_i += 1
                continue
            h, w = frame.shape[:2]
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            ts_ms = int((frame_i / fps) * 1000)
            result = landmarker.detect_for_video(mp_image, ts_ms)
            if not result.pose_landmarks:
                missing += 1
                frame_i += 1
                continue
            y = _ankle_y_from_landmarks(result.pose_landmarks[0], w, h)
            if y is None:
                missing += 1
            else:
                series.append(y)
                used += 1
            frame_i += 1
            if max_frames is not None and used >= max_frames:
                break

    cap.release()
    effective_fps = fps / max(stride, 1)
    meta = {
        "path": str(path),
        "frames_read": frame_i,
        "frames_used": used,
        "frames_missing_pose": missing,
        "fps_file": fps,
        "fps_effective": effective_fps,
        "stride": stride,
    }
    return np.asarray(series, dtype=float), effective_fps, meta


def measure_cadence(video_path: str | Path, **kwargs) -> tuple[CadenceResult, dict]:
    y, fps, meta = extract_ankle_series(video_path, **kwargs)
    result = estimate_cadence_from_ankle_series(y, fps)
    meta["n_samples"] = int(len(y))
    return result, meta


def _ensure_pose_model() -> Path:
    """Download lite pose landmarker once into models/ if missing."""
    root = Path(__file__).resolve().parents[2]
    models = root / "models"
    models.mkdir(exist_ok=True)
    dest = models / "pose_landmarker_lite.task"
    if dest.exists() and dest.stat().st_size > 1000:
        return dest
    url = (
        "https://storage.googleapis.com/mediapipe-models/"
        "pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task"
    )
    import urllib.request

    urllib.request.urlretrieve(url, dest)
    return dest
