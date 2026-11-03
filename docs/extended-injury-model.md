# Model B — extended injury sites

## Why a second model?

**Model A** (Van Hooren OpenSim surrogate) only estimates relative cumulative
load at three locations: PFJ, tibia, Achilles
([Scand J Med Sci Sports 2024](https://onlinelibrary.wiley.com/doi/10.1111/sms.14570), OSF `7qbxc`).

Amateur runners also ask about IT band, plantar fascia, patellar tendon, and
hamstring pain. Those tissues are **not** in the published Van Hooren tissue
xlsx targets (columns are PFJ / tibia / Achilles + gastroc/soleus only).

## What Model B is

`models/extended_injury_heuristic.json` — versioned **literature-multiplicative**
relative indices for:

| Site | Typical pain | Directional cues baked in |
|------|--------------|---------------------------|
| `patellar` | ścięgno rzepki | speed ↑, |grade| ↑, cadence ↑ softens |
| `itb` | bok kolana | downhill ↑, cadence ↑ softens |
| `plantar` | pięta / łuk | speed ↑, downhill mild ↑, cadence ↑ softens |
| `hamstring` | tył uda | speed ↑, uphill mild ↑ |

Sources (orientation, not a meta-analytic fit): Lopes ROI list; Willwacher 2022;
Heiderscheit step-rate meta; Bertelsen load×capacity; clinical hill/speed patterns.

**Honest label in UI:** `literatura · edukacyjnie` — not OpenSim-fitted.

## Run / export

```bash
python scripts/export_extended_injury_model.py
# → models/extended_injury_heuristic.json
# → web/tissue-load/extended_injury_heuristic.json
```

```python
from cadence_study.extended_injury_load import estimate_extended_injury_load
estimate_extended_injury_load(speed_mps=3.33, grade_deg=-6, cadence_delta_pct=0.1)
```

## What we will *not* pretend

- Van Hooren’s insole ANN paper still predicts **the same three** tissues.
- SimTK IT-band models exist, but are not a drop-in speed/grade/cadence table
  aligned with Model A’s condition grid.

## Next upgrade (Model B2 / C)

Ingest Van Hooren OSF **dynamic optimization / JRA** muscle outputs and derive
proxies (e.g. quads → patellar demand; hip abductors/TFL → ITB-related demand),
then fit a ridge surrogate like Model A. Until then, keep Model B clearly
labeled as literature patterns.
