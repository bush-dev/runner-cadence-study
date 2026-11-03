# TissueLoad UI

Static browser what-if for relative load on knee (PFJ), shin (tibia), and Achilles.
Polish UI copy is aimed at amateur runners (legend, scale, FAQ, plain-language verdict).

## Run

```bash
python scripts/serve_tissue_ui.py
# http://127.0.0.1:8765/
```

## Features

- 30-second howto + tissue color legend + 0.8 / 1.0 / 1.2 scale
- Backend toggle: fitted OpenSim surrogate vs heuristic
- A/B pace, grade, cadence (± steps/min)
- Animated relative-load bars with A→B % and plain verdict
- Focus-site unload tips in everyday Polish
- Presets: more steps, downhill vs knee, uphill vs Achilles
- FAQ: injury myth, what 1.0 means, cadence, downhill knee start

Model JSON is vendored at `web/tissue-load/tissue_surrogate_ridge.json`.
