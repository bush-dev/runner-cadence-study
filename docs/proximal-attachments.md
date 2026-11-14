# Proximal attachments in runners — hamstring & iliopsoas

Companion to [`rectus-femoris-proxy.md`](rectus-femoris-proxy.md).

## 1) Proximal hamstring (przyczep kulszowy)

### Clinical
**Proximal hamstring tendinopathy (PHT / high hamstring)** — deep lower-gluteal /
ischial pain in distance runners. Worse with faster paces, hills, prolonged
sitting on hard surfaces; compression at the ischial tuberosity in hip flexion
is a key theme.

Selected sources:
- Lempainen et al. — expert opinion on PHT diagnosis/treatment ([PMC4396672](https://ncbi.nlm.nih.gov/pmc/articles/PMC4396672/))
- Hip tendinopathy practice reviews ([PMC11003818](https://pmc.ncbi.nlm.nih.gov/articles/PMC11003818/))
- Clinical commentaries / runner case reports on load progression for PHT

### TissueLoad
- Site id stays `hamstring` (DO: BF LH/SH + SM/ST).
- UI label reframed to **„Przyczep kulszowy”** (not vague „tył uda”).
- LOSO R² ≈ 0.87 on the DO force proxy.
- Honest: muscle-tendon force ≠ validated ischial enthesis stress; sitting
  compression is clinical, not in the Van Hooren treadmill grid.

## 2) Iliopsoas (biodrowo-lędźwiowy)

### Clinical
Deep hip-flexor overload — anterior hip / groin, hills, high-knee work, long
sitting. Important **differential** vs proximal rectus femoris, labrum, and
femoral-neck BSI.

### TissueLoad
- New DO site `iliopsoas` = `iliacus` + `psoas` mean force.
- LOSO R² ≈ 0.73.
- Chip `iliopsoas_t` + preset „Podbieg vs biodrowo-lędźwiowy”.
- Compare with `rectus` when anterior-hip pain is unclear.

## 3) Gluteal / greater trochanter (GTPS)

### Clinical
**Gluteal tendinopathy / GTPS** — lateral hip pain over the greater trochanter.
Compression + tensile load on glute med/min tendons; runners often flare with
hills, camber, volume spikes, and frontal-plane pelvic control issues.
Differentiate from **ITBS** (pain at the lateral knee, not the trochanter).

Selected: Grimaldi & Fearon JOSPT 2015 pathomechanics; GT vs hip OA gait
differences; runner-facing lateral-hip notes.

### TissueLoad
- New DO site `glute_med` = isolated `glmed1–3` (LOSO R² ≈ 0.43 — modest).
- ITB bar stays TFL+glmed complex (shared signal; different clinical chip).
- Chip `gtps` + preset „Zbieg vs krętarz”.

## Not claimed
None of these bars replaces imaging or physio triage for sharp pain, night pain,
or neurological symptoms.
