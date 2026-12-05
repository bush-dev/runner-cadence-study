# Third-party notices (TissueLoad / Track B)

One place for license boundaries. Product stance: research / educational demo; verify before commercial redistribution of data-derived artifacts.

## This repository (code)

- **License:** MIT — see [`LICENSE`](LICENSE).
- Covers original source under `src/`, `scripts/`, `web/tissue-load/*.js` (except vendored SDK), docs authored here, and committed **model coefficient JSON** as software artifacts of this project.

## Van Hooren OpenSim / OSF data (Layers A & B2)

- **Dataset:** OSF project tissue loading / TimeNorm, DOI [`10.17605/OSF.IO/7QBXC`](https://doi.org/10.17605/OSF.IO/7QBXC).
- **Paper:** Van Hooren et al., *Scandinavian Journal of Medicine & Science in Sports* (2024).
- **OSF node license marking:** **No License** (as recorded in surrogate `attribution.license_note`).
- **Implication:** Use is framed as **research / demo**. Do **not** assume MIT covers the underlying OSF trial data. Re-check OSF terms before commercial products or redistribution of derived raw tables.
- Surrogates document provenance in JSON `attribution` fields (`models/tissue_surrogate_ridge.json`, `models/muscle_proxy_surrogate_ridge.json`).

## Garmin FIT SDK (`.fit` import)

- **Location:** `web/tissue-load/vendor/garmin-fitsdk/`
- **License:** Garmin FIT Protocol License Agreement — see `vendor/garmin-fitsdk/LICENSE.txt`.
- **Not MIT.** Keep LICENSE with the vendor tree; do not relicense the SDK.
- Client-side decode only; files are not uploaded to bushdev servers by the TissueLoad UI.

## Anatomical body-map assets

- **Location:** `web/tissue-load/assets/`
- **Notice:** [`web/tissue-load/assets/ATTRIBUTION.md`](web/tissue-load/assets/ATTRIBUTION.md)
- anatomapa (MIT) + gganatogram-derived silhouettes (**CC0 1.0**).

## Literature / PubMed content

Citation strings and links in `web/tissue-load/citations.js` point to third-party publications (publishers / NLM). No claim of ownership of those articles.

## MyWebsite deploy surface

Static mirror under `public/tissueload/app/` on `bush-dev/mywebsite` must preserve Garmin `LICENSE.txt` and `assets/ATTRIBUTION.md` when syncing ([`SYNC.md`](SYNC.md)).
