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
