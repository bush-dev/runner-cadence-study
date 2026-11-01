# Produkt dwutorowy

Stan: 2026-11-01. Ten repo = **Tor B** (load / technika). Ankieta = Tor A, osobno.

## Tor A — Ankieta one-shot (nie tu)

- Forms v2 jednorazowa → triage „co robić w tygodniu” + opis kohorty  
- **Bez** onset ML i **bez** doklejania do Lövdal  

## Tor B — to repo

| Element | Status |
|---------|--------|
| TissueLoad what-if | działa (`scripts/tissue_whatif.py`) |
| `fuse_risk` heurystyka | działa (`scripts/fused_risk.py`) |
| Lövdal day XGB | **ROC-AUC ≈ 0.724** (jak paper) |
| Day Transformer | ≈ 0.623 — nie bije drzew |
| Video / rekrutacja | out |

```bash
pip install -e ".[dev,ml]"
python scripts/download_lovdal.py
OMP_NUM_THREADS=1 python scripts/train_lovdal_day.py
```

Metryki: `reports/lovdal_day_metrics.json`. Szerszy opis treningu: `docs/lovdal-train.md`.

## Zasada

Dwa tory, jeden brand później — **nie jeden dataset**.
