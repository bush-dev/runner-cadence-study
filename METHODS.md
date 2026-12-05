# Methods (TissueLoad / Track B)

Short methods note for specialists reviewing the codebase or the live demo at [bushdev.tech/tissueload](https://bushdev.tech/tissueload).  
**Polish one-pager:** [`METHODS.pl.md`](METHODS.pl.md).

## What this is

An **educational decision aid** for amateur runners: compare recent runs to a personal easy-pace reference under a selected pain region, surface ranked load-reduction tips with citations, and export a non-diagnostic physio note.

It is **not** a validated injury-onset predictor, not a diagnosis engine, and not live OpenSim.

## Model layers

| Layer | Sites / signal | Method | Primary docs |
|-------|----------------|--------|----------------|
| **A** | PFJ, tibia, Achilles | Ridge poly-2 surrogate of Van Hooren OpenSim **relative cumulative weighted impulse** vs 3.33 m/s flat preferred cadence | [`docs/tissue-surrogate.md`](docs/tissue-surrogate.md) |
| **B2** | patellar, rectus, iliopsoas, glute_med, ITB, hamstring | Ridge on Van Hooren TimeNorm **muscle DO** proxies (not direct enthesis stress) | [`docs/muscle-proxy-model.md`](docs/muscle-proxy-model.md) |
| **B** | plantar + BSI sites (+ some soft) | Literature multiplicative heuristic JSON | [`docs/extended-injury-model.md`](docs/extended-injury-model.md), [`docs/bone-stress-injuries.md`](docs/bone-stress-injuries.md) |
| **Fused** | 0–100 week-context score | Deterministic points: tissue + volume/hard + symptoms + capacity (sleep/rest/strength) | `web/tissue-load/fused.js`, `src/cadence_study/fused_risk.py` |
| **Tips** | Ranked levers | Deterministic tip-engine (cadence/grade/pace/duration/surface/volume/jump/sleep/rest/strength) with required `citeIds` | `web/tissue-load/tip-engine.js` |
| **Ontology** | Atlas injuries | Best-effort SNOMED/ICD + is-a / differential / red-flag (rails, not EHR sync) | `web/tissue-load/ontology.js` |

Committed artifacts: `models/*.json` (mirrored into `web/tissue-load/`). Each file carries `model_version` / `model_label`.

## Training data & sample size (Layer A)

- **Source:** Van Hooren OSF tissue-loading OpenSim trials, DOI [`10.17605/OSF.IO/7QBXC`](https://doi.org/10.17605/OSF.IO/7QBXC); paper Van Hooren et al., *Scand J Med Sci Sports* 2024.
- **Outcome:** within-subject relative cumulative weighted impulse (log-space fit, reference condition = 1.0).
- **Features:** speed, grade, cadence delta (poly-2 including interactions).
- **N (LOSO):** **16 subjects** (see `train_metrics.loso` in `models/tissue_surrogate_ridge.json`).
- **Approx LOSO R²:** PFJ ~0.73, tibia ~0.35, Achilles ~0.66 (also in JSON / `reports/tissue_surrogate_metrics.json`).
- **Raw trial tables:** built locally via scripts; processed CSVs are gitignored — reproduce with `scripts/download_vanhooren_tissue.py` → `build_vanhooren_table.py` → `train_tissue_surrogate.py`.

Layer B2 uses the same OSF node (TimeNorm DO forces); see muscle-proxy docs. Layer B is **not** fitted OpenSim.

## What the model does **not** do

- Predict who will get injured (no recreational onset labels → **no product AUC / sensitivity claims**).
- Replace clinical assessment, imaging, or supervised rehab.
- Claim that cadence tips **prevent** injury at population level (biomechanical load levers only; see [`docs/evidence-csp-pedro-pubmed.md`](docs/evidence-csp-pedro-pubmed.md)).
- Run OpenSim online; surrogates approximate published OpenSim-derived loads.
- Treat SNOMED/ICD maps as certified coding for billing/EHR.

## UI honesty

Product copy and physio export state education / load comparison, **not** diagnosis. Fused disclaimer: non-validated onset model.

## Dual repository

Canonical research + engine: this repo (`web/tissue-load/`).  
Public static deploy: `bush-dev/mywebsite` → `public/tissueload/app/`.  
Parity rules: [`SYNC.md`](SYNC.md).

## Licenses / third party

See [`THIRD_PARTY.md`](THIRD_PARTY.md) (MIT code vs OSF “No License” data vs Garmin FIT SDK vs anatomy assets).

## How to cite

See [`CITATION.cff`](CITATION.cff). Prefer citing Van Hooren 2024 for OpenSim tissue loads and this software for the educational tool assembly.
