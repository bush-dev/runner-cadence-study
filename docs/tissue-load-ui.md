# TissueLoad UI

Static browser what-if for relative tissue load + amateur-friendly injury atlas (PL).

## Two models

| Layer | Sites | Source |
|-------|-------|--------|
| **Model A** | PFJ, tibia, Achilles | Fitted Van Hooren OpenSim surrogate |
| **Model B** | patellar, ITB, plantar, hamstring | Literature-pattern JSON (`docs/extended-injury-model.md`) |

## Run

```bash
python scripts/export_extended_injury_model.py  # if Model B JSON missing
python scripts/serve_tissue_ui.py
# http://127.0.0.1:8765/
```

## UX flow

1. **Atlas as filter** — pain chips pick the injury *and* the load site to read.
2. **A/B controls** — pace / grade / cadence.
3. **Focused bar** — only the linked site by default; “Pokaż inne okolice” expands the rest.
4. Tips + FAQ for deeper BSI / OpenSim vs literature context.

Vendored JSON: `tissue_surrogate_ridge.json`, `extended_injury_heuristic.json`.
