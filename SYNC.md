# TissueLoad sync contract (CAD ↔ MyWebsite)

**Source of truth (engine + research docs):** `bush-dev/runner-cadence-study`  
**Public static surface:** `bush-dev/mywebsite` → `public/tissueload/app/`  
**Live:** https://bushdev.tech/tissueload (deploys from MyWebsite `main`)

## Path mapping

| CAD (`runner-cadence-study`) | MyWebsite |
|------------------------------|-----------|
| `web/tissue-load/*.js` | `public/tissueload/app/*.js` |
| `web/tissue-load/*.json` (surrogates) | `public/tissueload/app/*.json` |
| `web/tissue-load/index.html` | `public/tissueload/app/index.html` |
| `web/tissue-load/styles.css` | `public/tissueload/app/styles.css` |
| `web/tissue-load/assets/**` | `public/tissueload/app/assets/**` |
| `web/tissue-load/vendor/garmin-fitsdk/**` | `public/tissueload/app/vendor/garmin-fitsdk/**` |
| `__tests__/tissueload/*.mjs` | `__tests__/tissueload/*.mjs` (import paths differ: `web/tissue-load` vs `public/tissueload/app`) |
| `tests/js/*.mjs` | often `__tests__/tissueload/` or `tests/js/` on MW — keep behavior parity |
| `models/*.json` | not published on MW; **must match** `web/tissue-load/*.json` before mirror |

**Docs stay in CAD** (`METHODS.md`, `docs/*`, `THIRD_PARTY.md`, `CITATION.cff`). Do not duplicate long methods into MyWebsite unless linking from the site.

## Must-match checklist (before merge / demo)

Copy or diff these filenames until SHA/content match:

- [ ] `app.js`
- [ ] `tip-engine.js`
- [ ] `fused.js`
- [ ] `citations.js`
- [ ] `injuries.js`
- [ ] `ontology.js`
- [ ] `physio-export.js`
- [ ] `load-compare.js`
- [ ] `fit-analysis.js` / `fit-import.js` / `fit-worker.js`
- [ ] `exercises.js`
- [ ] `index.html` / `styles.css`
- [ ] `tissue_surrogate_ridge.json`
- [ ] `muscle_proxy_surrogate_ridge.json`
- [ ] `extended_injury_heuristic.json`

Quick check:

```bash
# from a machine with both clones
shasum runner-cadence-study/web/tissue-load/tip-engine.js \
        MyWebsite/public/tissueload/app/tip-engine.js
```

## Demo rule

Always show **live** or MyWebsite **`origin/main`**.  
Never demo a stale feature-branch checkout of MyWebsite that may lack newer modules.

## After engine changes

1. Land in CAD `web/tissue-load/` (+ `models/` if surrogate changed).  
2. Mirror files to MyWebsite `public/tissueload/app/`.  
3. Bump `?v=` cache query on `index.html` → `app.js` import when JS changed.  
4. Run `node --test` on TissueLoad tests in both repos.  
5. Push/ff both `main` branches; confirm https://bushdev.tech/tissueload .
