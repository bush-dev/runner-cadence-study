/**
 * Injury / pain atlas for amateur runners.
 *
 * Tier A (opensim): Van Hooren tissue stress. PFJ, tibia, Achilles.
 * Tier B2 (do_proxy): DO proxies. patellar/rectus/iliopsoas/glute_med/ITB/hamstring.
 * Tier B (literature heuristics): plantar + bone-stress (BSI) — always with concrete sourceIds.
 */

import { assertCitationRegistry, citation, citePrimary } from "./citations.js";

export const MODEL_SITES = ["pfj", "tibia", "achilles"];

export const SOFT_SITES = [
  "patellar",
  "rectus",
  "iliopsoas",
  "glute_med",
  "itb",
  "plantar",
  "hamstring",
];
export const DO_SITES = [
  "patellar",
  "rectus",
  "iliopsoas",
  "glute_med",
  "itb",
  "hamstring",
];
export const BONE_SITES = ["metatarsal", "femoral_neck"];
export const LIT_SITES = [...SOFT_SITES, ...BONE_SITES];
export const PROXY_SITES = [...DO_SITES];

export const SITE_META = {
  pfj: {
    label: "Kolano (przód)",
    // Polish case forms for natural copy (not raw label.lower())
    for: "przodu kolana",
    acc: "przód kolana",
    hint: "przód · PFJ",
    color: "var(--pfj)",
    tier: "opensim",
    citeIds: ["vanhooren2024"],
  },
  tibia: {
    label: "Goleń / piszczel",
    for: "goleni",
    acc: "goleń",
    hint: "OpenSim · Van Hooren 2024",
    color: "var(--tibia)",
    tier: "opensim",
    citeIds: ["vanhooren2024"],
  },
  achilles: {
    label: "Achilles",
    for: "Achillesa",
    acc: "Achillesa",
    hint: "ścięgno · Van Hooren 2024",
    color: "var(--achilles)",
    tier: "opensim",
    citeIds: ["vanhooren2024"],
  },
  patellar: {
    label: "Ścięgno rzepki",
    for: "ścięgna rzepki",
    acc: "ścięgno rzepki",
    hint: "pod rzepką · DO quads",
    color: "var(--patellar)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024"],
  },
  rectus: {
    label: "Prosty uda (przyczep)",
    for: "przyczepu prostego uda",
    acc: "przyczep prostego uda",
    hint: "przód biodra · DO recfem",
    color: "var(--rectus)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024"],
  },
  iliopsoas: {
    label: "Biodrowo-lędźwiowy",
    for: "biodrowo-lędźwiowego",
    acc: "biodrowo-lędźwiowy",
    hint: "głęboki zginacz · DO iliopsoas",
    color: "var(--iliopsoas)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024"],
  },
  glute_med: {
    label: "Pośladkowy / krętarz",
    for: "pośladkowego / krętarza",
    acc: "pośladkowy / krętarz",
    hint: "bok biodra · DO glmed",
    color: "var(--glute)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024", "grimaldi2015"],
  },
  itb: {
    label: "Pasmo biodrowo-piszczelowe",
    for: "pasma biodrowo-piszczelowego",
    acc: "pasmo biodrowo-piszczelowe",
    hint: "bok kolana · DO TFL/gmed",
    color: "var(--itb)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024", "anderson2022"],
  },
  plantar: {
    label: "Rozcięgno podeszwowe",
    for: "rozcięgna podeszwowego",
    acc: "rozcięgno podeszwowe",
    hint: "pięta / łuk · Willwacher 2022",
    color: "var(--plantar)",
    tier: "literature",
    citeIds: ["willwacher2022", "tessutti2012"],
  },
  hamstring: {
    label: "Przyczep kulszowy",
    for: "przyczepu kulszowego",
    acc: "przyczep kulszowy",
    hint: "pod pośladkiem · DO ham",
    color: "var(--hamstring)",
    tier: "do_proxy",
    citeIds: ["vanhooren2024", "barton2016"],
  },
  metatarsal: {
    label: "Śródstopie (kości)",
    for: "śródstopia",
    acc: "śródstopie",
    hint: "BSI low-risk · Wang 2024",
    color: "var(--metatarsal)",
    tier: "literature",
    citeIds: ["wang2024_mt", "warden2021_bsi"],
  },
  femoral_neck: {
    label: "Szyjka kości udowej",
    for: "szyjki kości udowej",
    acc: "szyjkę kości udowej",
    hint: "BSI high-risk · Tenforde 2024",
    color: "var(--femoral)",
    tier: "literature",
    citeIds: ["tenforde2024", "warden2014"],
  },
};

const FALLBACK_PARAMS = {
  patellar: {
    speed_coef: 0.45,
    grade_signed_coef: 0.0,
    grade_abs_coef: 0.2,
    cadence_coef: 1.15,
    floor: 0.4,
  },
  itb: {
    speed_coef: 0.15,
    grade_signed_coef: -0.32,
    grade_abs_coef: 0.0,
    cadence_coef: 1.35,
    floor: 0.4,
  },
  plantar: {
    speed_coef: 0.35,
    grade_signed_coef: -0.12,
    grade_abs_coef: 0.0,
    cadence_coef: 1.25,
    floor: 0.4,
  },
  hamstring: {
    speed_coef: 0.55,
    grade_signed_coef: 0.12,
    grade_abs_coef: 0.0,
    cadence_coef: 0.9,
    floor: 0.4,
    grade_positive_only: 1.0,
  },
  // Literature fallback if DO JSON missing. speed/strides dominate clinically.
  rectus: {
    speed_coef: 0.62,
    grade_signed_coef: 0.1,
    grade_abs_coef: 0.12,
    cadence_coef: 0.95,
    floor: 0.4,
  },
  iliopsoas: {
    speed_coef: 0.5,
    grade_signed_coef: 0.22,
    grade_abs_coef: 0.05,
    cadence_coef: 0.9,
    floor: 0.4,
    grade_positive_only: 1.0,
  },
  glute_med: {
    speed_coef: 0.25,
    grade_signed_coef: -0.18,
    grade_abs_coef: 0.08,
    cadence_coef: 1.2,
    floor: 0.4,
  },
  metatarsal: {
    speed_coef: 0.42,
    grade_signed_coef: -0.1,
    grade_abs_coef: 0.08,
    cadence_coef: 1.45,
    floor: 0.4,
  },
  femoral_neck: {
    speed_coef: 0.28,
    grade_signed_coef: 0.0,
    grade_abs_coef: 0.16,
    cadence_coef: 0.85,
    floor: 0.4,
  },
};

/** Model B. same params as models/extended_injury_heuristic.json */
export function estimateLiteratureSites(
  { speedMps, gradeDeg, cadenceDeltaPct },
  params = FALLBACK_PARAMS
) {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const speed = clamp(speedMps, 2.5, 5.0);
  const grade = clamp(gradeDeg, -8, 8);
  const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
  const sFactor = speed / 3.33;
  const g = grade / 6;
  const out = {};
  for (const site of LIT_SITES) {
    const p = params[site] || FALLBACK_PARAMS[site];
    let gTerm = g;
    if (p.grade_positive_only) gTerm = Math.max(0, g);
    let gradeMult = 1 + Number(p.grade_signed_coef) * gTerm;
    gradeMult *= 1 + Number(p.grade_abs_coef) * Math.abs(g);
    const cad = clamp(1 - Number(p.cadence_coef) * dCad, 0.72, 1.25);
    const val = (1 + Number(p.speed_coef) * (sFactor - 1)) * gradeMult * cad;
    out[site] = Math.max(Number(p.floor), val);
  }
  return out;
}

export async function loadExtendedModel() {
  const res = await fetch("./extended_injury_heuristic.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.params || FALLBACK_PARAMS;
}

/** Model B2. ridge poly-2 on Van Hooren DO muscle-group relatives. */
export function makeMuscleProxyPredictor(model) {
  const coefs = model.coefs;
  const modelPreferred = model.preferred_spm_for_pct || 170;
  const refSpeed = model.ref_speed_mps ?? 3.33;
  const refGrade = model.ref_grade_deg ?? 0;
  const refCad = model.ref_cadence_delta_spm ?? 0;
  const targets = model.target_names || DO_SITES.map((s) => `${s}_rel`);

  const poly2 = (speed, grade, cadSpm) => {
    const x0 = speed;
    const x1 = grade;
    const x2 = cadSpm;
    return [1, x0, x1, x2, x0 * x0, x1 * x1, x2 * x2, x0 * x1, x0 * x2, x1 * x2];
  };

  const rawLog = (speed, grade, cadSpm) => {
    const phi = poly2(speed, grade, cadSpm);
    const out = {};
    for (const site of targets) {
      const w = coefs[site];
      if (!w) continue;
      let s = 0;
      for (let i = 0; i < w.length; i += 1) s += w[i] * phi[i];
      out[site] = s;
    }
    return out;
  };

  return ({ speedMps, gradeDeg, cadenceDeltaPct }) => {
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    const speed = clamp(speedMps, 2.5, 5.0);
    const grade = clamp(gradeDeg, -8, 8);
    const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
    const cadSpm = dCad * modelPreferred;
    const raw = rawLog(speed, grade, cadSpm);
    const ref = rawLog(refSpeed, refGrade, refCad);
    const out = {};
    for (const site of DO_SITES) {
      const key = `${site}_rel`;
      if (raw[key] == null || ref[key] == null) continue;
      out[site] = Math.max(0.2, Math.exp(raw[key] - ref[key]));
    }
    return out;
  };
}

export async function loadMuscleProxyModel() {
  const res = await fetch("./muscle_proxy_surrogate_ridge.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return makeMuscleProxyPredictor(await res.json());
}

export const INJURIES = [
  {
    id: "pfps",
    name: "Ból przodu kolana (runner’s knee)",
    aka: "PFPS / okolica rzepki",
    category: "soft",
    where: "Pod lub za rzepką, czasem po długim siedzeniu albo schodach.",
    flares: "Zbiegi, za długi krok, szybki wzrost kilometrów.",
    site: "pfj",
    evidence: "opensim",
    sourceIds: ["vanhooren2024", "heiderscheit2011", "lenhart2014", "anderson2022"],
    tips: [
      "Dodaj ok. +5…+10% kroków/min (nie od razu dużo więcej): krótszy krok, mniej zgięcia kolana.",
      "Ogranicz strome zbiegi albo biegnij je częstszym krokiem.",
      "Sama kadencja nie zastąpi planu km. Nie skacz objętością tydzień do tygodnia.",
    ],
  },
  {
    id: "mtss",
    name: "Ból goleni (shin splints)",
    aka: "MTSS: medial tibial stress syndrome",
    category: "soft",
    where: "Wewnętrzna krawędź piszczeli, często po treningu, zwykle rozlany.",
    flares: "Skok objętości, twarda nawierzchnia, nowe buty / teren.",
    site: "tibia",
    evidence: "opensim",
    sourceIds: ["vanhooren2024", "bertelsen2017"],
    tips: [
      "Hamuj skoki kilometrów; wróć do objętości, którą goleń już znosiła.",
      "Miększy teren zamiast samego asfaltu.",
      "Lekko podnieś kadencję przy bardzo długim kroku: to dźwignia obciążenia, nie cud na shin splints.",
    ],
  },
  {
    id: "tibial_bsi",
    name: "Złamanie zmęczeniowe piszczeli",
    aka: "tibial bone stress injury / stress fracture (low-risk BSI)",
    category: "bone",
    where:
      "Punktowy, narastający ból kości piszczelowej, często tylno-przyśrodkowo. Inaczej niż „rozlane” shin splints.",
    flares:
      "Szybki skok kilometrów/intensywności, niska kadencja, ból przy chodzeniu albo w nocy.",
    site: "tibia",
    evidence: "opensim",
    sourceIds: ["vanhooren2024", "milner2006", "kliethermes2021", "warden2014"],
    tips: [
      "Przy ostrym, punktowym bólu kości: stop biegania i diagnostyka (lekarz/fizjo), nie „przebieganie”.",
      "W symulacji patrz słupek OpenSim „goleń”: tempo, zbieg/podbieg i kadencja zmieniają względne obciążenie.",
      "Prospektywnie: wyższy step rate wiązał się z niższym ryzykiem BSI (~5% na +1 krok/min w XC). To nie zamiennik leczenia.",
      "Wróć do objętości dopiero po wyciszeniu bólu i planie obciążenia, nie od razu do poprzednich km.",
    ],
  },
  {
    id: "metatarsal_bsi",
    name: "Złamanie zmęczeniowe śródstopia",
    aka: "metatarsal stress fracture (zwykle II/III; low-risk BSI)",
    category: "bone",
    where: "Ból na grzbiecie stopy / kości śródstopia, narasta z kilometrami, bywa punktowy.",
    flares:
      "Skok intensywności, twarde podłoże, niska kadencja, u dystansowców częściej II/III kość śródstopia.",
    site: "metatarsal",
    evidence: "literature",
    sourceIds: ["wang2024_mt", "kliethermes2021", "warden2021_bsi"],
    tips: [
      "To warstwa kliniczna (Wang 2024 / Warden 2021), nie OpenSim. Przy podejrzeniu BSI stopy: odciążenie + diagnostyka.",
      "W B podnieś kadencję i/lub zwolnij tempo: słupek „śródstopie” powinien spaść.",
      "Unikaj skoku z spokojnych km od razu w szybkie odcinki na twardym.",
    ],
  },
  {
    id: "femoral_bsi",
    name: "Złamanie zmęczeniowe szyjki kości udowej",
    aka: "femoral neck BSI: high-risk (wymaga pilnej oceny)",
    category: "bone",
    where:
      "Głęboki ból pachwiny / boku biodra, czasem promieniuje; może boleć przy staniu na jednej nodze.",
    flares:
      "Częściej przy niskiej dostępności energii, zaburzeniach miesiączkowania, niskim BMD, nie tylko „złym kroku”.",
    site: "femoral_neck",
    evidence: "literature",
    sourceIds: ["tenforde2024", "warden2014"],
    tips: [
      "High-risk BSI: nie lecz suwakami. Przy podejrzeniu idź do lekarza (ryzyko powikłań).",
      "Słupek w UI jest tylko delikatnym wzorcem tempa/gór; ważniejsze: odżywianie, regeneracja, historia cyklu / energia.",
      "Po diagnozie powrót prowadzi specjalista. Nie kopiuj presetów z kolana.",
    ],
  },
  {
    id: "achilles_t",
    name: "Ból Achillesa",
    aka: "tendinopatia ścięgna Achillesa",
    category: "soft",
    where: "Nad piętą, sztywność rano, rozgrzewa się w trakcie.",
    flares: "Podbiegi, sprinty, skok intensywności u mastersów.",
    site: "achilles",
    evidence: "opensim",
    sourceIds: ["vanhooren2024", "bertelsen2017"],
    tips: [
      "Ogranicz strome podbiegi i ostre przebieżki na chwilę.",
      "Wracać do gór przez krótsze odcinki, nie od razu powtórki podbiegowe.",
      "Wyższa kadencja bywa łagodniejsza dla kończyny. Sprawdź po prawej; to nie pełna rehabilitacja Achillesa.",
    ],
  },
  {
    id: "patellar_t",
    name: "Ból ścięgna rzepki",
    aka: "patellar tendinopathy (pod rzepką)",
    category: "soft",
    where: "Tuż pod rzepką, na ścięgnie, nie „za” rzepką.",
    flares: "Podbiegi, szybkie odcinki, skoki / podbiegi siłowe.",
    site: "patellar",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024"],
    tips: [
      "Zmniejsz szybkie odcinki i strome powtórki podbiegowe.",
      "Patrz na słupek „ścięgno rzepki” (proxy quads DO) oraz kolano PFJ.",
      "Buduj obciążenie stopniowo: ścięgna lubią progresję, nie skoki.",
    ],
  },
  {
    id: "rectus_prox",
    name: "Przyczep prostego uda (przód biodra)",
    aka: "proximal rectus femoris / okolica AIIS, nie to samo co ścięgno rzepki",
    category: "soft",
    where:
      "Przód biodra / pachwiny przy przyczepie prostego uda (bliżej kolca biodrowego), nie pod rzepką.",
    flares:
      "Sprinty, przyspieszenia, ostre odcinki, strides, czasem zbiegi/podbiegi; też powrót do szybkości po przerwie.",
    site: "rectus",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024", "barton2016"],
    tips: [
      "Na 7–14 dni wytnij lub mocno zredukuj sprinty, strides i ostre przebieżki.",
      "Wróć do szybkości krótkimi odcinkami, nie od razu pełnymi powtórkami.",
      "Słupek „prosty uda” to siła RF z DO: proxy przyczepu, nie wynik USG/MRI.",
      "Przy ostrym szarpnięciu / osłabieniu zgięcia biodra: diagnostyka, nie same suwaki.",
    ],
  },
  {
    id: "iliopsoas_t",
    name: "Biodrowo-lędźwiowy (głęboki zginacz)",
    aka: "iliopsoas tendinopathy / przeciążenie: różnicuj z prostym uda",
    category: "soft",
    where:
      "Głębiej w przodzie biodra / pachwinie; często przy unoszeniu kolana, podbiegach, długim siedzeniu.",
    flares:
      "Podbiegi, dużo zgięcia biodra, ostre odcinki, powrót po przerwie; bywa mylone z prostym uda.",
    site: "iliopsoas",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024", "barton2016"],
    tips: [
      "Ogranicz strome podbiegi i ćwiczenia z wysokim unoszeniem kolana na start.",
      "Porównaj ze słupkiem „prosty uda”: to inny mięsień, inna dźwignia.",
      "Słupek to siła z DO, nie diagnoza pachwiny. Przy ostrym bólu / klikaniu w biodrze idź do fizjo.",
    ],
  },
  {
    id: "gtps",
    name: "Ból boku biodra (krętarz / GTPS)",
    aka: "gluteal tendinopathy / greater trochanteric pain, nie ITBS przy kolanie",
    category: "soft",
    where:
      "Zewnętrzna strona biodra nad krętarzem; bywa przy leżeniu na boku, długim staniu na jednej nodze, zbiegach.",
    flares:
      "Skok km/intensywności, zbiegi, wąski krok / „zapadanie” biodra, twarde kamienie/krawężniki pod bokiem.",
    site: "glute_med",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024", "grimaldi2015"],
    tips: [
      "Ogranicz strome zbiegi i wąski „skrzyżowany” krok na start.",
      "Porównaj ze słupkiem ITB: ból przy kolanie ≠ ból przy krętarzu.",
      "Unikaj długiego leżenia na bolesnym boku; buduj siłę odwodzicieli stopniowo.",
      "Słupek to siła glmed z DO, nie kompresja ścięgna o kość z MRI.",
    ],
  },
  {
    id: "itbs",
    name: "Ból boku kolana (IT band)",
    aka: "ITBS: pasmo biodrowo-piszczelowe",
    category: "soft",
    where: "Zewnętrzna strona kolana, często w tym samym kilometrze.",
    flares: "Zbiegi, szybki wzrost kilometrów, długi krok / niska kadencja.",
    site: "itb",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024", "anderson2022"],
    tips: [
      "Po prawej: mniej zbiegów + trochę więcej kroków: patrz słupek ITB (proxy DO).",
      "Skróć zbiegi albo biegnij je częstszym krokiem; zmieniaj jedną rzecz naraz.",
      "Jeśli boli bok biodra nad krętarzem, nie kolano: wybierz chip GTPS.",
    ],
  },
  {
    id: "plantar_f",
    name: "Ból pięty / łuku (rozcięgno)",
    aka: "plantar fasciitis",
    category: "soft",
    where: "Przód pięty lub łuk stopy, często pierwsze kroki rano.",
    flares: "Twarde podłoże, skok objętości, wysokie tempo lądowania.",
    site: "plantar",
    evidence: "literature",
    sourceIds: ["willwacher2022", "anderson2022", "tessutti2012"],
    tips: [
      "Podnieś kadencję (krótsze, miększe lądowanie): to dźwignia obciążenia, nie pełna terapia rozcięgna.",
      "Ogranicz bardzo twarde/szybsze treningi na start powrotu.",
      "Słupek „rozcięgno” to wzorzec z Willwacher 2022 / Tessutti 2012 (nie fitted DO).",
    ],
  },
  {
    id: "hamstring_t",
    name: "Przyczep kulszowy (pod pośladkiem)",
    aka: "proximal hamstring tendinopathy / high hamstring, nie „cały tył uda”",
    category: "soft",
    where:
      "Głęboki ból pod pośladkiem przy guzie kulszowym; bywa przy siedzeniu na twardym i przy przyspieszeniu.",
    flares:
      "Szybkie odcinki, podbiegi, długie siedzenie, deep squat/lunges, skok kilometrów/intensywności.",
    site: "hamstring",
    evidence: "do_proxy",
    sourceIds: ["vanhooren2024", "barton2016"],
    tips: [
      "Wytnij lub mocno zredukuj sprinty i strome podbiegi na 1–2 tyg.",
      "Unikaj długiego siedzenia na twardym (poduszka / przerwy wstawania).",
      "Nie rozciągaj agresywnie tyłu uda: kompresja przyczepu często szkodzi.",
      "Słupek to proxy siły z DO, nie wynik MRI przyczepu kulszowego.",
    ],
  },
];

/** Atlas UX: region groups + short chip labels + default what-if preset. */
export const REGIONS = [
  { id: "knee", label: "Kolano", hint: "przód, rzepka, bok kolana" },
  { id: "hip", label: "Biodro i udo", hint: "przyczepy, krętarz, kulsz" },
  { id: "lower", label: "Goleń i stopa", hint: "piszczel, Achilles, łuk" },
];

const INJURY_UX = {
  pfps: { region: "knee", short: "Przód kolana", preset: "downhill" },
  patellar_t: { region: "knee", short: "Ścięgno rzepki", preset: "uphill" },
  itbs: { region: "knee", short: "ITB (bok kolana)", preset: "downhill" },
  rectus_prox: { region: "hip", short: "Prosty uda", preset: "rectus" },
  iliopsoas_t: { region: "hip", short: "Biodrowo-lędźwiowy", preset: "iliopsoas" },
  gtps: { region: "hip", short: "Krętarz (bok biodra)", preset: "gtps" },
  hamstring_t: { region: "hip", short: "Przyczep kulszowy", preset: "hamstring" },
  femoral_bsi: { region: "hip", short: "BSI szyjki udowej", preset: "bsi" },
  mtss: { region: "lower", short: "Shin splints", preset: "cadence" },
  tibial_bsi: { region: "lower", short: "BSI piszczeli", preset: "bsi" },
  achilles_t: { region: "lower", short: "Achilles", preset: "uphill" },
  plantar_f: { region: "lower", short: "Rozcięgno / pięta", preset: "cadence" },
  metatarsal_bsi: { region: "lower", short: "BSI śródstopia", preset: "bsi" },
};

for (const inj of INJURIES) {
  const ux = INJURY_UX[inj.id] || {
    region: "knee",
    short: inj.name,
    preset: "cadence",
  };
  inj.region = ux.region;
  inj.short = ux.short;
  inj.preset = ux.preset;
}

export function injuryById(id) {
  return INJURIES.find((x) => x.id === id) || null;
}

export function injuriesInRegion(regionId) {
  return INJURIES.filter((x) => x.region === regionId);
}

export function injuriesForSite(site) {
  return INJURIES.filter((x) => x.site === site);
}

export function boneInjuries() {
  return INJURIES.filter((x) => x.category === "bone");
}

assertCitationRegistry();

for (const site of Object.keys(SITE_META)) {
  const ids = SITE_META[site].citeIds;
  if (!ids?.length) throw new Error(`SITE_META.${site} missing citeIds`);
  for (const id of ids) citation(id);
}

for (const inj of INJURIES) {
  if (!inj.sourceIds?.length) {
    throw new Error(`INJURIES.${inj.id} missing sourceIds`);
  }
  for (const id of inj.sourceIds) citation(id);
  // Keep a readable string for any legacy consumers / debugging.
  inj.sources = inj.sourceIds.map((id) => citation(id).short).join(" · ");
}

export function primarySourceLabel(injuryOrSite) {
  if (injuryOrSite?.sourceIds?.length) return citePrimary(injuryOrSite.sourceIds);
  if (typeof injuryOrSite === "string" && SITE_META[injuryOrSite]?.citeIds) {
    return citePrimary(SITE_META[injuryOrSite].citeIds);
  }
  if (injuryOrSite?.site && SITE_META[injuryOrSite.site]?.citeIds) {
    return citePrimary(SITE_META[injuryOrSite.site].citeIds);
  }
  throw new Error("primarySourceLabel: no sourceIds");
}
