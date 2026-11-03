# Fitted OpenSim tissue surrogate

Ridge poly-2 surrogate of **Van Hooren OSF** OpenSim tissue-loading trials
(folder `08. Tissue loading`, DOI `10.17605/OSF.IO/7QBXC`).

## What it predicts

Within-subject **relative cumulative weighted impulse** for PFJ / tibia / Achilles
vs each athlete’s `3.33 m/s` flat preferred-cadence trial (`333ms`).

Predictions are fit in log-space and calibrated so the reference condition is **1.0**.

## Reproduce

```bash
pip install -e ".[dev,ml]"
# openpyxl required for Excel parse
pip install openpyxl

python scripts/download_vanhooren_tissue.py --workers 2
python scripts/build_vanhooren_table.py
python scripts/train_tissue_surrogate.py
```

Artifacts:
- `models/tissue_surrogate_ridge.json` (committed)
- `reports/tissue_surrogate_metrics.json`
- `data/processed/vanhooren/tissue_trial_summary.csv` (local / gitignored)

## Use

```bash
# Paper-like +10 steps/min cue ≈ 10/170
python scripts/tissue_whatif.py --backend fitted --pace 5.0 --cadence-pct 0.0588 --focus pfj

python scripts/tissue_whatif.py --backend fitted --pace 5.0 --grade 6 --focus achilles
```

```python
from cadence_study.tissue_load import estimate_relative_tissue_load
estimate_relative_tissue_load(speed_mps=3.33, grade_deg=-6, backend="fitted")
```

## Notes

- This is **not** running OpenSim live; it approximates published OpenSim-derived loads.
- Cadence in the source data is **±10 steps/min**, not ±10%.
- Extreme uphill Achilles relatives are large in the raw OpenSim impulse (power-law damage) — expected.
- OSF node license: **No License** — research/demo; verify before commercial use.
- LOSO R² (approx): PFJ ~0.73, tibia ~0.35, Achilles ~0.66.
