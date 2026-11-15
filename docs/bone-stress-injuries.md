# Bone stress injuries (złamania zmęczeniowe) — research note

How TissueLoad frames BSI for amateur runners (educational, not diagnosis).

## Clinical framing

Bone stress injury (BSI) is a continuum from stress reaction → stress fracture.
Location matters for risk and management (Warden & Davis, JOSPT 2014; Tenforde et al. 2024):

| Class | Typical sites in runners | What dominates risk |
|-------|--------------------------|---------------------|
| **Low-risk** | Tibia, fibula, metatarsals (esp. 2nd/3rd) | Training-load errors + gait/loading patterns |
| **High-risk** | Femoral neck, pelvis, sacrum | Bone health: low energy availability, menstrual dysfunction, low BMD; slower healing / complication risk |

Distance runners tend to load long bones more (rearfoot patterns); sprint/forefoot work shifts demand toward foot bones (Warden/Davis).

## Evidence used in Model B / UI

### Tibial BSI
- **Quantitative bar:** Model A OpenSim tibia cumulative stress (Van Hooren 2024) — best lab-linked lever we have for speed/grade/cadence.
- Meta-analysis of GRF peaks often **null**; individual studies report higher tibial stress/shock, free moment, hip adduction, rearfoot eversion in TSF groups (Milner / Zifchock-type reviews) — evidence is mixed and often retrospective/small-N.
- **Prospective XC:** lower step rate independently associated with higher BSI risk; ~5% relative risk reduction per +1 step/min (Kliethermes et al., BJSM 2021).

### Metatarsal BSI
- Common in repetitive sport; distance running often 2nd/3rd MT (2024 systematic review).
- Drivers: non-adaptive jumps in intensity, footwear/surface, foot structure; step rate relevant via general BSI finding.
- **UI:** literature multiplicative index (`metatarsal`) — not OpenSim.

### Femoral-neck / trabecular high-risk BSI
- Stronger association with systemic bone-health factors than with a single gait cue (Tenforde 2024).
- **UI:** mild literature index + hard medical disclaimer; do not present as technique-fixable like PFJ.

## What the product does *not* claim

- No probability of fracture.
- No substitute for imaging / medical care when focal bone pain persists, worsens with walking, or sits in a high-risk site.
- Cadence tips are load-modulation hints consistent with prospective BSI data — not treatment protocols.

## Implementation map

| UI / model piece | Role |
|------------------|------|
| OpenSim `tibia` bar | Primary quantitative tibial load |
| Injury cards `tibial_bsi`, `metatarsal_bsi`, `femoral_bsi` | Plain-language atlas + tips |
| Model B `metatarsal`, `femoral_neck` | Educational relative indices |
| Presets `bsi`, `metatarsal` | Demo cadence/speed levers |

See also: `docs/extended-injury-model.md`.
