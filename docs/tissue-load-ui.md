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

## Features

- Pain / injury picker + 8-card atlas (OpenSim vs literature badges)
- A/B pace, grade, cadence; dual bar groups; plain-language verdict + tips
- Presets: cadence, downhill knee, uphill Achilles, ITB downhill, plantar speed

Vendored JSON: `tissue_surrogate_ridge.json`, `extended_injury_heuristic.json`.
