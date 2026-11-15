# Model B2 — DO muscle-force proxies

## Why

Model A (folder 08 tissue loading) only fits **PFJ / tibia / Achilles**.
Amateur soft-tissue questions (patellar tendon, ITB, plantar fascia, hamstring)
needed something better than pure literature multipliers.

Van Hooren OSF also ships **dynamic optimization** muscle tendon forces
(folder 09 TimeNorm `DOforMean`, same speed/grade/cadence grid).

## Proxies (honest)

| UI site | DO muscle group | What it is / is not |
|---------|-----------------|---------------------|
| `patellar` | quads (`recfem` + vasti) | demand proxy for patellar tendon — **not** PFJ stress |
| `rectus` | isolated `recfem` | proximal RF / anterior-hip demand proxy — **not** AIIS MRI |
| `iliopsoas` | `iliacus` + `psoas` | deep hip-flexor proxy — differential vs rectus |
| `glute_med` | `glmed1–3` | GTPS / greater-trochanter demand proxy |
| `itb` | `tfl` + `glmed1–3` | ITB-complex — **not** pure IT-band strain |
| `hamstring` | BF LH/SH + SM/ST | proximal hamstring / ischial demand proxy |
| `plantar` | FHL + FDL + tib. posterior | trained for inspection — **UI keeps literature** (LOSO R² ≈ 0.05) |

Bone sites (`metatarsal`, `femoral_neck`) stay on Model B literature.
Soft UI bars use B2 for **patellar / rectus / iliopsoas / glute_med / itb / hamstring**.

See also [`docs/rectus-femoris-proxy.md`](rectus-femoris-proxy.md),
[`docs/proximal-attachments.md`](proximal-attachments.md).

## LOSO (approx., this fit)

| Target | R² | MAE |
|--------|----|-----|
| patellar (quads) | ~0.77 | ~0.04 |
| rectus (RF alone) | ~0.85 | ~0.03 |
| iliopsoas | ~0.73 | ~0.04 |
| hamstring | ~0.87 | ~0.03 |
| glute_med | ~0.43 | ~0.02 |
| itb (TFL+gmed) | ~0.40 | ~0.02 |
| plantar (deep PF) | ~0.05 | ~0.02 |

## Reproduce

```bash
pip install -e ".[dev,ml]"
pip install openpyxl

python scripts/download_vanhooren_timenorm.py --workers 3
python scripts/build_vanhooren_do_table.py
python scripts/train_muscle_proxy_surrogate.py
```

Artifacts:
- `models/muscle_proxy_surrogate_ridge.json` (committed)
- `web/tissue-load/muscle_proxy_surrogate_ridge.json`
- `reports/muscle_proxy_surrogate_metrics.json`
- `data/processed/vanhooren/do_proxy_trial_summary.csv` (local)

## Method

Same recipe as Model A: ridge poly-2 on `(speed, grade, cadence_delta_spm)`,
targets = within-subject relative mean DO force vs each athlete’s `333ms` flat
preferred trial; predict in log-space and calibrate so reference → **1.0**.

## UI

TissueLoad soft-tissue bars use B2 when the JSON loads (`DO proxy` badge).
If the file is missing, soft sites fall back to Model B literature params.
