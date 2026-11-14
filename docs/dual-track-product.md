# Dual-track product

As of 2026-11-01. This repo is **Track B** (load / technique). The survey is Track A, separate.

## Track A — one-shot survey (not here)

- One-time Forms v2 → weekly triage + cohort snapshot  
- **No** onset ML and **no** appending rows onto Lövdal  

## Track B — this repo

| Piece | Status |
|-------|--------|
| TissueLoad what-if | live — OpenSim + DO proxies + lit BSI (`docs/tissue-load-ui.md`) |
| `fuse_risk` heuristic | live CLI (`scripts/fused_risk.py`) **and** in TissueLoad UI (`fused.js`) — bridge of technique×load×symptoms×capacity |
| Lövdal day XGB | **ROC-AUC ≈ 0.724** (matches paper) |
| Day Transformer | ≈ 0.623 — does not beat trees |
| Video / recruitment | out |

```bash
pip install -e ".[dev,ml]"
python scripts/download_lovdal.py
OMP_NUM_THREADS=1 python scripts/train_lovdal_day.py
```

Metrics: `reports/lovdal_day_metrics.json`. Training notes: `docs/lovdal-train.md`.

## Rule

Two tracks, one brand later — **not** one shared training dataset.
