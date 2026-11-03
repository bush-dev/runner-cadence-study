# TissueLoad what-if

Educational relative-load calculator for **PFJ / tibia / Achilles** under changes of
speed, gradient, and cadence (Van Hooren-style qualitative patterns).

Not a clinical predictor. Indices are relative (≈1.0 at preferred cadence for the
given speed/grade), not absolute tissue stress.

## CLI

```bash
python scripts/tissue_whatif.py --help
```

| Mode | Purpose |
|------|---------|
| `compare` (default) | Scenario A→B; cadence-only if no `--compare-*` |
| `sweep-cadence` | Table across cadence deltas |
| `sweep-grade` | Table across grades |
| `recommend` | Ranked unload levers for a focus site |

Useful flags: `--pace` (min/km), `--grade-pct`, `--focus`, `--json`.

## Library

```python
from cadence_study.tissue_load import (
    estimate_relative_tissue_load,
    compare_scenarios,
    sweep_cadence,
    recommend_unload,
)
```

## Pattern checks (unit-tested)

- Higher cadence → lower load at all three sites  
- Uphill → load shifts toward Achilles/tibia, off PFJ  
- Downhill → PFJ up  
