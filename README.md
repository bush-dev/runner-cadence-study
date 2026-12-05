# runner-cadence-study

**Track B** of a dual-track product: running technique / training-load tools — **no video recruitment**, and **not** mixed with the one-shot survey (Track A).

Canonical scope: [`docs/dual-track-product.md`](docs/dual-track-product.md).

**Academic / specialist pack:** [`METHODS.md`](METHODS.md) (EN) · [`METHODS.pl.md`](METHODS.pl.md) (PL) · [`SYNC.md`](SYNC.md) · [`THIRD_PARTY.md`](THIRD_PARTY.md) · [`CITATION.cff`](CITATION.cff).

## Active (no participants required)

### 1) Fused risk (primary) — technique × load × symptoms × capacity

Explainable 0–100 score + level + reasons + actions.  
Combines TissueLoad (cadence / pace / grade) with load-style signals (km spike, hard sessions, pain, strength, sleep).

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"

# calm profile
python scripts/fused_risk.py --cadence-pct 0.10 --km7 similar --hard14 1 --pain-days 0

# red profile
python scripts/fused_risk.py --focus pfj --grade -4 --cadence-pct -0.05 \
  --km7 up_40 --hard14 4 --long14 up_40 --event km_spike --event first_quality \
  --pain-days 8 --prior-injury --impact missed_2 --strength14 0 --sleep lt6 --rest-days 0
```

**Honest framing:** heuristic triage / decision aid — **not** a validated injury-onset predictor (no recreational longitudinal labels → no product AUC claim).

### 2) TissueLoad what-if (technique only)

Relative PFJ / tibia / Achilles load when you change pace, grade, or cadence.
Supports pace in min/km, grade in %, cadence/grade sweeps, and unload suggestions.

```bash
# +10% cadence at easy pace
python scripts/tissue_whatif.py --pace 5.0 --cadence-pct 0.10 --focus pfj

# downhill PFJ spike vs flat
python scripts/tissue_whatif.py --pace 5.0 --grade-pct 0 \
  --compare-grade-pct -8 --cadence-pct 0 --focus pfj

# cadence ladder / grade ladder / unload tips
python scripts/tissue_whatif.py --mode sweep-cadence --pace 5.0 --focus pfj
python scripts/tissue_whatif.py --mode sweep-grade --pace 5.0 --focus achilles
python scripts/tissue_whatif.py --mode recommend --pace 5.0 --grade-pct -8 --focus pfj
```

Details: [`docs/tissue-whatif.md`](docs/tissue-whatif.md).

**Fitted backend** (ridge surrogate on Van Hooren OpenSim tissue trials):

```bash
# after download/build/train — or use committed models/tissue_surrogate_ridge.json
python scripts/tissue_whatif.py --backend fitted --pace 5.0 --cadence-pct 0.0588 --focus pfj
```

See [`docs/tissue-surrogate.md`](docs/tissue-surrogate.md).

### TissueLoad UI

Browser what-if with **technique layers + fused overload bridge**:

- **Model A** — fitted Van Hooren OpenSim tissue stress (PFJ / tibia / Achilles)
- **Model B2** — DO proxies (patellar / rectus / iliopsoas / glute_med / ITB / ischial hamstring)
- **Model B** — literature plantar + BSI + injury atlas
- **Fused index** — technique × km/hard × pain × capacity (usual vs what-if)

```bash
python scripts/download_vanhooren_timenorm.py   # once
python scripts/build_vanhooren_do_table.py
python scripts/train_muscle_proxy_surrogate.py
python scripts/export_extended_injury_model.py
python scripts/serve_tissue_ui.py
# open http://127.0.0.1:8765/
```

Docs: [`docs/tissue-load-ui.md`](docs/tissue-load-ui.md), [`docs/muscle-proxy-model.md`](docs/muscle-proxy-model.md), [`docs/extended-injury-model.md`](docs/extended-injury-model.md).  
Files: `web/tissue-load/`.

### 3) RIC offline (no new subjects)

```bash
python scripts/ric_stride_rate_assoc.py \
  --ric-root ~/Repos/runphenotype/data/processed
```

### 4) ML training — Lövdal day-approach (XGB vs small Transformer)

Public elite training logs (DOI `10.34894/UWU9PV`, CC0). **Survey-independent.** Split matches the authors’ notebook: last 10 Athlete IDs = test.

```bash
pip install -e ".[dev,ml]"
python scripts/download_lovdal.py
OMP_NUM_THREADS=1 python scripts/train_lovdal_day.py
# metrics → reports/lovdal_day_metrics.json
```

Headline (seed 42): bagged XGB ≈ **0.724** ROC-AUC (paper day); day Transformer ≈ **0.623**.

## Optional / deferred

Phone-video cadence measurement + participant pilot (`measure_cadence.py`, `docs/protokol.md`) remain in-tree but are **not** required.

## Non-goals

- AI injury diagnosis / MoCap phenotype as product  
- Strava scraping  
- Mass video recruitment
