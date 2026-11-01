# runner-cadence-study

**Tor B** produktu dwutorowego: technika / load — **bez rekrutacji filmów**, **bez** mieszania z ankietą (Tor A).

Kanoniczny opis: [`docs/produkt-dwutorowy.md`](docs/produkt-dwutorowy.md).

## Co jest aktywne (bez ludzi)

### 1) Fuzja ryzyka (primary) — technika × load × objawy × pojemność

Wyjaśnialny score 0–100 + poziom + powody + akcje.  
Łączy TissueLoad (kadencja/tempo/góra) z sygnałami jak w Forms v2 (skok km, jakość, ból, siła, sen).

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"

# spokojny profil
python scripts/fused_risk.py --cadence-pct 0.10 --km7 similar --hard14 1 --pain-days 0

# czerwony profil
python scripts/fused_risk.py --focus pfj --grade -4 --cadence-pct -0.05 \
  --km7 up_40 --hard14 4 --long14 up_40 --event km_spike --event first_quality \
  --pain-days 8 --prior-injury --impact missed_2 --strength14 0 --sleep lt6 --rest-days 0
```

**Uczciwie:** to nadal **heurystyczny triage**, nie walidowany predictor onset (bez Waszych longitudinalnych etykiet nie ma AUC do chwalenia). Fuzja robi go *użyteczniejszym* niż sam suwak kadencji.

### 2) TissueLoad what-if (samą technikę)

```bash
python scripts/tissue_whatif.py --speed 3.33 --grade 0 --cadence-pct 0.10
```

### 3) RIC offline (zero nowych osób)

```bash
python scripts/ric_stride_rate_assoc.py \
  --ric-root ~/Repos/runphenotype/data/processed
```

### 4) Trening ML — Lövdal day-approach (XGB vs mały Transformer)

Publiczny log elity (DOI `10.34894/UWU9PV`, CC0). **Bez ankiety.** Split jak w notebooku autorów: ostatnie 10 Athlete ID = test.

```bash
pip install -e ".[dev,ml]"
python scripts/download_lovdal.py
python scripts/train_lovdal_day.py
# metryki → reports/lovdal_day_metrics.json
```

## Co jest opcjonalne / odłożone

Pomiary z **filmu telefonu** + pilot z uczestnikami (`measure_cadence.py`, `docs/protokol.md`) — zostają w repo, ale **nie wymagane**, skoro nagrań nie ogarniesz.

## Non-goals

- Diagnoza kontuzji z AI / MoCap phenotype  
- Scrape Stravy  
- Masowa rekrutacja wideo
