# runner-cadence-study

Research wokół **techniki / obciążenia tkanek** — **bez rekrutacji filmów**.

## Co jest aktywne (bez ludzi)

### 1) TissueLoad what-if (primary)

Kalkulator edukacyjny: prędkość + nachylenie + zmiana kadencji → względne obciążenie **PFJ / tibia / Achilles**  
(wzorzec z literatury Van Hooren; N=19 w paperze — to **demo**, nie CE/diagnoza).

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"

python scripts/tissue_whatif.py --speed 3.33 --grade 0 --cadence-pct 0.10
# → o ile % spada względne obciążenie przy +10% kadencji
```

### 2) RIC offline (zero nowych osób)

Asocjacja `run_mean_STRIDE_RATE` vs injured-at-test na lokalnym extractcie RunPhenotype:

```bash
python scripts/ric_stride_rate_assoc.py \
  --ric-root ~/Repos/runphenotype/data/processed
```

Cross-sectional — nie dowód, że cue działa; tylko opis „czy stride rate różni się w RIC”.

## Co jest opcjonalne / odłożone

Pomiary z **filmu telefonu** + pilot z uczestnikami (`measure_cadence.py`, `docs/protokol.md`) — zostają w repo, ale **nie wymagane**, skoro nagrań nie ogarniesz.

## Non-goals

- Diagnoza kontuzji z AI / MoCap phenotype  
- Scrape Stravy  
- Masowa rekrutacja wideo
