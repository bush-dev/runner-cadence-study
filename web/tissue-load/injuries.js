/**
 * Injury / pain atlas for amateur runners.
 *
 * Tier A (opensim): Van Hooren OpenSim — PFJ, tibia, Achilles.
 * Tier B (literature): soft-tissue + bone-stress (BSI) educational indices.
 */

export const MODEL_SITES = ["pfj", "tibia", "achilles"];

export const SOFT_SITES = ["patellar", "itb", "plantar", "hamstring"];
export const BONE_SITES = ["metatarsal", "femoral_neck"];
export const LIT_SITES = [...SOFT_SITES, ...BONE_SITES];

export const SITE_META = {
  pfj: {
    label: "Kolano (przód)",
    hint: "przód · PFJ",
    color: "var(--pfj)",
    tier: "opensim",
  },
  tibia: {
    label: "Goleń / piszczel",
    hint: "OpenSim · też BSI low-risk",
    color: "var(--tibia)",
    tier: "opensim",
  },
  achilles: {
    label: "Achilles",
    hint: "ścięgno",
    color: "var(--achilles)",
    tier: "opensim",
  },
  patellar: {
    label: "Ścięgno rzepki",
    hint: "pod rzepką · lit.",
    color: "var(--patellar)",
    tier: "literature",
  },
  itb: {
    label: "Pasmo biodrowo-piszczelowe",
    hint: "bok kolana · lit.",
    color: "var(--itb)",
    tier: "literature",
  },
  plantar: {
    label: "Rozcięgno podeszwowe",
    hint: "pięta / łuk · lit.",
    color: "var(--plantar)",
    tier: "literature",
  },
  hamstring: {
    label: "Tył uda",
    hint: "kulszowo-goleniowe · lit.",
    color: "var(--hamstring)",
    tier: "literature",
  },
  metatarsal: {
    label: "Śródstopie (kości)",
    hint: "BSI low-risk · lit.",
    color: "var(--metatarsal)",
    tier: "literature",
  },
  femoral_neck: {
    label: "Szyjka kości udowej",
    hint: "BSI high-risk · lit.",
    color: "var(--femoral)",
    tier: "literature",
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

/** Model B — same params as models/extended_injury_heuristic.json */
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
    sources: "Van Hooren 2024 (obciążenie PFJ); Heiderscheit — kadencja ↓ obciążenie kolana",
    tips: [
      "Dodaj +8…+10 kroków/min (krótsze kroki).",
      "Ogranicz strome zbiegi albo biegnij je ostrożniej.",
      "Nie skacz z kilometrażem tydzień do tygodnia.",
    ],
  },
  {
    id: "mtss",
    name: "Ból goleni (shin splints)",
    aka: "MTSS — medial tibial stress syndrome",
    category: "soft",
    where: "Wewnętrzna krawędź piszczeli, często po treningu — zwykle rozlany.",
    flares: "Skok objętości, twarda nawierzchnia, nowe buty / teren.",
    site: "tibia",
    evidence: "opensim",
    sources: "Van Hooren 2024 (tibial stress); Bertelsen — błąd obciążenia treningowego",
    tips: [
      "Hamuj skoki kilometrów; wróć do objętości, którą goleń już znosiła.",
      "Miększy teren zamiast samego asfaltu.",
      "Lekko podnieś kadencję, jeśli masz bardzo długi krok.",
    ],
  },
  {
    id: "tibial_bsi",
    name: "Złamanie zmęczeniowe piszczeli",
    aka: "tibial bone stress injury / stress fracture (low-risk BSI)",
    category: "bone",
    where:
      "Punktowy, narastający ból kości piszczelowej — często tylno-przyśrodkowo. Inaczej niż „rozlane” shin splints.",
    flares:
      "Szybki skok kilometrów/intensywności, niska kadencja, ból przy chodzeniu albo w nocy.",
    site: "tibia",
    evidence: "opensim",
    sources:
      "Van Hooren 2024 (tibial cumulative stress); Milner meta — mieszane GRF, ↑ tibial stress/shock w części badań; Kliethermes 2021 — niska kadencja ↔ wyższe ryzyko BSI; Warden/Davis JOSPT 2014",
    tips: [
      "Przy ostrym, punktowym bólu kości — stop biegania i diagnostyka (lekarz/fizjo), nie „przebieganie”.",
      "W symulacji patrz słupek OpenSim „goleń”: tempo, zbieg/podbieg i kadencja zmieniają względne obciążenie.",
      "Prospektywnie: wyższy step rate wiązał się z niższym ryzykiem BSI (~5% na +1 krok/min w XC) — to nie zamiennik leczenia.",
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
    sources:
      "Przegląd metatarsal SF 2024 (II/III w bieganiu długim); Kliethermes 2021 step rate↔BSI; Warden/Davis — forefoot vs long-bone loading",
    tips: [
      "To warstwa literatura — nie OpenSim. Przy podejrzeniu BSI stopy: odciążenie + diagnostyka.",
      "W B podnieś kadencję i/lub zwolnij tempo — słupek „śródstopie” powinien spaść.",
      "Unikaj skoku z spokojnych km od razu w szybkie odcinki na twardym.",
    ],
  },
  {
    id: "femoral_bsi",
    name: "Złamanie zmęczeniowe szyjki kości udowej",
    aka: "femoral neck BSI — high-risk (wymaga pilnej oceny)",
    category: "bone",
    where:
      "Głęboki ból pachwiny / boku biodra, czasem promieniuje; może boleć przy staniu na jednej nodze.",
    flares:
      "Częściej przy niskiej dostępności energii, zaburzeniach miesiączkowania, niskim BMD — nie tylko „złym kroku”.",
    site: "femoral_neck",
    evidence: "literature",
    sources:
      "Tenforde 2024 — high-risk (szyjka/miednica) vs low-risk (piszczel/śródstopie); Warden/Davis JOSPT; biomechanika suwaków tu słabsza niż zdrowie kości",
    tips: [
      "High-risk BSI: nie lecz suwakami — przy podejrzeniu idź do lekarza (ryzyko powikłań).",
      "Słupek w UI jest tylko delikatnym wzorcem tempa/gór; ważniejsze: odżywianie, regeneracja, historia cyklu / energia.",
      "Po diagnozie powrót prowadzi specjalista — nie kopiuj presetów z kolana.",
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
    sources: "Van Hooren 2024 (Achilles); Bertelsen — hills/speed × pojemność ścięgna",
    tips: [
      "Ogranicz strome podbiegi i ostre przebieżki na chwilę.",
      "Wracać do gór przez krótsze odcinki, nie od razu powtórki podbiegowe.",
      "Wyższa kadencja bywa łagodniejsza — sprawdź w B.",
    ],
  },
  {
    id: "patellar_t",
    name: "Ból ścięgna rzepki",
    aka: "patellar tendinopathy (pod rzepką)",
    category: "soft",
    where: "Tuż pod rzepką, na ścięgnie — nie „za” rzepką.",
    flares: "Podbiegi, szybkie odcinki, skoki / podbiegi siłowe.",
    site: "patellar",
    evidence: "literature",
    sources: "Wzorce kliniczne + lista ROI (Lopes / Willwacher); nie OpenSim Van Hooren",
    tips: [
      "Zmniejsz szybkie odcinki i strome powtórki podbiegowe.",
      "Patrz na słupek „ścięgno rzepki” (warstwa literatura) oraz kolano PFJ.",
      "Buduj obciążenie stopniowo — ścięgna lubią progresję, nie skoki.",
    ],
  },
  {
    id: "itbs",
    name: "Ból boku kolana (IT band)",
    aka: "ITBS — pasmo biodrowo-piszczelowe",
    category: "soft",
    where: "Zewnętrzna strona kolana, często w tym samym kilometrze.",
    flares: "Zbiegi, szybki wzrost kilometrów, długi krok / niska kadencja.",
    site: "itb",
    evidence: "literature",
    sources: "Wzorce kliniczne ITBS; kadencja ↓ addukcja biodra (Heiderscheit meta) — nie OpenSim",
    tips: [
      "Preset zbieg + wyższa kadencja w B — patrz słupek ITB (literatura).",
      "Skróć zbiegi albo biegnij je częstszym krokiem.",
      "Siła bioder / fizjo bywa ważniejsza niż sama zmiana tempa.",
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
    sources: "Willwacher 2022 — wyższe vertical loading rates przy PF; kadencja jako dźwignia",
    tips: [
      "Podnieś kadencję (krótsze, miększe lądowanie).",
      "Ogranicz bardzo twarde/szybsze treningi na start powrotu.",
      "Słupek „rozcięgno” to wzorzec z literatury, nie pomiar OpenSim.",
    ],
  },
  {
    id: "hamstring_t",
    name: "Ból tyłu uda",
    aka: "tendinopatia / przeciążenie kulszowo-goleniowych",
    category: "soft",
    where: "Tył uda, czasem bliżej pośladka przy przyspieszeniach.",
    flares: "Szybkie odcinki, finisze, nagły powrót do szybkości.",
    site: "hamstring",
    evidence: "literature",
    sources: "Typowy ROI biegaczy (Lopes); tu tylko edukacyjny wskaźnik tempa/kroku",
    tips: [
      "Ogranicz sprinty i ostre finisze, dopóki ból się uspokoi.",
      "Buduj szybkość krótkimi odcinkami, nie od razu pełnymi powtórkami.",
      "To nie jest model OpenSim — traktuj jako orientację treningową.",
    ],
  },
];

export function injuryById(id) {
  return INJURIES.find((x) => x.id === id) || null;
}

export function injuriesForSite(site) {
  return INJURIES.filter((x) => x.site === site);
}

export function boneInjuries() {
  return INJURIES.filter((x) => x.category === "bone");
}
