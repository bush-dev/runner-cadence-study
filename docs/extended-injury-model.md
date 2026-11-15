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
relative indices (`extended_injury_heuristic_v2`) for:

| Site | Typical pain | Directional cues baked in |
|------|--------------|---------------------------|
| `patellar` | ścięgno rzepki | speed ↑, \|grade\| ↑, cadence ↑ softens |
| `itb` | bok kolana | downhill ↑, cadence ↑ softens |
| `plantar` | pięta / łuk | speed ↑, downhill mild ↑, cadence ↑ softens |
| `hamstring` | tył uda | speed ↑, uphill mild ↑ |
| `metatarsal` | BSI śródstopia (low-risk) | speed ↑, low cadence ↑, hills/impact cues |
| `femoral_neck` | BSI szyjki kości udowej (high-risk) | mild speed/hill only — UI stresses bone health |

**Tibial BSI** uses Model A `tibia` (OpenSim), not a duplicate Model B bar.

Sources: Lopes; Willwacher 2022; Heiderscheit; Bertelsen; Kliethermes 2021 (step rate↔BSI);
Tenforde 2024 (high/low-risk); Warden/Davis JOSPT; metatarsal SF review 2024.
Details: [`docs/bone-stress-injuries.md`](bone-stress-injuries.md).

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

## Next upgrade — shipped as Model B2

Soft sites now have an optional **DO muscle-force ridge** (`muscle_proxy_surrogate_ridge.json`)
fit on Van Hooren TimeNorm `DOforMean`. See [`docs/muscle-proxy-model.md`](muscle-proxy-model.md).
Model B literature remains the fallback and the only source for bone sites.
