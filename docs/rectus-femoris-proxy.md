# Proximal rectus femoris — research + Model B2 proxy

## Clinical picture

**Proximal rectus femoris (RF) overload** (przyczep bliższy / okolica AIIS, przód
biodra) is *not* the same as patellar tendinopathy (pod rzepką).

RF is biarticular: hip flexion + knee extension, high type-II fibre share, prone
to eccentric overload with maximal lengthening (sprint, kick, acceleration).

### Literature (selected)

| Source | Takeaway |
|--------|----------|
| Dragoni & Bernetti — *Rectus Femoris Tendinopathy* (Sports and Traumatology) | RF tendinopathy less common than other ROI; linked to repeated eccentric load / sprinting & kicking; anterior hip pain aggravated by jumping/running |
| Imaging reviews of proximal RF tendons (Skeletal Radiology) | Distinct patterns at enthesis / tendon / MTJ; direct vs indirect heads; AIIS avulsion in adolescents |
| Systematic review — proximal RF injury management ([PMC10108758](https://pmc.ncbi.nlm.nih.gov/articles/PMC10108758/)) | Mostly soccer/kick mechanism; proximal tendons often involved; evidence for management still thin |
| Aspetar — RF tendon injury in elite athletics | Sprint/kick mechanisms; proximal free-tendon injury uncommon but high-stakes; decision-making often eminence-based |
| Hip tendinopathy updates (e.g. PMC9246517) | RF demand rises in speed sports, sudden deceleration; rehab emphasizes progressive hip-flexion capacity |
| Runner-facing clinical notes (hip flexor overload) | Hills, speed, strides, return-from-layoff as common triggers — differential includes iliopsoas, labrum, femoral-neck BSI |

**Honest gap:** there is **no** Van Hooren-style published tissue-stress table for the
proximal RF enthesis with cadence×grade×speed damage indices. Distance-running
cohort data are thinner than for PFPS / Achilles / tibial BSI.

## What we added in TissueLoad

| Piece | Detail |
|-------|--------|
| DO signal | Isolated `recfem_r` / `recfem_l` mean force from Van Hooren TimeNorm `DOforMean` |
| Site id | `rectus` (UI: „Prosty uda (przyczep)”) |
| Fit | Same ridge poly-2 as other B2 sites; LOSO R² ≈ **0.85** (stronger than ITB) |
| Chip | `rectus_prox` — distinct from patellar / PFJ |
| Preset | „Szybkość vs prosty uda” |

Patellar proxy stays **quads = recfem + vasti** (distal knee-extensor demand).
`rectus` is **RF alone** so proximal/hip-flexor stories are not collapsed into
„ścięgno rzepki”.

## How to read the bar

- Relative to **your easy** on flat = 1.0.
- Sensitive to speed and grade in the DO grid; +cadence often softens slightly.
- In sample trials, downhill can raise RF force more than mild uphill — DO
  kinetics ≠ always the clinic’s „hills only” story. Prefer **cutting speed/strides**
  as the primary unload cue; treat grade as secondary.

## Not claimed

- Not MRI/US diagnosis of the attachment.
- Not AIIS avulsion prediction.
- Not a substitute for physio when pain is sharp, strength is lost, or night pain persists.
