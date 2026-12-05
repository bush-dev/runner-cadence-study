# TissueLoad (`runner-cadence-study`)

TissueLoad helps amateur runners compare how running choices (pace, cadence, hills, weekly load, sleep, and similar) change **relative tissue load**, then ranks practical tips with research citations.

**Use it here:** [https://bushdev.tech/tissueload](https://bushdev.tech/tissueload)

This GitHub repo holds the research notes, models, and app code. The live page is published from the bush_dev website; the two stay aligned using [`SYNC.md`](SYNC.md).

It is an educational load / tip tool for comparing scenarios. It is **not** a medical diagnosis and it does **not** predict who will get injured.

## What is in this repo

| What | Where |
|------|--------|
| Methods (English / Polish) | [`METHODS.md`](METHODS.md), [`METHODS.pl.md`](METHODS.pl.md) |
| How to cite | [`CITATION.cff`](CITATION.cff) |
| Licenses and third-party notices | [`THIRD_PARTY.md`](THIRD_PARTY.md) |
| How this repo syncs with the live site | [`SYNC.md`](SYNC.md) |
| Saved model files (`model_version` labels) | `models/` (also copied under `web/tissue-load/`) |
| Tip ranking | `web/tissue-load/tip-engine.js` |
| Week-context score (load, symptoms, recovery including sleep) | `web/tissue-load/fused.js` |
| Light injury-code helpers | `web/tissue-load/ontology.js` |
| Browser app files | `web/tissue-load/` |
| Garmin `.fit` import | Runs in your browser on the site; files are not uploaded |

In short: fitted OpenSim-style load models for a few tissues, extra muscle proxies, literature-based estimates, a simple 0–100 week score, and cited tips. More detail is in METHODS.
