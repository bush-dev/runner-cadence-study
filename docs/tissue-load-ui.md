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

0. **Your context** — easy pace, preferred cadence, mass, surface, session duration, weekly km vs typical, recent pain (saved in `localStorage`).
1. **Atlas as filter** — pain chips pick the injury *and* the load site to read.
2. **A/B controls** — pace / grade / cadence (absolute spm shown from your preferred).
3. **Focused bar** — loads renormalized so **your easy flat = 1.0**; session dose = load × time × mass × surface.
4. Tips + FAQ (Bertelsen load×capacity framing; honest limits).

Vendored JSON: `tissue_surrogate_ridge.json`, `extended_injury_heuristic.json`.
