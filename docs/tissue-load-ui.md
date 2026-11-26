# TissueLoad UI

Static browser what-if for relative tissue load + amateur-friendly injury atlas (PL)
+ **fused overload index** (technique × load × symptoms × capacity).

## Layers

| Layer | Sites / signal | Source |
|-------|----------------|--------|
| **Model A** | PFJ, tibia, Achilles | Fitted Van Hooren OpenSim surrogate |
| **Model B2** | patellar, rectus, iliopsoas, glute_med (GTPS), ITB, hamstring (ischial) | DO ridge — see `docs/muscle-proxy-model.md`, `docs/proximal-attachments.md` |
| **Model B** | plantar + BSI sites | Literature-pattern JSON |
| **Fused** | score 0–100 for usual vs what-if | Port of `fuse_risk` (`web/tissue-load/fused.js`) |

## Run

```bash
python scripts/serve_tissue_ui.py
# http://127.0.0.1:8765/
```

## UX flow

1. **Ból** — region tabs + chips filter the site to read.
2. **Easy** — personal 1.0 reference (+ optional week/buffer).
3. **Twój bieg → Po zmianie** — tempo / grade / kadencja / czas.
4. **Wynik** — relative load + session dose + **indeks przeciążenia** + tips.

Vendored JSON: `tissue_surrogate_ridge.json`, `muscle_proxy_surrogate_ridge.json`,
`extended_injury_heuristic.json`.

Clinical evidence pass (CSP → PubMed/PEDro): `docs/evidence-csp-pedro-pubmed.md`.

Honesty: fused score is an explainable heuristic, **not** a validated onset model.
Cadence tips lean on biomechanics SR/RCTs — they are **not** a claim of injury prevention.

## `.fit` import + single-session jump rule

Step 3 accepts 1-10 `.fit` (or `.fit.gz`) files. Decoding runs in a Web Worker
(`fit-worker.js`) with the unmodified Garmin FIT SDK vendored in
`web/tissue-load/vendor/garmin-fitsdk/` (Garmin FIT license, see `LICENSE.txt`).
No upload: only compact numbers are kept (`localStorage`, field `fit`).

- Per file: distance, timer time, pace, ascent/descent, cadence (x2 from FIT strides/min). Non-running and under 1 km / 5 min are skipped with a reason.
- Sessions less than 15 min apart merge (Frandsen exposure definition).
- Easy baseline = median pace (and cadence) of the slower half of the set; needs at least 2 runs.
- Up to 3 runs go into the existing cards: longest, most recent, fastest. Grade = net start-to-finish slope.
- **Jump rule (Frandsen 2025, BJSM):** flag a run whose distance is >10% above the longest run in the previous 30 days in the dropped set. Undated runs compare with the longest of the others. No earlier run in the window means not assessable. Only a spike in the last 14 days feeds the tip engine (`kind: "jump"`, cite `frandsen2025`); the share link carries it as `fj=pct,km,refKm`.

Code: `fit-analysis.js` (pure), `fit-import.js` (UI), tests in `tests/js/fit-analysis.test.mjs`
(`node --test tests/js/fit-analysis.test.mjs`), synthetic samples via `node scripts/make_sample_fit.mjs`
(`fixtures/fit/`).
