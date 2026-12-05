# Metody (TissueLoad) — one-pager PL

Dla specjalisty / badacza oglądającego kod lub live: [bushdev.tech/tissueload](https://bushdev.tech/tissueload).  
Pełniejsza wersja EN: [`METHODS.md`](METHODS.md).

## Co to jest

**Edukacyjna zajawka** dla amatorów: porównanie biegów do osobistego easy pod wybraną okolicą bólu, ranking dźwigni z cytacjami, notatka „nie diagnoza” dla fizjo.

**To nie jest** walidowany model onsetu kontuzji, diagnoza ani live OpenSim.

## Warstwy

| Warstwa | Co | Metoda |
|---------|-----|--------|
| **A** | PFJ / tibia / Achilles | Ridge na OpenSim Van Hooren (względny cumulative impulse vs 3,33 m/s flat) |
| **B2** | soft DO proxies | Ridge na siły mięśniowe DO z tego samego OSF |
| **B** | plantar + BSI (+ lit) | Heurystyka multiplikatywna z literatury |
| **Fused** | indeks 0–100 | Technika × km/ostre × ból × regeneracja (sen/rest/siła) |
| **Tips** | dźwignie | Deterministyczny tip-engine + obowiązkowe `citeIds` |
| **Ontologia** | atlas | SNOMED/ICD orientacyjnie + red flag — nie EHR |

Szczegóły: `docs/tissue-surrogate.md`, `docs/muscle-proxy-model.md`, `docs/extended-injury-model.md`, `web/tissue-load/{fused,tip-engine,ontology}.js`.

## N i walidacja (warstwa A)

- Dane: OSF Van Hooren `10.17605/OSF.IO/7QBXC` (2024).  
- **N ≈ 16** (LOSO w `models/tissue_surrogate_ridge.json`).  
- R² LOSO orientacyjnie: PFJ ~0,73 · tibia ~0,35 · Achilles ~0,66.  
- Surowy CSV lokalnie (gitignore) — odtworzenie skryptami w `METHODS.md`.

Wersje artefaktów: pola `model_version` / `model_label` w JSON (+ stopka UI).

## Czego model nie robi

- Nie przewiduje „kto złapie kontuzję” (brak AUC w produkcie).  
- Nie zastępuje badania klinicznego.  
- Nie twierdzi, że sama kadencja **zapobiega** urazom.  
- Mapy SNOMED ≠ certyfikowane kodowanie.

## Licencje i sync

[`THIRD_PARTY.md`](THIRD_PARTY.md) · [`SYNC.md`](SYNC.md) · cytowanie: [`CITATION.cff`](CITATION.cff).
