# TissueLoad UI

Static browser what-if for PFJ / tibia / Achilles relative load.

## Run

```bash
python scripts/serve_tissue_ui.py
# http://127.0.0.1:8765/
```

## Features

- Backend toggle: fitted OpenSim surrogate vs heuristic
- A/B pace, grade, cadence (±spm)
- Animated relative-load bars
- Focus-site unload tips
- Presets: +10 spm, downhill knee, uphill Achilles

Model JSON is vendored at `web/tissue-load/tissue_surrogate_ridge.json`.
