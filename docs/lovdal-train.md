# Lövdal day-approach: XGB vs Transformer

Dataset: DOI `10.34894/UWU9PV` (CC0). Split: last 10 sorted Athlete IDs = test.

## Reproduce

```bash
pip install -e ".[dev,ml]"
python scripts/download_lovdal.py
OMP_NUM_THREADS=1 python scripts/train_lovdal_day.py
```

Metrics land in `reports/lovdal_day_metrics.json`.

## Headline (seed 42, 3×5 XGB bags / 3 TF runs)

- Bagged XGBoost mean ROC-AUC **0.724** (paper day 0.724)
- Day TransformerEncoder mean ROC-AUC **0.623**

Transformer does not beat trees on these short 7×10 windows.
