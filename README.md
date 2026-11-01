# runner-cadence-study

Mini-badanie **gait retraining**: pomiar kadencji z filmu telefonu → cue **+7.5–10%** → pre/post ból.

**To nie jest** diagnoza kontuzji z AI / MoCap phenotype (patrz lekcja RunPhenotype M1 ≈ 0.675 AUC).

## Quickstart

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"

# Wylicz kadencję z filmu (bok, 10–20 s biegu)
python scripts/measure_cadence.py path/to/run.mp4

# Target metronomu z baseline
python scripts/cue_target.py --baseline-spm 164 --pct 0.10
```

## Badanie (skrót)

1. Baseline: film + ból 0–10 + krótka ankieta.  
2. 4 tygodnie: biegi easy z metronomem na target SPM (3×/tydzień).  
3. Post: ten sam protokół film + ból.  

Pełny protokół PL: [`docs/protokol.md`](docs/protokol.md).  
Formularze: [`docs/formularze.md`](docs/formularze.md).  
Jak kręcić: [`docs/nagrywanie.md`](docs/nagrywanie.md).

## Non-goals

- Predykcja typu kontuzji z kątów.  
- Agresywna zmiana na forefoot u wszystkich (ryzyko Achillesa).  
- Zastępowanie fizjo.
