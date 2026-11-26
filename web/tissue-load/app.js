import {
  MODEL_SITES,
  SOFT_SITES,
  BONE_SITES,
  SITE_META,
  INJURIES,
  REGIONS,
  injuryById,
  injuriesInRegion,
  estimateLiteratureSites,
  loadExtendedModel,
  loadMuscleProxyModel,
  sourceIdsFor,
} from "./injuries.js?v=20261122e";
import {
  LEVER_CITE_IDS,
  assertCitationRegistry,
  citation,
  citePrimary,
  renderCiteLinks,
} from "./citations.js?v=20261119a";
import { fuseRisk, mapPainNow } from "./fused.js?v=20261119a";
import { exercisePackFor } from "./exercises.js?v=20261119a";
import { decodeJumpParam, encodeJumpParam } from "./fit-analysis.js?v=20261126b";
import { initFitImport } from "./fit-import.js?v=20261126b";

/** Fail fast if any site/injury/tip points at a missing citation id. */
function validateAllCitations() {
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
    inj.sources = inj.sourceIds.map((id) => citation(id).short).join(" · ");
  }
}

const ALL_SITES = [...MODEL_SITES, ...SOFT_SITES, ...BONE_SITES];
const STORAGE_KEY = "tissueload.session.v3";
const STORAGE_KEY_LEGACY = "tissueload.you.v2";
const SURFACE_MULT = { soft: 0.92, road: 1.0, track: 1.05 };
const $ = (id) => document.getElementById(id);

let showAllSites = false;
let activeRegion = "knee";
/** 1–3 recent runs entered by the user (Kowalski flow). */
let runs = [
  { key: "r1", title: "Dzisiejszy / ostatni", pace: 5.0, grade: 0, cad: 0, dur: 45 },
];
let heaviestRunKey = "r1";
/** Plain-language reason the heaviest run was selected. */
let lastHeaviestWhy = "";
/** Snapshot for physio export (set each redraw). */
let lastExportCtx = null;
/** Last heaviest vs suggested pair for the tomorrow-workout card / share. */
let lastWorkoutCtx = null;
/** When true, step-5 B sliders are user-owned (not overwritten by auto tips). */
let playManual = false;
let lastSuggestedRun = null;
/** Last recipe payload for copy-to-clipboard / WhatsApp. */
let lastRecipe = null;
/** tip.kind → "take" | "skip"; reset when focus/injury changes. */
let tipChoices = {};
let tipChoiceScope = "";
/** Full tip objects from last recommend() for soft re-paint after Wezmę/Pomijam. */
let lastLeverTips = [];
/** Anatomical map view: anterior | posterior (CC0 anatomapa / gganatogram). */
let bodyMapView = "anterior";
let bodyMapReady = false;
/** Suppress session banner after user dismisses or clears. */
let sessionBannerDismissed = false;
/** Client-side .fit import (null until main() wires it). */
let fitApi = null;
/** Stored .fit run summaries read from the session, restored once fitApi exists. */
let pendingFitStored = null;

/** Map TissueLoad region (+ optional injury) → anatomapa SVG path ids. */
const ANAT_REGION_IDS = {
  anterior: {
    hip: ["hip-left", "hip-right", "thigh-left", "thigh-right"],
    knee: ["knee-left", "knee-right", "thigh-left", "thigh-right"],
    lower: ["lower_leg-left", "lower_leg-right", "ankle-left", "ankle-right", "foot-left", "foot-right", "toe-left", "toe-right"],
  },
  posterior: {
    hip: ["buttocks-left", "buttocks-right", "thigh-left", "thigh-right"],
    knee: ["knee-left", "knee-right", "thigh-left", "thigh-right"],
    lower: ["lower_leg-left", "lower_leg-right", "ankle-left", "ankle-right", "foot-left", "foot-right", "toe-left", "toe-right"],
  },
};

const ANAT_INJURY_FOCUS = {
  pfps: { note: "Podświetlone: kolano i przednia część uda.", focus: ["knee-left", "knee-right"], soft: ["thigh-left", "thigh-right"] },
  patellar_t: { note: "Podświetlone: okolica ścięgna pod rzepką.", focus: ["knee-left", "knee-right"], soft: [] },
  itbs: { note: "Podświetlone: bok kolana i dolna część uda.", focus: ["knee-left", "knee-right"], soft: ["thigh-left", "thigh-right"], preferView: "anterior" },
  rectus_prox: { note: "Podświetlone: przednia część uda przy biodrze.", focus: ["thigh-left", "thigh-right"], soft: ["hip-left", "hip-right"], preferView: "anterior" },
  iliopsoas_t: { note: "Podświetlone: przód biodra (głęboki zginacz).", focus: ["hip-left", "hip-right"], soft: ["thigh-left", "thigh-right"], preferView: "anterior" },
  gtps: { note: "Podświetlone: bok biodra.", focus: ["hip-left", "hip-right"], soft: ["thigh-left", "thigh-right"], preferView: "anterior" },
  hamstring_t: { note: "Podświetlone: tył uda i okolica pod pośladkiem.", focus: ["buttocks-left", "buttocks-right", "thigh-left", "thigh-right"], soft: [], preferView: "posterior" },
  femoral_bsi: { note: "Podświetlone: okolica biodra (podejrzenie złamania zmęczeniowego — tylko orientacja).", focus: ["hip-left", "hip-right"], soft: ["thigh-left", "thigh-right"], preferView: "anterior" },
  mtss: { note: "Podświetlone: wewnętrzna strona goleni.", focus: ["lower_leg-left", "lower_leg-right"], soft: [] },
  tibial_bsi: { note: "Podświetlone: piszczel (podejrzenie złamania zmęczeniowego).", focus: ["lower_leg-left", "lower_leg-right"], soft: [] },
  achilles_t: { note: "Podświetlone: ścięgno Achillesa i dolna część łydki.", focus: ["ankle-left", "ankle-right", "lower_leg-left", "lower_leg-right"], soft: [] },
  plantar_f: { note: "Podświetlone: pięta i łuk stopy.", focus: ["foot-left", "foot-right", "toe-left", "toe-right"], soft: ["ankle-left", "ankle-right"] },
  metatarsal_bsi: { note: "Podświetlone: śródstopie (podejrzenie złamania zmęczeniowego).", focus: ["foot-left", "foot-right", "toe-left", "toe-right"], soft: [] },
};

function anatIdsForRegion(region, view = bodyMapView) {
  return ANAT_REGION_IDS[view]?.[region] || [];
}

function anatRegionFromPathId(pathId) {
  const base = String(pathId || "").replace(/-(left|right)$/, "");
  if (["hip", "buttocks", "thigh"].includes(base)) return "hip";
  if (base === "knee") return "knee";
  if (["lower_leg", "ankle", "foot", "toe"].includes(base)) return "lower";
  return null;
}

function prefSpm() {
  return Number($("prefCad")?.value || 170);
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function paceToMps(paceMinPerKm) {
  return 1000 / (paceMinPerKm * 60);
}

/** 5.95 min/km → "5:57" (how runners read pace). */
function formatPace(paceMinPerKm) {
  const totalSec = Math.round(Number(paceMinPerKm) * 60);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

function poly2(speed, grade, cadSpm) {
  const x0 = speed;
  const x1 = grade;
  const x2 = cadSpm;
  return [1, x0, x1, x2, x0 * x0, x1 * x1, x2 * x2, x0 * x1, x0 * x2, x1 * x2];
}

function estimateHeuristic({ speedMps, gradeDeg, cadenceDeltaPct }) {
  const speed = clamp(speedMps, 2.5, 5.0);
  const grade = clamp(gradeDeg, -8, 8);
  const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
  const sFactor = speed / 3.33;
  const g = grade / 6;
  const cad = clamp(1 - 1.2 * dCad, 0.75, 1.2);
  return {
    pfj: Math.max(0.4, (1 + 0.55 * (sFactor - 1)) * (1 - 0.18 * g) * cad),
    tibia: Math.max(0.4, (1 + 0.25 * (sFactor - 1)) * (1 + 0.22 * g) * cad),
    achilles: Math.max(0.4, (1 + 0.2 * (sFactor - 1)) * (1 + 0.28 * g) * cad),
  };
}

function makeFittedPredictor(model) {
  const coefs = model.coefs;
  const modelPreferred = model.preferred_spm_for_pct || 170;
  const refSpeed = model.ref_speed_mps ?? 3.33;
  const refGrade = model.ref_grade_deg ?? 0;
  const refCad = model.ref_cadence_delta_spm ?? 0;

  const rawLog = (speed, grade, cadSpm) => {
    const phi = poly2(speed, grade, cadSpm);
    const out = {};
    for (const site of ["pfj_rel_cum", "tibia_rel_cum", "achilles_rel_cum"]) {
      const w = coefs[site];
      let s = 0;
      for (let i = 0; i < w.length; i += 1) s += w[i] * phi[i];
      out[site] = s;
    }
    return out;
  };

  return ({ speedMps, gradeDeg, cadenceDeltaPct }) => {
    const speed = clamp(speedMps, 2.5, 5.0);
    const grade = clamp(gradeDeg, -8, 8);
    const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
    // Surrogate was trained with cad_spm = delta_pct * preferred_spm (~170).
    const cadSpm = dCad * modelPreferred;
    const raw = rawLog(speed, grade, cadSpm);
    const ref = rawLog(refSpeed, refGrade, refCad);
    return {
      pfj: Math.max(0.2, Math.exp(raw.pfj_rel_cum - ref.pfj_rel_cum)),
      tibia: Math.max(0.2, Math.exp(raw.tibia_rel_cum - ref.tibia_rel_cum)),
      achilles: Math.max(0.2, Math.exp(raw.achilles_rel_cum - ref.achilles_rel_cum)),
    };
  };
}

function hottest(loads, sites = MODEL_SITES) {
  return sites.reduce((best, s) => (loads[s] > loads[best] ? s : best), sites[0]);
}

function pct(a, b) {
  if (!b) return NaN;
  return (100 * (a - b)) / b;
}

function fmtPct(v) {
  const n = Number.isFinite(v) ? v : 0;
  return `${n >= 0 ? "+" : ""}${n.toFixed(0)}%`;
}

function mergeLoads(modelLoads, litLoads) {
  return { ...modelLoads, ...litLoads };
}

function resolveFocusSite(focusValue, loads) {
  if (focusValue === "any") return hottest(loads, MODEL_SITES);
  const injury = injuryById(focusValue);
  if (injury) return injury.site;
  return focusValue;
}

function evidenceBadge(site, injury) {
  const primary = citePrimary(sourceIdsFor(site, injury));
  if (injury?.evidence === "opensim" || SITE_META[site]?.tier === "opensim") {
    return `<span class="badge opensim" title="Model z badań biomechanicznych">Badania · ${primary}</span>`;
  }
  if (
    injury?.evidence === "do_proxy" ||
    SITE_META[site]?.tier === "do_proxy" ||
    ["patellar", "rectus", "iliopsoas", "glute_med", "itb", "hamstring"].includes(site)
  ) {
    return `<span class="badge do_proxy" title="Szacunek na podstawie sił mięśniowych">Szacunek · ${primary}</span>`;
  }
  if (BONE_SITES.includes(site) || injury?.category === "bone") {
    return `<span class="badge bone" title="Warstwa edukacyjna o złamaniach zmęczeniowych">Kość · ${primary}</span>`;
  }
  return `<span class="badge literature">${primary}</span>`;
}

function renderSourcesLine(site, injury) {
  const ids = sourceIdsFor(site, injury);
  return `<p class="sources-line"><span class="sources-label">Źródła</span> ${renderCiteLinks(ids)}</p>`;
}

function siteWhy(focusSite, kind) {
  const map = {
    cadence: {
      pfj: "krótszy krok zwykle odciąża przód kolana",
      itb: "częstszy krok bywa łagodniejszy przy bólu boku kolana, zwłaszcza na zbiegu",
      glute_med: "krótszy krok mniej „zapada” biodro w bok",
      plantar: "miększe, krótsze lądowanie na łuk stopy",
      metatarsal: "mniej szarpania przodem stopy przy każdym kroku",
      tibia: "niższe tempo lądowania na goleń",
      achilles: "wyższa kadencja zwykle obniża skumulowane obciążenie Achillesa",
      patellar: "mniej gwałtownego obciążenia ścięgna rzepki",
      rectus: "mniej długiego kroku i „high knees” na ostro",
      iliopsoas: "krótszy krok mniej szarpie zginaczem przy szybkości",
      hamstring: "krótszy krok mniej rozciąga przyczep przy przyspieszeniu",
      femoral_neck: "delikatniejszy krok przy podejrzeniu złamania zmęczeniowego: tylko jako orientacja",
      default: "wyższa liczba kroków na minutę zwykle zmniejsza skumulowane obciążenie",
    },
    downhill: {
      pfj: "zbieg mocno podbija obciążenie przodu kolana",
      itb: "zbieg często zaostrza ból boku kolana",
      glute_med: "zbieg mocniej obciąża bok biodra",
      plantar: "hamowanie na zbiegu mocno obciąża łuk",
      metatarsal: "zbieg i twarde hamowanie dokłada śródstopiu",
      tibia: "strome zbiegi podbijają skumulowane obciążenie piszczeli",
      default: "zbieg dokłada tej okolicy",
    },
    uphill: {
      achilles: "podbieg mocno ciągnie Achillesa",
      tibia: "góra dokłada piszczeli",
      patellar: "podbieg i mocne odcinki mocniej obciążają ścięgno rzepki",
      rectus: "góra i wysokie unoszenie kolana mocniej obciążają przednią część uda",
      iliopsoas: "podbieg mocno angażuje głęboki zginacz biodra",
      hamstring: "strome podbiegi mocniej obciążają tył uda pod pośladkiem",
      femoral_neck: "intensywne góry nie są miejscem na eksperymenty przy podejrzeniu złamania zmęczeniowego",
      default: "podbieg dokłada tej okolicy",
    },
    pace: {
      pfj: "szybsze tempo szczególnie podbija skumulowane obciążenie przodu kolana",
      achilles: "szybsze odcinki mocno obciążają ścięgno Achillesa",
      tibia: "wyższa prędkość dokłada goleni na każdym kilometrze",
      patellar: "tempo i skoki mocy drażnią ścięgno rzepki",
      default: "wolniejsze tempo oznacza mniej obciążenia na krok i na cały bieg",
    },
    duration: {
      default: "krótszy bieg oznacza mniejsze obciążenie okolicy w jednej sesji",
    },
    surface: {
      tibia:
        "miększy teren zwykle łagodzi wstrząsy na goleń; dokładne szacunki bywają mieszane",
      plantar: "trawa bywa łagodniejsza dla pięty niż asfalt; dużo twardej tarty bywa problematyczne",
      metatarsal: "miększy teren mniej szarpie przodem stopy niż asfalt albo tarta",
      default: "miększy teren bywa łagodniejszy dla tej okolicy",
    },
    volume: {
      tibia: "kość reaguje najgorzej na skok objętości i ostre treningi naraz",
      metatarsal: "kości śródstopia: najpierw objętość i regeneracja, potem tempo",
      femoral_neck: "przy podejrzeniu złamania zmęczeniowego biodra technika to dodatek; najpierw objętość i diagnostyka",
      pfj: "przy bólu przodu kolana skok kilometrów i tempo naraz często wraca ból mimo „lepszego” kroku",
      achilles: "ścięgno lubi stopniowanie: jedna zmienna naraz (czas, tempo albo góry)",
      default: "skok kilometrów lub ostrych treningów często boli bardziej niż sam sposób biegu",
    },
  };
  return map[kind]?.[focusSite] || map[kind]?.default || "";
}

const BSI_SITES = new Set(["tibia", "metatarsal", "femoral_neck"]);
/** Sites where +cadence has clearer clinical/biomechanical support (Barton + Van Hooren). */
const CADENCE_PRIORITY_SITES = new Set(["pfj", "itb", "glute_med", "tibia", "patellar"]);

/** Which levers matter most for this tissue (Van Hooren 2024 + Barton BJSM + RTR heuristics). */
function leverPriority(focusSite) {
  const table = {
    // Downhill ↑ PFJ; speed ↑ PFJ strongly; cadence ↓ all (Van Hooren)
    pfj: ["downhill", "pace", "cadence", "volume", "duration"],
    itb: ["downhill", "cadence", "pace", "volume", "duration"],
    glute_med: ["downhill", "cadence", "pace", "volume", "duration"],
    // Plantar pressure ↓ on grass; tartan linked to heel pain
    plantar: ["surface", "pace", "volume", "cadence", "downhill", "duration"],
    metatarsal: ["volume", "surface", "pace", "cadence", "downhill", "duration"],
    // Both grades ↑ tibia; soft surface ↓ PTA; volume key for BSI
    tibia: ["volume", "pace", "uphill", "downhill", "surface", "duration", "cadence"],
    // Uphill ↑ Achilles strongly; speed ↑; cadence cumulative mixed (Willy)
    achilles: ["uphill", "pace", "duration", "volume", "cadence"],
    patellar: ["uphill", "pace", "volume", "cadence", "duration"],
    rectus: ["uphill", "pace", "duration", "cadence", "volume"],
    iliopsoas: ["uphill", "pace", "duration", "cadence", "volume"],
    hamstring: ["uphill", "pace", "duration", "volume", "cadence"],
    femoral_neck: ["volume", "pace", "duration", "uphill", "cadence"],
  };
  return table[focusSite] || ["pace", "volume", "cadence", "duration"];
}

/** Dose delta from switching current surface → soft, using SURFACE_MULT. */
function surfaceDoseDelta(surface) {
  const now = SURFACE_MULT[surface] || 1;
  const soft = SURFACE_MULT.soft;
  return ((soft / now) - 1) * 100;
}

function recommend(current, estimateFn, focusSite, you = null) {
  const tips = [];
  const base = prefSpm();
  const easyPace = you?.easyPace ?? Number($("easyPace")?.value || 5.3);
  const easyMps = paceToMps(easyPace);
  const vsEasyPacePct = ((current.speedMps - easyMps) / easyMps) * 100;
  const nearEasy = vsEasyPacePct < 3;
  const priority = leverPriority(focusSite);
  const rankBonus = (kind) => {
    const i = priority.indexOf(kind);
    return i === -1 ? 0 : (priority.length - i) * 0.35;
  };

  const evalLoad = (args) => estimateFn(args)[focusSite];
  const curLoad = current.loads[focusSite];
  const isBsi = BSI_SITES.has(focusSite);

  // 1) Cadence — Barton: +5–10% gradual; Van Hooren: +~10 spm ↓ cumulative.
  // Gate near-easy / Achilles so technique doesn't crowd out volume/pace (Karolina samey tips).
  const cadNow = Number(current.cadSpm) || 0;
  const cadBump =
    cadNow < 4 ? 8 : cadNow < 7 ? 10 : 12; // ~5–7% of 170 spm
  const nextCad = Math.min(14, cadBump);
  const cadRoiFloor = focusSite === "achilles" ? -3.5 : -1.5;
  // Near-easy: only if cadence is clearly low (avoids Karolina “same tip” on mild runs).
  const wantCadence =
    cadNow < 10 &&
    focusSite !== "femoral_neck" &&
    !(focusSite === "achilles" && cadNow >= 4) &&
    (cadNow < 4 ||
      !nearEasy ||
      current.gradeDeg < -1.5 ||
      (CADENCE_PRIORITY_SITES.has(focusSite) && vsEasyPacePct > 8));
  if (wantCadence) {
    const loads = evalLoad({
      speedMps: current.speedMps,
      gradeDeg: current.gradeDeg,
      cadenceDeltaPct: nextCad / base,
    });
    const delta = pct(loads, curLoad);
    if (delta < cadRoiFloor) {
      const absSpm = Math.round(base + nextCad);
      const pctBump = Math.round((nextCad / base) * 100);
      tips.push({
        kind: "cadence",
        text: `Podnieś kadencję o +${nextCad} (~${pctBump}%, do ~${absSpm}/min)`,
        why: siteWhy(focusSite, "cadence"),
        delta: delta - rankBonus("cadence"),
        rawDelta: delta,
        apply: (s) => ({ ...s, cad: nextCad }),
      });
    }
  }

  // 2) Downhill — Van Hooren: ↑ PFJ + tibia; ↓ Achilles (so Achilles not listed)
  const downhillSites = ["pfj", "itb", "glute_med", "plantar", "metatarsal", "tibia"];
  if (downhillSites.includes(focusSite) && current.gradeDeg < -0.5) {
    const loads = evalLoad({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: cadNow / base,
    });
    const delta = pct(loads, curLoad);
    if (delta < -1) {
      tips.push({
        kind: "downhill",
        text:
          focusSite === "pfj" || focusSite === "itb"
            ? "Ogranicz zbieg: celuj w płaskie lub łagodne 0°"
            : "Wybierz bardziej płaską trasę (mniej zbiegu)",
        why: siteWhy(focusSite, "downhill"),
        delta: delta - rankBonus("downhill"),
        rawDelta: delta,
        apply: (s) => ({ ...s, grade: 0 }),
      });
    }
  }

  // 3) Uphill — Van Hooren: ↑ Achilles + tibia; ↓ PFJ (PFJ not listed)
  const uphillSites = [
    "achilles",
    "tibia",
    "patellar",
    "rectus",
    "iliopsoas",
    "hamstring",
    "femoral_neck",
  ];
  if (uphillSites.includes(focusSite) && current.gradeDeg > 0.5) {
    const loads = evalLoad({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: cadNow / base,
    });
    const delta = pct(loads, curLoad);
    if (delta < -1) {
      tips.push({
        kind: "uphill",
        text:
          focusSite === "achilles" || focusSite === "patellar"
            ? "Ogranicz strome podbiegi i ostre powtórki pod górę"
            : "Spłaszcz trasę: mniej podbiegów (cel ~0°)",
        why: siteWhy(focusSite, "uphill"),
        delta: delta - rankBonus("uphill"),
        rawDelta: delta,
        apply: (s) => ({ ...s, grade: 0 }),
      });
    }
  }

  // 4) Pace vs easy — speed ↑ cumulative PFJ/Achilles (Van Hooren / Sportsmith)
  if (vsEasyPacePct > 4) {
    const targetMps = Math.max(easyMps, current.speedMps - 0.35);
    if (targetMps < current.speedMps - 0.05) {
      const loads = evalLoad({
        speedMps: targetMps,
        gradeDeg: current.gradeDeg,
        cadenceDeltaPct: cadNow / base,
      });
      const delta = pct(loads, curLoad);
      if (delta < -1.5) {
        const paceMin = 1000 / (targetMps * 60);
        const atEasy = Math.abs(targetMps - easyMps) < 0.08;
        tips.push({
          kind: "pace",
          text: atEasy
            ? `Wróć bliżej easy (~${formatPace(paceMin)} /km)`
            : `Zwolnij do ~${formatPace(paceMin)} /km (Twój easy: ${formatPace(easyPace)})`,
          why: siteWhy(focusSite, "pace"),
          delta: delta - rankBonus("pace"),
          rawDelta: delta,
          apply: (s) => ({ ...s, pace: Number(paceMin.toFixed(2)) }),
        });
      }
    }
  }

  // 5) Duration — session spikes ≥10% distance raise risk (Aspetar / Nielsen); BSI stricter
  const durFloor = isBsi ? 45 : 55;
  if (current.dur >= durFloor) {
    const cut = current.dur >= 90 ? 20 : current.dur >= 70 ? 15 : 10;
    const nextDur = Math.max(isBsi ? 30 : 35, current.dur - cut);
    const doseDelta = (nextDur / current.dur - 1) * 100;
    if (doseDelta < -1) {
      tips.push({
        kind: "duration",
        text: isBsi
          ? `Skróć sesję do ~${nextDur} min (najpierw objętość, potem tempo)`
          : `Skróć bieg do ~${nextDur} min`,
        why: siteWhy(focusSite, "duration"),
        delta: doseDelta - rankBonus("duration"),
        rawDelta: doseDelta,
        apply: (s) => ({ ...s, dur: nextDur }),
      });
    }
  }

  // 6) Surface — dose from SURFACE_MULT; PTA meta supports soft for tibia; tartan→heel pain
  const surface = you?.surface || $("surface")?.value;
  if ((surface === "road" || surface === "track") && ["tibia", "plantar", "metatarsal"].includes(focusSite)) {
    const raw = surfaceDoseDelta(surface);
    if (raw < -1) {
      const trackPlantar = surface === "track" && focusSite === "plantar";
      tips.push({
        kind: "surface",
        text: trackPlantar
          ? "Ogranicz tartę: przenieś większość km na las / miękką ścieżkę"
          : "Przenieś 1–2 biegi na miększy teren (las / ścieżka)",
        why: siteWhy(focusSite, "surface"),
        delta: raw - rankBonus("surface"),
        rawDelta: raw,
        citeIds: trackPlantar
          ? ["takahashi2016", "tessutti2012", "mitchell2023"]
          : LEVER_CITE_IDS.surface,
        apply: null,
      });
    }
  }

  // 7) Weekly volume / hard sessions — RTR: one variable at a time; BSI volume-first
  if (you) {
    if (you.kmWeek === "up_40" || you.kmWeek === "up_20_40") {
      const raw = you.kmWeek === "up_40" ? (isBsi ? -12 : -9) : isBsi ? -8 : -6;
      tips.push({
        kind: "volume",
        text:
          you.kmWeek === "up_40"
            ? isBsi
              ? "Wróć do ~70% normy km na 7–14 dni; bez ostrych i bez nowych gór"
              : "Wstrzymaj skok km: wróć bliżej swojej normy na 7–10 dni"
            : isBsi
              ? "Przy +20–40% km: tylko easy, płasko; nie dokładaj tempa ani dystansu naraz"
              : "Zmieniaj jedną rzecz: albo mniej km, albo mniej tempa — nie oba naraz",
        why: siteWhy(focusSite, "volume"),
        delta: raw - rankBonus("volume"),
        rawDelta: raw,
        apply: null,
      });
    } else if (you.kmWeek === "up_10_20" && isBsi) {
      tips.push({
        kind: "volume",
        text: "Lekki wzrost km OK, ale trzymaj tempo przy easy i unikaj ostrych podbiegów",
        why: siteWhy(focusSite, "volume"),
        delta: -4 - rankBonus("volume"),
        rawDelta: -4,
        apply: null,
      });
    } else if (you.hard14 >= 3) {
      tips.push({
        kind: "volume",
        text: isBsi
          ? "Wytnij wszystkie ostre na 7–10 dni; zostaw krótkie easy"
          : "Wytnij 1 ostry trening w najbliższych 7–10 dniach (zostaw easy)",
        why: siteWhy(focusSite, "volume"),
        delta: (isBsi ? -7 : -5.5) - rankBonus("volume"),
        rawDelta: isBsi ? -7 : -5.5,
        apply: null,
      });
    }
  }

  // 8) Single-session jump (Frandsen 2025), only when a .fit import or shared link carries one.
  const jump = fitApi?.getJump?.() ?? null;
  if (jump) {
    const km = (v) => v.toFixed(1).replace(".", ",");
    const hrr = { small: "1,6", moderate: "1,5", large: "2,3" }[jump.band] || "1,6";
    tips.push({
      kind: "jump",
      text: `Nie wydłużaj dalej: zostań przy ok. ${km(jump.refKm)} km, potem dokładaj maks. 10% naraz`,
      why: `Ostatni długi bieg (${km(jump.distKm)} km) był o ${jump.pct}% dłuższy niż Twój najdłuższy z poprzednich 30 dni (${km(jump.refKm)} km). W badaniu Frandsen 2025 pojedyncze sesje dłuższe o ponad 10% łączyły się z około ${hrr} raza wyższym tempem urazów przeciążeniowych.`,
      delta: -100,
      rawDelta: -100,
      noRelief: true,
      apply: null,
    });
  }

  tips.sort((a, b) => a.delta - b.delta);
  const seen = new Set();
  const unique = [];
  for (const t of tips) {
    if (t.rawDelta >= -1 && t.kind !== "volume" && t.kind !== "surface" && t.kind !== "jump") continue;
    if (seen.has(t.kind)) continue;
    seen.add(t.kind);
    const citeIds = t.citeIds || LEVER_CITE_IDS[t.kind];
    if (!citeIds?.length) {
      throw new Error(`Tip kind "${t.kind}" has no citeIds`);
    }
    unique.push({ ...t, citeIds });
    if (unique.length >= 3) break;
  }
  return unique;
}

function readYou() {
  return {
    easyPace: Number($("easyPace").value),
    prefCad: prefSpm(),
    massKg: Number($("massKg").value),
    surface: $("surface").value,
    durA: Number($("durA").value),
    durB: Number($("durB").value),
    kmWeek: $("kmWeek").value,
    painNow: $("painNow").value,
    painSince: $("painSince")?.value || "none",
    nightPain: $("nightPain")?.value || "no",
    hard14: Number($("hard14").value),
    strength14: Number($("strength14").value),
    sleepBand: $("sleepBand").value,
    restDays: Number($("restDays").value),
  };
}

function applyYouFields(y) {
  if (!y || typeof y !== "object") return;
  if (y.easyPace) $("easyPace").value = y.easyPace;
  if (y.prefCad) $("prefCad").value = y.prefCad;
  if (y.massKg) $("massKg").value = y.massKg;
  if (y.surface) $("surface").value = y.surface;
  if (y.durA) $("durA").value = y.durA;
  if (y.durB) $("durB").value = y.durB;
  if (y.kmWeek) $("kmWeek").value = y.kmWeek;
  if (y.painNow) $("painNow").value = y.painNow;
  if (y.painSince && $("painSince")) $("painSince").value = y.painSince;
  if (y.nightPain && $("nightPain")) $("nightPain").value = y.nightPain;
  if (y.hard14 != null) $("hard14").value = y.hard14;
  if (y.strength14 != null) $("strength14").value = y.strength14;
  if (y.sleepBand) $("sleepBand").value = y.sleepBand;
  if (y.restDays != null) $("restDays").value = y.restDays;
}

function sanitizeRuns(rawRuns) {
  if (!Array.isArray(rawRuns) || !rawRuns.length) return null;
  const next = rawRuns.slice(0, 3).map((r, i) => ({
    key: `r${i + 1}`,
    title:
      typeof r?.title === "string" && r.title.trim()
        ? r.title.trim().slice(0, 48)
        : i === 0
          ? "Dzisiejszy / ostatni"
          : `Bieg ${i + 1}`,
    pace: Number.isFinite(Number(r?.pace)) ? clamp(Number(r.pace), 3.3, 7.0) : 5.0,
    grade: Number.isFinite(Number(r?.grade)) ? clamp(Number(r.grade), -6, 6) : 0,
    cad: Number.isFinite(Number(r?.cad)) ? clamp(Number(r.cad), -10, 15) : 0,
    dur: Number.isFinite(Number(r?.dur)) ? clamp(Number(r.dur), 20, 150) : 45,
  }));
  return next.length ? next : null;
}

function saveSession() {
  try {
    const payload = {
      version: 3,
      savedAt: Date.now(),
      you: readYou(),
      focus: $("focus")?.value || "",
      runs,
      tipChoices,
      tipChoiceScope,
      bodyMapView,
      activeRegion,
      fit: fitApi?.getStored?.() || null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

/** @deprecated name kept as alias — redraw still calls saveYou() */
function saveYou() {
  saveSession();
}

/**
 * Load v3 session or legacy you-only blob.
 * @returns {{ restored: boolean, fromLegacy: boolean, savedAt: number|null }}
 */
function loadSession() {
  try {
    const v3raw = localStorage.getItem(STORAGE_KEY);
    if (v3raw) {
      const data = JSON.parse(v3raw);
      applyYouFields(data.you);
      if (data.focus && injuryById(data.focus)) $("focus").value = data.focus;
      const nextRuns = sanitizeRuns(data.runs);
      if (nextRuns) {
        runs = nextRuns;
        heaviestRunKey = runs[0].key;
      }
      if (Array.isArray(data.fit) && data.fit.length) pendingFitStored = data.fit;
      if (data.tipChoices && typeof data.tipChoices === "object") {
        tipChoices = { ...data.tipChoices };
      }
      if (typeof data.tipChoiceScope === "string") tipChoiceScope = data.tipChoiceScope;
      if (data.bodyMapView === "posterior" || data.bodyMapView === "anterior") {
        bodyMapView = data.bodyMapView;
      }
      if (data.activeRegion && REGIONS.some((r) => r.id === data.activeRegion)) {
        activeRegion = data.activeRegion;
      }
      return {
        restored: true,
        fromLegacy: false,
        savedAt: Number(data.savedAt) || null,
      };
    }
    const legacy =
      localStorage.getItem(STORAGE_KEY_LEGACY) || localStorage.getItem("tissueload.you.v1");
    if (!legacy) return { restored: false, fromLegacy: false, savedAt: null };
    applyYouFields(JSON.parse(legacy));
    return { restored: true, fromLegacy: true, savedAt: null };
  } catch {
    return { restored: false, fromLegacy: false, savedAt: null };
  }
}

function loadYou() {
  return loadSession();
}

function clearSessionStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY_LEGACY);
    localStorage.removeItem("tissueload.you.v1");
  } catch {
    /* ignore */
  }
}

function formatSessionAge(savedAt) {
  if (!savedAt) return "";
  const mins = Math.round((Date.now() - savedAt) / 60000);
  if (mins < 2) return "przed chwilą";
  if (mins < 60) return `${mins} min temu`;
  const hours = Math.round(mins / 60);
  if (hours < 36) return `${hours} godz. temu`;
  const days = Math.round(hours / 24);
  return `${days} dni temu`;
}

function showSessionBanner(meta) {
  const banner = $("sessionBanner");
  const text = $("sessionBannerText");
  if (!banner || !text || sessionBannerDismissed) return;
  const age = formatSessionAge(meta.savedAt);
  text.textContent = meta.fromLegacy
    ? "Przywrócono Twoje spokojne tempo i ustawienia z poprzedniej wizyty."
    : age
      ? `Przywrócono poprzednią sesję (${age}): ból, biegi i oznaczone zmiany.`
      : "Przywrócono poprzednią sesję: ból, biegi i oznaczone zmiany.";
  banner.hidden = false;
}

function hideSessionBanner() {
  const banner = $("sessionBanner");
  if (banner) banner.hidden = true;
  sessionBannerDismissed = true;
}

function resetToDefaults() {
  clearSessionStorage();
  fitApi?.clear();
  pendingFitStored = null;
  tipChoices = {};
  tipChoiceScope = "";
  playManual = false;
  lastRecipe = null;
  lastExportCtx = null;
  lastHeaviestWhy = "";
  lastSuggestedRun = null;
  bodyMapView = "anterior";
  activeRegion = "knee";
  runs = [{ key: "r1", title: "Dzisiejszy / ostatni", pace: 5.0, grade: 0, cad: 0, dur: 45 }];
  heaviestRunKey = "r1";
  lastRunsStructure = "";
  if ($("focus")) $("focus").value = "pfps";
  if ($("easyPace")) $("easyPace").value = "5.2";
  if ($("prefCad")) $("prefCad").value = "170";
  if ($("massKg")) $("massKg").value = "70";
  if ($("surface")) $("surface").value = "road";
  if ($("kmWeek")) $("kmWeek").value = "similar";
  if ($("painNow")) $("painNow").value = "none";
  if ($("painSince")) $("painSince").value = "none";
  if ($("nightPain")) $("nightPain").value = "no";
  if ($("hard14")) $("hard14").value = "1";
  if ($("strength14")) $("strength14").value = "1";
  if ($("sleepBand")) $("sleepBand").value = "7_8";
  if ($("restDays")) $("restDays").value = "2";
}

function applyExampleScenario() {
  hideSessionBanner();
  fitApi?.clear();
  tipChoices = {};
  tipChoiceScope = "";
  playManual = false;
  lastRecipe = null;
  activeRegion = "knee";
  bodyMapView = "anterior";
  if ($("focus")) $("focus").value = "pfps";
  if ($("easyPace")) $("easyPace").value = "5.3";
  if ($("prefCad")) $("prefCad").value = "168";
  if ($("massKg")) $("massKg").value = "72";
  if ($("surface")) $("surface").value = "road";
  if ($("kmWeek")) $("kmWeek").value = "up_10_20";
  if ($("painNow")) $("painNow").value = "during";
  if ($("painSince")) $("painSince").value = "1_4w";
  if ($("nightPain")) $("nightPain").value = "no";
  if ($("hard14")) $("hard14").value = "2";
  if ($("strength14")) $("strength14").value = "0";
  if ($("sleepBand")) $("sleepBand").value = "6_7";
  if ($("restDays")) $("restDays").value = "1";
  runs = [
    {
      key: "r1",
      title: "Wczorajszy zbieg",
      pace: 4.7,
      grade: -2.5,
      cad: -2,
      dur: 48,
    },
    {
      key: "r2",
      title: "Spokojny w tygodniu",
      pace: 5.4,
      grade: 0,
      cad: 0,
      dur: 40,
    },
  ];
  heaviestRunKey = "r1";
  lastRunsStructure = "";
}

function explainHeaviestRun(run, you) {
  if (!run || !you) return "Wybrany jako najmocniejszy spośród wpisanych biegów.";
  const bits = [];
  if (run.pace <= you.easyPace - 0.2) {
    bits.push(`szybsze tempo (${formatPace(run.pace)} vs spokojne ${formatPace(you.easyPace)})`);
  }
  if (run.grade <= -1.5) bits.push(`zbieg ${Number(run.grade).toFixed(1)}°`);
  else if (run.grade >= 1.5) bits.push(`podbieg ${Number(run.grade).toFixed(1)}°`);
  if (run.dur >= 70) bits.push(`dłuższy czas (${run.dur} min)`);
  if (run.cad <= -3) bits.push("niższa kadencja niż zwykle");
  if (!bits.length) {
    return "Najwyższe oszacowane obciążenie spośród wpisanych biegów (przy tej okolicy).";
  }
  return `Dlaczego ten: ${bits.join(", ")}.`;
}

function readScenario(prefix) {
  const pace = Number($(prefix === "A" ? "paceA" : "paceB").value);
  const grade = Number($(prefix === "A" ? "gradeA" : "gradeB").value);
  const cadSpm = Number($(prefix === "A" ? "cadA" : "cadB").value);
  const base = prefSpm();
  return {
    pace,
    gradeDeg: grade,
    cadSpm,
    speedMps: paceToMps(pace),
    cadenceDeltaPct: cadSpm / base,
  };
}

function normalizeToPersonal(loads, refLoads) {
  const out = {};
  for (const site of ALL_SITES) {
    const ref = refLoads[site] || 1;
    out[site] = loads[site] / ref;
  }
  return out;
}

function sessionDose(relLoad, durationMin, massKg, surface) {
  const surf = SURFACE_MULT[surface] || 1;
  return relLoad * (durationMin / 45) * (massKg / 70) * surf;
}

function syncLabels() {
  const you = readYou();
  $("easyPaceVal").textContent = formatPace(you.easyPace);
  $("prefCadVal").textContent = String(you.prefCad);
  $("massVal").textContent = String(you.massKg);
  if ($("hardVal")) $("hardVal").textContent = String(you.hard14);
  if ($("strengthVal")) $("strengthVal").textContent = String(you.strength14);
  if ($("restVal")) $("restVal").textContent = String(you.restDays);
  for (const run of runs) {
    const paceEl = $(`paceVal-${run.key}`);
    const gradeEl = $(`gradeVal-${run.key}`);
    const cadEl = $(`cadVal-${run.key}`);
    const durEl = $(`durVal-${run.key}`);
    if (paceEl) paceEl.textContent = formatPace(run.pace);
    if (gradeEl) gradeEl.textContent = `${Number(run.grade).toFixed(1)}°`;
    if (cadEl) {
      const n = Number(run.cad);
      cadEl.textContent = `${you.prefCad + n}/min (${n >= 0 ? "+" : ""}${n})`;
    }
    if (durEl) durEl.textContent = String(run.dur);
  }
}

function statusFromVsEasy(vsEasy) {
  if (vsEasy > 12) return { key: "heavy", label: "Wyraźnie ciężej niż spokojny bieg" };
  if (vsEasy > 5) return { key: "watch", label: "Trochę powyżej spokojnego tempa" };
  if (vsEasy < -5) return { key: "ok", label: "Lżej lub blisko spokojnego tempa" };
  return { key: "ok", label: "Blisko Twojego spokojnego tempa" };
}

/** Natural Polish: „dla przodu kolana”, not „dla kolano (przód)”. */
function siteFor(site) {
  return SITE_META[site]?.for || "tej okolicy";
}

function siteAcc(site) {
  return SITE_META[site]?.acc || SITE_META[site]?.label || "tę okolicę";
}

function renderSnapshot({ focusSite, injury, vsEasy, vsSuggest, tipsCount }) {
  const el = $("snapshot");
  if (!el) return;
  const status = statusFromVsEasy(vsEasy);
  const injuryName = injury?.short || injury?.name || SITE_META[focusSite]?.label || "okolica";
  let headline;
  if (vsEasy > 8) {
    headline = `Twój bieg mocniej obciążał ${siteAcc(focusSite)} niż spokojny bieg`;
  } else if (vsEasy < -5) {
    headline = `Twój bieg był lżejszy niż spokojne tempo dla ${siteFor(focusSite)}`;
  } else {
    headline = `Twój bieg był blisko spokojnego tempa dla ${siteFor(focusSite)}`;
  }
  const takenCount = Object.values(tipChoices).filter((c) => c === "take").length;
  let next;
  if (tipsCount > 0) {
    if (takenCount > 0) {
      next = `W wiadomości zaznaczyłeś ${takenCount === 1 ? "1 zmianę" : tipCountLabel(takenCount)}. Trening na jutro jest poniżej — wyślij go sobie na telefon.`;
    } else if (vsSuggest < -3) {
      next = `Niżej masz gotowy trening na jutro. Po zmianach ta okolica wychodzi około ${Math.abs(vsSuggest).toFixed(0)}% lżej niż Twój najmocniejszy bieg.`;
    } else {
      next = `Niżej masz gotowy trening na jutro (tempo, teren, kroki, czas). Wyślij go sobie — nie musisz nic kopiować ręcznie.`;
    }
  } else {
    next = `Trzymaj podobnie jak spokojny bieg i uważaj na skok kilometrów w tygodniu.`;
  }
  el.className = `snapshot status-${status.key}`;
  el.innerHTML = `
    <p class="snapshot-kicker">${status.label}</p>
    <h3>${headline}</h3>
    <p>${next}</p>
    <div class="snapshot-meta">
      <span class="snapshot-chip">${injuryName}</span>
      <span class="snapshot-chip">względem easy ${fmtPct(vsEasy)}</span>
      <span class="snapshot-chip">po zmianach ${fmtPct(vsSuggest)}</span>
      ${takenCount ? `<span class="snapshot-chip">w planie ${takenCount}</span>` : ""}
    </div>`;
}

function renderLoadMeter(vsEasy) {
  const el = $("loadMeter");
  if (!el) return;
  // Map roughly -20%..+40% onto 8%..92% of the bar
  const pos = clamp(((vsEasy + 20) / 60) * 100, 8, 92);
  el.innerHTML = `
    <div class="load-meter-labels"><span>Lżej niż spokojny bieg</span><span>Ciężej niż spokojny bieg</span></div>
    <div class="load-meter-scale" role="img" aria-label="Obciążenie względem easy: ${fmtPct(vsEasy)}">
      <span class="load-meter-mark" style="left:${pos}%"></span>
    </div>
    <div class="load-meter-labels"><span>easy = 1,0</span><span>Twój bieg ${fmtPct(vsEasy)}</span></div>`;
}

function renderPhysioCallout({ vsEasy, you, injury }) {
  const el = $("physioCallout");
  if (!el) return;
  const bone = injury?.category === "bone";
  const night = you.nightPain === "yes";
  const long = you.painSince === "gt3m" || you.painSince === "1_3m";
  const painDuring = you.painNow === "during";
  const show = bone || night || painDuring || (long && you.painNow !== "none");
  if (!show) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  el.hidden = false;
  if (bone) {
    el.innerHTML = `<strong>Warto skonsultować</strong><span> Przy podejrzeniu złamania zmęczeniowego to tylko orientacja. Najpierw diagnostyka u specjalisty.</span>`;
  } else if (night) {
    el.innerHTML = `<strong>Ból w nocy albo w spoczynku</strong><span> To czerwona flaga. Najpierw fizjoterapeuta lub lekarz. Plan niżej nie zastępuje wizyty.</span>`;
  } else if (painDuring) {
    el.innerHTML = `<strong>Ból w trakcie biegu</strong><span> Plan niżej może odciążyć okolicę, ale przy bólu podczas treningu rozważ fizjoterapię zamiast dokładać kolejne kilometry.</span>`;
  } else {
    el.innerHTML = `<strong>Objawy trwają dłużej</strong><span> Przy bólu od tygodni albo miesięcy warto pokazać wynik fizjoterapeucie. Poniżej możesz skopiować krótką notatkę.</span>`;
  }
}

function renderDeltaBoard({ focusSite, easyLoad, todayLoad, suggestLoad, doseToday, doseSuggest }) {
  const vsEasy = pct(todayLoad, easyLoad);
  const vsSuggest = pct(suggestLoad, todayLoad);
  const easyClass = Math.abs(vsEasy) < 3 ? "flat" : vsEasy < 0 ? "down" : "up";
  const sugClass = Math.abs(vsSuggest) < 3 ? "flat" : vsSuggest < 0 ? "down" : "up";
  $("deltaBoard").innerHTML = `
    <div class="delta-col">
      <span class="delta-label">Spokojny bieg</span>
      <strong>${easyLoad.toFixed(2)}</strong>
      <small>Twoje easy = 1,0</small>
    </div>
    <div class="delta-mid ${easyClass}">
      <span>${fmtPct(vsEasy)}</span>
      <small>najmocniejszy wpisany względem easy</small>
    </div>
    <div class="delta-col">
      <span class="delta-label">Twój bieg</span>
      <strong>${todayLoad.toFixed(2)}</strong>
      <small>${SITE_META[focusSite]?.label || "okolica"}</small>
    </div>
    <div class="delta-dose ${sugClass}">
      <span>Po poprawkach ${suggestLoad.toFixed(2)} · ${fmtPct(vsSuggest)}</span>
      <small>sesja: ${doseToday.toFixed(2)} → ${doseSuggest.toFixed(2)} (tempo × czas × masa)</small>
    </div>`;
}

function buildFusedArgs(you, scenario, relLoad, focusSite) {
  const pain = mapPainNow(you.painNow);
  return {
    relLoad,
    focusSite,
    cadenceDeltaPct: scenario.cadenceDeltaPct,
    gradeDeg: scenario.gradeDeg,
    kmWeek: you.kmWeek,
    hardSessions14d: you.hard14,
    painDays: pain.painDays,
    trainingImpact: pain.impact,
    strengthSessions14d: you.strength14,
    sleepBand: you.sleepBand,
    restDaysPerWeek: you.restDays,
  };
}

function renderFusedBoard({ fusedA, fusedB, focusSite }) {
  const board = $("fusedBoard");
  if (!board) return;
  const d = fusedB.score0_100 - fusedA.score0_100;
  const dClass = Math.abs(d) < 3 ? "flat" : d < 0 ? "down" : "up";
  const cA = fusedA.components;
  const cB = fusedB.components;
  const reasons = [...new Set([...fusedA.reasons, ...fusedB.reasons])].slice(0, 4);
  const actions = fusedB.actions.slice(0, 3);
  board.innerHTML = `
    <div class="fused-head">
      <h3>Kontekst tygodnia (orientacyjnie)</h3>
      <span class="badge fuse">bieg × km/ostre × ból × regeneracja</span>
    </div>
    <div class="fused-scores">
      <div class="fused-col level-${fusedA.level}">
        <span class="delta-label">Twój bieg</span>
        <strong>${fusedA.score0_100}</strong>
        <small>${fusedA.levelLabel}</small>
      </div>
      <div class="delta-mid ${dClass}">
        <span>${d >= 0 ? "+" : ""}${d}</span>
        <small>punkty</small>
      </div>
      <div class="fused-col level-${fusedB.level}">
        <span class="delta-label">Po sugestiach</span>
        <strong>${fusedB.score0_100}</strong>
        <small>${fusedB.levelLabel}</small>
      </div>
    </div>
    <div class="fused-components" aria-label="Składowe">
      <div><span>Tkanka (${SITE_META[focusSite]?.label || focusSite})</span><em>${cA.tissue_0_35} → ${cB.tissue_0_35}</em></div>
      <div><span>Objętość i ostre treningi</span><em>${cA.load_0_40}</em></div>
      <div><span>Ból / dolegliwości</span><em>${cA.symptoms_0_35}</em></div>
      <div><span>Bufor (siła, sen, odpoczynek)</span><em>${cA.capacity_adj >= 0 ? "+" : ""}${cA.capacity_adj}</em></div>
    </div>
    <div class="fused-lists">
      <div>
        <p class="fused-kicker">Dlaczego</p>
        <ul>${reasons.map((r) => `<li>${r}</li>`).join("")}</ul>
      </div>
      <div>
        <p class="fused-kicker">Na tydzień</p>
        <ul>${actions.map((a) => `<li>${a}</li>`).join("")}</ul>
      </div>
    </div>
    <p class="fused-note">${fusedB.disclaimer}</p>`;
}

function renderReality({ you, injury }) {
  const box = $("realityBox");
  const bits = [];
  if (you.kmWeek === "up_40") bits.push("Ten tydzień mocno powyżej normy km, więc indeks obciążenia jest wyżej.");
  else if (you.kmWeek === "up_20_40") bits.push("Km +20–40%: objętość waży mocniej niż sam słupek techniki.");
  else if (you.kmWeek === "up_10_20") bits.push("Lekki wzrost km: unikaj dokładania tempa i czasu naraz.");
  if (you.nightPain === "yes") bits.push("Ból w nocy albo w spoczynku: najpierw fizjoterapeuta lub lekarz.");
  if (you.painNow === "during") bits.push("Ból w trakcie biegu mocno podnosi wagę objawów w szacunku tygodnia.");
  else if (you.painNow === "after") bits.push("Ból po biegu: nie dokładaj dawki tydzień do tygodnia.");
  else if (you.painNow === "warmup") bits.push("Ból na rozgrzewce: i tak pilnuj skoku dawki.");
  if (you.painSince === "gt3m" || you.painSince === "1_3m") bits.push("Dłuższy czas trwania objawów: pokaż wynik fizjoterapeucie.");
  if (you.hard14 >= 3) {
    bits.push("Dużo ostrych treningów w 2 tyg.: sama zmiana kroku tego nie „kasuje”.");
  }
  if (you.strength14 === 0) {
    bits.push("Bez ćwiczeń siłowych organizm ma mniejszy bufor na obciążenie.");
  }
  if (injury?.category === "bone" && you.painNow !== "none") {
    bits.push("Przy podejrzeniu złamania zmęczeniowego liczby poniżej są tylko orientacją.");
  }
  if (!bits.length) {
    box.innerHTML = `<p class="reality-note">Kontekst tygodnia spokojny. Różnica indeksu wynika głównie z tego, jak wyglądał Twój bieg względem sugestii.</p>`;
    return;
  }
  box.innerHTML = `<ul>${bits.map((b) => `<li>${b}</li>`).join("")}</ul>`;
}

function appendBarRow(parent, site, aLoads, bLoads, maxVal, focused) {
  const meta = SITE_META[site];
  const row = document.createElement("div");
  row.className = `bar-row${focused ? " focused" : ""}`;
  const label = document.createElement("div");
  label.className = "bar-label";
  label.innerHTML = `<strong style="color:${meta.color}">${meta.label}</strong><small>${meta.hint}</small>`;
  const body = document.createElement("div");
  const track = document.createElement("div");
  track.className = "bar-track";
  const fillA = document.createElement("div");
  fillA.className = "bar-fill a";
  fillA.style.background = meta.color;
  const fillB = document.createElement("div");
  fillB.className = "bar-fill b";
  fillB.style.background = meta.color;
  track.append(fillA, fillB);
  const info = document.createElement("div");
  info.className = "bar-meta";
  const d = pct(bLoads[site], aLoads[site]);
  const sense = Math.abs(d) < 3 ? "prawie to samo" : d < 0 ? "lżej po sugestiach" : "ciężej";
  info.innerHTML = `<span>Twój bieg ${aLoads[site].toFixed(2)} · po sugestiach ${bLoads[site].toFixed(2)}</span><span>${fmtPct(d)} · ${sense}</span>`;
  body.append(track, info);
  row.append(label, body);
  parent.append(row);
  requestAnimationFrame(() => {
    fillA.style.width = `${(100 * aLoads[site]) / maxVal}%`;
    fillB.style.width = `${(100 * bLoads[site]) / maxVal}%`;
  });
}

function renderBars(aLoads, bLoads, focusSite) {
  const root = $("bars");
  root.innerHTML = "";
  const primary = document.createElement("div");
  primary.className = "bar-group primary";
  primary.innerHTML = `<div class="bar-group-head"><h3>Obciążenie okolicy</h3>${evidenceBadge(focusSite)}</div>
    <p class="bar-key"><i class="key-a"></i> Twój bieg · <i class="key-b"></i> po sugestiach</p>`;
  const maxFocus = Math.max(aLoads[focusSite], bLoads[focusSite], 1.2);
  appendBarRow(primary, focusSite, aLoads, bLoads, maxFocus, true);
  root.append(primary);

  if (!showAllSites) return;

  const rest = ALL_SITES.filter((s) => s !== focusSite);
  const maxVal = Math.max(...rest.flatMap((s) => [aLoads[s], bLoads[s]]), 1.2);
  const other = document.createElement("div");
  other.className = "bar-group";
  other.innerHTML = `<div class="bar-group-head"><h3>Pozostałe okolice</h3><span class="badge literature">kontekst</span></div>`;
  for (const site of rest) appendBarRow(other, site, aLoads, bLoads, maxVal, false);
  root.append(other);
}

function renderFocusCard(injury, focusSite) {
  const card = $("focusCard");
  const meta = SITE_META[focusSite];
  if (!injury) {
    card.innerHTML = `
      <p class="focus-kicker">Okolica</p>
      <h3>${meta.label} ${evidenceBadge(focusSite)}</h3>
      ${renderSourcesLine(focusSite)}`;
    return;
  }
  card.innerHTML = `
    <p class="focus-kicker">Wybrany ból</p>
    <h3>${injury.name} ${evidenceBadge(focusSite, injury)}</h3>
    <p class="map-line">Patrzymy na <strong style="color:${meta.color}">${meta.label}</strong></p>
    <p>${injury.where}</p>
    <p class="bridge-where"><strong>Co zwykle zaostrza:</strong> ${injury.flares}</p>
    ${renderSourcesLine(focusSite, injury)}`;
}

function renderBridge(injury, focusSite) {
  const el = $("bridge");
  const meta = SITE_META[focusSite];
  if (!injury) {
    el.innerHTML =
      "<p>Wybierz okolicę i typ bólu. Potem porównamy Twoje biegi ze spokojnym tempem właśnie dla tego miejsca i damy plan na następny trening.</p>";
    return;
  }
  el.innerHTML = `
    <p><strong>${injury.short || injury.name}</strong>: na tym skupiamy wynik</p>
    <p class="bridge-where">${injury.where}</p>
    <p class="bridge-where"><strong>Co zwykle zaostrza:</strong> ${injury.flares}</p>
    <p class="bridge-where">Plan i porównanie dotyczą
      <strong style="color:${meta.color}">${meta.label}</strong></p>
    ${renderSourcesLine(focusSite, injury)}`;
}

function evidenceKind(inj) {
  return citePrimary(sourceIdsFor(inj.site, inj));
}

function renderRegionTabs() {
  const tabs = $("regionTabs");
  if (!tabs) return;
  tabs.innerHTML = "";
  for (const region of REGIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `region-tab${activeRegion === region.id ? " active" : ""}`;
    btn.dataset.region = region.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", activeRegion === region.id ? "true" : "false");
    btn.innerHTML = `<strong>${region.label}</strong><span>${region.hint}</span>`;
    tabs.append(btn);
  }
}

function selectRegion(regionId) {
  activeRegion = regionId;
  const list = injuriesInRegion(regionId);
  const current = $("focus").value;
  if (!list.some((inj) => inj.id === current) && list[0]) {
    $("focus").value = list[0].id;
  }
  syncBodyMap();
}

function syncBodyMap() {
  const map = $("bodyMap");
  if (!map) return;
  map.dataset.activeRegion = activeRegion;
  map.dataset.bodyView = bodyMapView;
  map.querySelectorAll(".body-legend-btn[data-body-region]").forEach((btn) => {
    const on = btn.dataset.bodyRegion === activeRegion;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
  map.querySelectorAll(".body-view-btn[data-body-view]").forEach((btn) => {
    const on = btn.dataset.bodyView === bodyMapView;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
  paintAnatHighlights();
}

function paintAnatHighlights() {
  const figure = $("bodyFigure");
  const note = $("bodyTissueNote");
  if (!figure) return;
  const injury = injuryById($("focus")?.value);
  const focusCfg = injury ? ANAT_INJURY_FOCUS[injury.id] : null;
  if (focusCfg?.preferView && focusCfg.preferView !== bodyMapView && bodyMapReady) {
    // Soft hint in note only; user controls Przód/Tył unless we auto-flip once
  }
  const soft = new Set(focusCfg?.soft || []);
  const focus = new Set(focusCfg?.focus || []);
  const regionIds = anatIdsForRegion(activeRegion);
  regionIds.forEach((id) => soft.add(id));
  // When injury focus present, prefer those as lit
  const lit = focus.size ? focus : new Set(regionIds);
  figure.querySelectorAll("svg.anat-body .region").forEach((path) => {
    const id = path.id;
    path.classList.toggle("is-lit", lit.has(id));
    path.classList.toggle("is-soft", !lit.has(id) && soft.has(id));
  });
      if (note) {
    note.textContent =
      focusCfg?.note ||
      (activeRegion === "hip"
        ? "Podświetlone: biodro i udo."
        : activeRegion === "knee"
          ? "Podświetlone: kolano i dolna część uda."
          : "Podświetlone: goleń, ścięgno Achillesa i stopa.");
  }
}

async function loadAnatBodyMap(view = bodyMapView) {
  const figure = $("bodyFigure");
  if (!figure) return;
  bodyMapView = view === "posterior" ? "posterior" : "anterior";
  figure.innerHTML = `<p class="body-figure-loading">Ładuję mapę anatomiczną…</p>`;
  try {
    const res = await fetch(`./assets/body_male_${bodyMapView}.svg`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const svgText = await res.text();
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const svg = doc.querySelector("svg");
    if (!svg || doc.querySelector("parsererror")) throw new Error("SVG parse failed");
    svg.classList.add("anat-body");
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      bodyMapView === "posterior" ? "Ciało — widok z tyłu" : "Ciało — widok z przodu"
    );
    svg.querySelectorAll(".region").forEach((path) => {
      const region = anatRegionFromPathId(path.id);
      if (!region) {
        path.style.pointerEvents = "none";
        return;
      }
      path.dataset.bodyRegion = region;
      path.setAttribute("tabindex", "0");
      path.setAttribute("role", "button");
      path.setAttribute("aria-label", `Strefa: ${region}`);
    });
    figure.innerHTML = "";
    figure.append(svg);
    bodyMapReady = true;
    syncBodyMap();
  } catch (err) {
    bodyMapReady = false;
    figure.innerHTML = `<p class="body-figure-loading">Nie udało się załadować mapy. Użyj listy po prawej.</p>`;
    console.error(err);
  }
}

async function setBodyMapView(view, { auto = false } = {}) {
  if (view !== "anterior" && view !== "posterior") return;
  if (view === bodyMapView && bodyMapReady) {
    syncBodyMap();
    return;
  }
  await loadAnatBodyMap(view);
  if (!auto) syncBodyMap();
}

let lastAnatInjuryId = "";
function maybeAutoFlipBodyView(injury) {
  const cfg = injury ? ANAT_INJURY_FOCUS[injury.id] : null;
  if (!cfg?.preferView) {
    lastAnatInjuryId = injury?.id || "";
    return;
  }
  if (injury.id === lastAnatInjuryId) return;
  lastAnatInjuryId = injury.id;
  if (cfg.preferView !== bodyMapView) {
    setBodyMapView(cfg.preferView, { auto: true });
  }
}

function ensureTipChoiceScope(focusSite, injury) {
  const next = `${focusSite}:${injury?.id || ""}`;
  if (next !== tipChoiceScope) {
    tipChoiceScope = next;
    tipChoices = {};
  }
}

function renderChips(activeId) {
  const root = $("painChips");
  root.innerHTML = "";
  const injury = injuryById(activeId);
  if (injury?.region) activeRegion = injury.region;
  renderRegionTabs();
  maybeAutoFlipBodyView(injury);
  syncBodyMap();
  const list = injuriesInRegion(activeRegion);
  const head = document.createElement("p");
  head.className = "atlas-count";
  head.textContent = `${list.length} typowe bóle w tej strefie`;
  root.append(head);
  const wrap = document.createElement("div");
  wrap.className = "pain-chips";
  for (const inj of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip${activeId === inj.id ? " active" : ""}`;
    btn.dataset.pickInjury = inj.id;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", activeId === inj.id ? "true" : "false");
    btn.innerHTML = `<span class="chip-name">${inj.short || inj.name}</span><span class="chip-meta">${evidenceKind(inj)}</span>`;
    wrap.append(btn);
  }
  root.append(wrap);
}

function renderTips(tips, focusSite, injury, vsEasy) {
  const mount = $("tipsMount");
  const forSite = siteFor(focusSite);
  const accSite = siteAcc(focusSite);
  ensureTipChoiceScope(focusSite, injury);
  const leverTips = tips.length
    ? tips
    : [
        {
          kind: "volume",
          text: "Zostań blisko spokojnego tempa",
          why: "Przy tych biegach sama zmiana techniki niewiele daje. Pilnuj raczej kilometrów i regeneracji.",
          rawDelta: 0,
          citeIds: LEVER_CITE_IDS.volume,
        },
      ];

  const leverItems = leverTips
    .map((tip, i) => {
      const shown = tip.rawDelta != null ? tip.rawDelta : tip.delta;
      const relief =
        tip.noRelief
          ? ""
          : shown < -1
          ? `U Ciebie: około ${fmtPct(shown)} dla ${forSite}.`
          : tip.kind === "volume" && shown === 0
            ? ""
            : "W tym porównaniu efekt jest mały. Traktuj to jako delikatną korektę.";
      const citeIds = tip.citeIds || LEVER_CITE_IDS[tip.kind];
      if (!citeIds?.length) {
        throw new Error(`renderTips: tip "${tip.kind}" missing citeIds`);
      }
      const choice = tipChoices[tip.kind];
      const liClass =
        choice === "take" ? " tip-taken" : choice === "skip" ? " tip-skipped" : "";
      const status =
        choice === "take"
          ? `<p class="tip-choice-status is-take">W planie na jutro. Skopiujesz całość poniżej.</p>`
          : choice === "skip"
            ? `<p class="tip-choice-status is-skip">Poza planem — nie trafi do skopiowanej listy.</p>`
            : `<p class="tip-choice-status">Co z tym zrobisz następnym razem?</p>`;
      return `<li class="${liClass.trim()}" data-tip-kind="${tip.kind}">
            <span class="recipe-num">${i + 1}</span>
            <div>
              <strong>${tip.text}</strong>
              <span>${tip.why}${relief ? ` ${relief}` : ""}</span>
              <span class="tip-cite">Źródło: ${renderCiteLinks(citeIds)}</span>
              <div class="tip-decide" role="group" aria-label="Do planu: ${tip.text}">
                <button type="button" class="tip-decide-btn take" data-tip-choice="take" data-tip-kind="${tip.kind}" aria-pressed="${choice === "take" ? "true" : "false"}">Do planu na jutro</button>
                <button type="button" class="tip-decide-btn skip" data-tip-choice="skip" data-tip-kind="${tip.kind}" aria-pressed="${choice === "skip" ? "true" : "false"}">Nie biorę</button>
              </div>
              ${status}
            </div>
          </li>`;
    })
    .join("");

  const practice = injury
    ? injury.tips.map((t) => `<li>${t}</li>`).join("")
    : "<li>Wybierz ból wyżej.</li>";

  const intro =
    vsEasy > 8
      ? `Te zmiany układają trening powyżej. Najmocniejszy bieg był wyraźnie powyżej spokojnego tempa (${fmtPct(vsEasy)} dla ${forSite}).`
      : `Te zmiany układają trening powyżej. Okolica blisko spokojnego tempa — korekta ma odciążyć ${accSite}.`;

  lastLeverTips = leverTips;
  lastRecipe = {
    injuryName: injury?.short || injury?.name || SITE_META[focusSite]?.label || "okolica",
    focusSite,
    vsEasy,
    intro,
    leverObjs: leverTips.map((t) => ({ kind: t.kind, text: t.text, why: t.why })),
    levers: leverTips.map((t, i) => `${i + 1}. ${t.text} — ${t.why}`),
    practice: injury?.tips || [],
  };

  mount.innerHTML = `
    <div class="tip-block recipe-card">
      <h3>Skąd wzięły się te liczby</h3>
      <p class="tips-intro">${intro}</p>
      <p class="tips-how">Trening „Jutro biegaj tak” już jest policzony. Tu tylko wyjaśnienie. Opcjonalnie zaznacz, co chcesz mieć w wiadomości do siebie.</p>
      <ul class="recipe-list">${leverItems}</ul>
    </div>
    <div class="tip-block">
      <h3>Przy tym bólu warto wiedzieć</h3>
      <ul class="tip-practice">${practice}</ul>
    </div>
    ${renderExercisePack(injury)}`;
  renderTomorrowStrip();
  syncCopyRecipeLabel();
}

function syncCopyRecipeLabel() {
  const btn = $("copyRecipe");
  const label = btn?.querySelector(".recipe-btn-label");
  if (!label) return;
  label.textContent = "Kopiuj tekst";
}

function gradeLabel(grade) {
  const g = Number(grade);
  if (g <= -1.5) return `zbieg ${g.toFixed(1)}°`;
  if (g >= 1.5) return `podbieg ${g.toFixed(1)}°`;
  return `płasko ${g.toFixed(1)}°`;
}

function cadLabel(cad) {
  const c = Number(cad);
  if (c === 0) return "jak zwykle";
  return c > 0 ? `+${c} vs zwykle` : `${c} vs zwykle`;
}

function describeRunDiffs(from, to) {
  if (!from || !to) return [];
  const out = [];
  if (Math.abs(to.pace - from.pace) >= 0.08) {
    out.push(
      to.pace > from.pace
        ? `Wolniej: ${formatPace(to.pace)} /km (było ${formatPace(from.pace)})`
        : `Szybciej: ${formatPace(to.pace)} /km (było ${formatPace(from.pace)})`
    );
  }
  if (Math.abs(to.grade - from.grade) >= 0.5) {
    out.push(`Teren: ${gradeLabel(to.grade)} (było ${gradeLabel(from.grade)})`);
  }
  if (Math.abs(to.cad - from.cad) >= 1) {
    out.push(`Kadencja: ${cadLabel(to.cad)} (było ${cadLabel(from.cad)})`);
  }
  if (Math.abs(to.dur - from.dur) >= 5) {
    out.push(
      to.dur < from.dur
        ? `Krócej: ${to.dur} min (było ${from.dur})`
        : `Dłużej: ${to.dur} min (było ${from.dur})`
    );
  }
  return out;
}

function renderTomorrowWorkout({ heaviest, suggested, tips, vsSuggest, injury, focusSite }) {
  const el = $("tomorrowWorkout");
  if (!el) return;
  if (!suggested || !heaviest) {
    el.hidden = true;
    el.innerHTML = "";
    lastWorkoutCtx = null;
    return;
  }
  el.hidden = false;
  const diffs = describeRunDiffs(heaviest, suggested);
  const tipLines = (tips || []).slice(0, 3).map((t) => t.text);
  const relief =
    vsSuggest < -3
      ? `Dla ${siteFor(focusSite)}: około ${Math.abs(vsSuggest).toFixed(0)}% lżej niż Twój najmocniejszy bieg.`
      : `Blisko Twojego najmocniejszego biegu — to delikatna korekta, nie nowy plan treningowy.`;
  const changed = {
    pace: Math.abs(suggested.pace - heaviest.pace) >= 0.08,
    grade: Math.abs(suggested.grade - heaviest.grade) >= 0.5,
    cad: Math.abs(suggested.cad - heaviest.cad) >= 1,
    dur: Math.abs(suggested.dur - heaviest.dur) >= 5,
  };
  lastWorkoutCtx = {
    heaviest,
    suggested,
    tips: tipLines,
    vsSuggest,
    injuryName: injury?.short || injury?.name || "okolica",
    focusSite,
    relief,
    diffs,
  };

  el.innerHTML = `
    <p class="tw-kicker">Twój output</p>
    <h3>Jutro biegaj tak</h3>
    <p class="tw-lead">Gotowy trening pod ${injury?.short || injury?.name || "wybraną okolicę"} — nie checklista do zgadywania.</p>
    <div class="tw-metrics">
      <div class="tw-metric${changed.pace ? " is-changed" : ""}">
        <span>Tempo</span>
        <strong>${formatPace(suggested.pace)} /km</strong>
        <em>${changed.pace ? `było ${formatPace(heaviest.pace)}` : "bez zmiany"}</em>
      </div>
      <div class="tw-metric${changed.grade ? " is-changed" : ""}">
        <span>Teren</span>
        <strong>${gradeLabel(suggested.grade)}</strong>
        <em>${changed.grade ? `było ${gradeLabel(heaviest.grade)}` : "bez zmiany"}</em>
      </div>
      <div class="tw-metric${changed.cad ? " is-changed" : ""}">
        <span>Kadencja</span>
        <strong>${cadLabel(suggested.cad)}</strong>
        <em>${changed.cad ? `było ${cadLabel(heaviest.cad)}` : "bez zmiany"}</em>
      </div>
      <div class="tw-metric${changed.dur ? " is-changed" : ""}">
        <span>Czas</span>
        <strong>${suggested.dur} min</strong>
        <em>${changed.dur ? `było ${heaviest.dur} min` : "bez zmiany"}</em>
      </div>
    </div>
    <p class="tw-delta">${relief}</p>
    ${
      diffs.length
        ? `<ul class="tw-changes">${diffs.map((d) => `<li>${d}</li>`).join("")}</ul>`
        : `<ul class="tw-changes"><li>Parametry jak w najmocniejszym biegu — pilnuj raczej objętości tygodnia.</li></ul>`
    }
    <div class="tw-actions">
      <button type="button" class="recipe-btn recipe-btn-primary" data-share-tomorrow>Wyślij sobie plan</button>
      <button type="button" class="recipe-btn recipe-btn-ghost" data-share-whatsapp>WhatsApp</button>
    </div>`;
}

function buildTomorrowShareText() {
  const ctx = lastWorkoutCtx;
  if (!ctx?.suggested) return "";
  const s = ctx.suggested;
  const lines = [
    `TissueLoad — trening na jutro (${ctx.injuryName})`,
    `Tempo ${formatPace(s.pace)} /km · ${gradeLabel(s.grade)} · kadencja ${cadLabel(s.cad)} · ${s.dur} min`,
    ctx.relief,
  ];
  if (ctx.diffs?.length) {
    lines.push("", "Zmiany vs Twój najmocniejszy bieg:", ...ctx.diffs.map((d) => `• ${d}`));
  }
  if (ctx.tips?.length) {
    lines.push("", "Skąd te liczby:", ...ctx.tips.map((t, i) => `${i + 1}. ${t}`));
  }
  const link = typeof location !== "undefined" ? `${location.origin}${location.pathname}${location.search}${location.hash}` : "";
  if (link) lines.push("", link);
  lines.push("", "Edukacja, nie diagnoza.");
  return lines.join("\n");
}

async function shareTomorrowPlan({ whatsapp = false } = {}) {
  const text = buildTomorrowShareText();
  const status = $("recipeCopyStatus");
  if (!text) {
    if (status) {
      status.hidden = false;
      status.textContent = "Najpierw ustaw ból i biegi — wtedy powstanie trening na jutro.";
    }
    return;
  }
  if (whatsapp) {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    if (status) {
      status.hidden = false;
      status.textContent = "Otwieram WhatsApp z gotową wiadomością.";
      window.setTimeout(() => {
        status.hidden = true;
      }, 2800);
    }
    return;
  }
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "TissueLoad — trening na jutro",
        text,
      });
      if (status) {
        status.hidden = false;
        status.textContent = "Wysłane.";
        window.setTimeout(() => {
          status.hidden = true;
        }, 2400);
      }
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    if (status) {
      status.hidden = false;
      status.textContent = "Brak systemowego udostępniania — skopiowałem plan. Wklej do SMS / Notatek.";
      window.setTimeout(() => {
        status.hidden = true;
      }, 3600);
    }
  } catch {
    if (status) {
      status.hidden = false;
      status.textContent = text;
    }
  }
}

function renderTomorrowStrip() {
  const el = $("tomorrowStrip");
  if (!el) return;
  // Primary climax is #tomorrowWorkout; this strip only appears after optional tip picks.
  const decided = Object.keys(tipChoices).length;
  if (!lastRecipe?.leverObjs?.length || !decided) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  el.hidden = false;
  const taken = lastRecipe.leverObjs.filter((t) => tipChoices[t.kind] === "take");
  const skipped = lastRecipe.leverObjs.filter((t) => tipChoices[t.kind] === "skip");
  if (!taken.length) {
    el.innerHTML = `
      <h4>W wiadomości</h4>
      <p>Nic nie zaznaczyłeś jako „do planu” — w share pójdzie sam trening z liczbami.</p>
      ${
        skipped.length
          ? `<p class="tomorrow-skipped">Odpuściłeś: ${skipped.map((t) => t.text).join(" · ")}</p>`
          : ""
      }`;
    return;
  }
  el.innerHTML = `
    <h4>Dodatkowo w wiadomości</h4>
    <ol>${taken.map((t) => `<li><strong>${t.text}</strong></li>`).join("")}</ol>
    ${
      skipped.length
        ? `<p class="tomorrow-skipped">Bez: ${skipped.map((t) => t.text).join(" · ")}</p>`
        : ""
    }`;
}

function renderBsiRtr(injury) {
  const el = $("bsiRtr");
  if (!el) return;
  if (injury?.category !== "bone") {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  const highRisk = injury.site === "femoral_neck";
  el.hidden = false;
  el.innerHTML = `
    <div class="tip-block bsi-card">
      <h3>Powrót do biegania przy podejrzeniu złamania zmęczeniowego</h3>
      <p class="tips-intro">
        ${
          highRisk
            ? "Szyjka kości udowej: nie prowadź powrotu sam. Najpierw lekarz albo fizjoterapeuta."
            : "Piszczel albo śródstopie: po wyciszeniu bólu wraca się stopniowo. Poniżej typowy schemat edukacyjny, nie plan leczenia."
        }
      </p>
      ${
        highRisk
          ? `<ul class="tip-practice">
              <li>Stop biegania do diagnostyki.</li>
              <li>Zmiana tempa albo gór tu niewiele pomaga. Ważniejsze: odżywianie, regeneracja i historia energii.</li>
              <li>Źródło: ${renderCiteLinks(["tenforde2024", "warden2014"])}</li>
            </ul>`
          : `<ol class="tip-practice">
              <li>Start od około 30–50% poprzedniej objętości, tylko spokojne tempo, płasko.</li>
              <li>Najpierw objętość (minuty albo kilometry), potem tempo. Jedna zmienna naraz.</li>
              <li>Ból 3/10 lub więcej w trakcie albo następnego dnia: wróć o jeden krok wstecz.</li>
              <li>Źródło: ${renderCiteLinks(["aspetar_bsi_rtr", "warden2021_bsi"])}</li>
            </ol>`
      }
    </div>`;
}

function buildRecipePlainText() {
  const workout = buildTomorrowShareText();
  if (workout) return workout;
  if (!lastRecipe) return "";
  const levers = lastRecipe.leverObjs || [];
  const lines = [
    `TissueLoad — plan (${lastRecipe.injuryName})`,
    `względem spokojnego tempa: ${fmtPct(lastRecipe.vsEasy)}`,
    "",
    lastRecipe.intro,
    "",
    "Propozycje:",
    ...lastRecipe.levers,
  ];
  if (lastRecipe.practice.length) {
    lines.push("", "Przy tym bólu:", ...lastRecipe.practice.map((t) => `• ${t}`));
  }
  lines.push("", "To edukacja, nie diagnoza.");
  return lines.join("\n");
}

async function copyRecipeText() {
  const text = buildRecipePlainText();
  const status = $("recipeCopyStatus");
  if (!text) {
    if (status) {
      status.hidden = false;
      status.textContent = "Najpierw ustaw ból i biegi, żeby powstał plan.";
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (status) {
      status.hidden = false;
      status.textContent = "Plan skopiowany. Wklej do notatek albo wyślij sobie / fizjo.";
      window.setTimeout(() => {
        status.hidden = true;
      }, 3200);
    }
  } catch {
    if (status) {
      status.hidden = false;
      status.textContent = text;
    }
  }
}

function buildPhysioPlainText() {
  const ctx = lastExportCtx;
  const recipe = lastRecipe;
  if (!ctx && !recipe) return "";
  const you = ctx?.you || readYou();
  const injury = ctx?.injury || (recipe ? injuryById($("focus")?.value) : null);
  const heavy = ctx?.heaviest || runs.find((r) => r.key === heaviestRunKey) || runs[0];
  const vsEasy = ctx?.vsEasy ?? recipe?.vsEasy ?? 0;
  const levers = recipe?.leverObjs || [];
  const taken = levers.filter((t) => tipChoices[t.kind] === "take");
  const skipped = levers.filter((t) => tipChoices[t.kind] === "skip");
  const pack = exercisePackFor(injury?.id);
  const sourceIds = injury?.sourceIds?.length ? injury.sourceIds : [];
  const sourceFull = sourceIds.length
    ? sourceIds.map((id) => {
        const c = citation(id);
        return c.url ? `${c.full} (${c.url})` : c.full;
      })
    : injury?.sources
      ? [injury.sources]
      : [];

  const painLabels = {
    none: "bez bólu w trakcie",
    warmup: "ból na rozgrzewce, potem lżej",
    during: "ból w trakcie biegu",
    after: "ból głównie po biegu",
  };
  const sinceLabels = {
    none: "bez objawów / nie podano",
    lt1w: "mniej niż tydzień",
    "1_4w": "1–4 tygodnie",
    "1_3m": "1–3 miesiące",
    gt3m: "ponad 3 miesiące",
  };
  const kmLabels = {
    down: "mniej km niż zwykle",
    similar: "podobna objętość",
    up_10_20: "lekki wzrost km (+10–20%)",
    up_20_40: "większy wzrost km (+20–40%)",
    up_40: "duży skok km (+40%+)",
  };
  const sleepLabels = {
    lt6: "poniżej 6 h",
    "6_7": "6–7 h",
    "7_8": "7–8 h",
    gt8: "powyżej 8 h",
    variable: "różnie",
  };

  const flags = [];
  if (injury?.category === "bone") flags.push("Kategoria kości / BSI: narzędzie nie prowadzi powrotu samodzielnie.");
  if (you.nightPain === "yes") flags.push("Ból w nocy albo w spoczynku (czerwona flaga).");
  if (you.painNow === "during") flags.push("Ból w trakcie biegu.");
  if (you.painSince === "gt3m") flags.push("Objawy trwają ponad 3 miesiące.");
  else if (you.painSince === "1_3m") flags.push("Objawy trwają 1–3 miesiące.");
  const jump = fitApi?.getJump?.() ?? null;
  if (jump?.flag) {
    flags.push(
      `Skok pojedynczej sesji: ostatni długi ${jump.distKm} km vs max 30 dni ${jump.refKm} km (+${jump.pct}%, Frandsen 2025).`
    );
  }

  const link =
    typeof location !== "undefined"
      ? `${location.origin}${location.pathname}${location.search}${location.hash}`
      : "";

  const lines = [
    "TissueLoad — notatka dla fizjoterapeuty",
    "(edukacja / porównanie obciążenia treningowego, NIE diagnoza i NIE plan leczenia)",
    "",
    "Czerwone flagi / uwagi:",
    ...(flags.length ? flags.map((f) => `• ${f}`) : ["• Brak zgłoszonych czerwonych flag w formularzu."]),
    "",
    "Objawy (deklaracja biegacza):",
    `• Okolica / wzorzec: ${injury?.name || injury?.short || "—"}`,
    `• Ból względem biegu: ${painLabels[you.painNow] || you.painNow}`,
    `• Od kiedy: ${sinceLabels[you.painSince] || you.painSince}`,
    `• Ból w nocy / spoczynku: ${you.nightPain === "yes" ? "TAK" : "nie"}`,
    "",
    "Obciążenie (model edukacyjny):",
    `• Względem spokojnego tempa (easy = 1,0): ${fmtPct(vsEasy)}`,
    lastHeaviestWhy ? `• Najmocniejszy z wpisanych biegów: ${lastHeaviestWhy}` : "",
    `• Spokojne tempo: ${formatPace(you.easyPace)} /km · kadencja zwykła ${you.prefCad} spm`,
    `• Masa: ${you.massKg} kg · nawierzchnia: ${you.surface}`,
    `• Objętość vs tydzień wcześniej: ${kmLabels[you.kmWeek] || you.kmWeek}`,
    `• Treningi ostre / siła (14 dni): ${you.hard14} / ${you.strength14}`,
    `• Sen: ${sleepLabels[you.sleepBand] || you.sleepBand} · dni odpoczynku/tyg.: ${you.restDays}`,
    "",
    "Wpisywane biegi:",
    ...runs.map((r) => {
      const mark = r.key === (heavy?.key || heaviestRunKey) ? " ★ najmocniejszy" : "";
      return `• ${r.title}: ${formatPace(r.pace)} /km, ${Number(r.grade).toFixed(1)}°, kadencja ${r.cad >= 0 ? "+" : ""}${r.cad} vs zwykła, ${r.dur} min${mark}`;
    }),
  ].filter(Boolean);

  if (levers.length) {
    lines.push("", "Co biegacz bierze z narzędzia na jutro:");
    if (Object.keys(tipChoices).length) {
      if (taken.length) lines.push(...taken.map((t) => `• BIERZE: ${t.text} (${t.why})`));
      if (skipped.length) lines.push(...skipped.map((t) => `• POMIJA: ${t.text}`));
      if (!taken.length && !skipped.length) {
        lines.push(...levers.map((t, i) => `${i + 1}. ${t.text} (${t.why})`));
      }
    } else {
      lines.push(...levers.map((t, i) => `${i + 1}. ${t.text} (${t.why})`));
    }
  }

  if (pack?.items?.length) {
    lines.push("", `Ćwiczenia pokazane w narzędziu (pakiet: ${pack.title || injury?.id}):`);
    pack.items.forEach((ex, i) => {
      lines.push(`${i + 1}. ${ex.name} — ${ex.dose}. ${ex.cue}`);
    });
  }

  if (sourceFull.length) {
    lines.push("", "Źródła (pełne):", ...sourceFull.map((x) => `• ${x}`));
  }
  if (link) lines.push("", `Link do wyniku (stan w #tl=): ${link}`);
  lines.push(
    "",
    "Prośba do specjalisty: oceń, czy tipy nie są niebezpiecznie mylące, czy czerwone flagi wystarczają,",
    "i czego brakuje w tej notatce przed wizytą.",
    "",
    "Wygenerowano w TissueLoad · https://bushdev.tech/tissueload"
  );
  return lines.join("\n");
}

async function copyPhysioText() {
  const text = buildPhysioPlainText();
  const status = $("recipeCopyStatus");
  if (!text) {
    if (status) {
      status.hidden = false;
      status.textContent = "Najpierw ustaw ból i biegi.";
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    for (const id of ["recipeCopyStatus", "physioShareStatus"]) {
      const el = $(id);
      if (!el) continue;
      el.hidden = false;
      el.textContent = "Notatka dla fizjoterapeuty skopiowana. Wklej do WhatsAppa / maila.";
      window.setTimeout(() => {
        el.hidden = true;
      }, 3600);
    }
  } catch {
    if (status) {
      status.hidden = false;
      status.textContent = text;
    }
  }
}

function renderExercisePack(injury) {
  const pack = exercisePackFor(injury?.id);
  if (!pack) {
    return `<div class="tip-block tip-exercises">
      <h3>Proponowane ćwiczenia</h3>
      <p class="tips-intro">Wybierz ból wyżej. Wtedy pokażemy krótki zestaw pod okolicę.</p>
    </div>`;
  }

  const kindLabel = { program: "program", demo: "film", edu: "edukacja" };
  const items = pack.items
    .map((ex, i) => {
      const link = ex.youtube
        ? `<a class="ex-yt" href="${ex.youtube}" target="_blank" rel="noopener noreferrer">YouTube${ex.channel ? ` · ${ex.channel}` : ""}</a>`
        : `<span class="ex-yt muted">Bez filmu. Najpierw specjalista</span>`;
      const kind = ex.kind && kindLabel[ex.kind] ? `<span class="ex-kind">${kindLabel[ex.kind]}</span>` : "";
      return `<li class="ex-card">
        <span class="recipe-num">${i + 1}</span>
        <div>
          <strong>${ex.name}</strong>
          <div class="ex-meta">${kind}<span class="ex-dose">${ex.dose}</span></div>
          <span>${ex.cue}</span>
          ${ex.evidence ? `<span class="ex-evidence">${ex.evidence}</span>` : ""}
          ${link}
        </div>
      </li>`;
    })
    .join("");

  const modeClass = pack.mode === "stop" ? "ex-stop" : "ex-load";
  const title =
    pack.mode === "stop" ? "Ćwiczenia: najpierw diagnostyka" : "Proponowane ćwiczenia";

  return `<div class="tip-block tip-exercises ${modeClass}" aria-label="${title}">
    <h3>${title}</h3>
    <p class="tips-intro">${pack.goal}</p>
    <ul class="recipe-list ex-list">${items}</ul>
    <p class="ex-stop-rule"><strong>Kiedy odpuścić:</strong> ${pack.stopRule}</p>
    <p class="trust-line">${pack.basis} Edukacja, nie zastępuje fizjoterapii ani lekarza.</p>
  </div>`;
}

function buildVerdict({ focusSite, vsEasy, vsSuggest, injury }) {
  let tone = "neutral";
  let lead;
  if (vsEasy > 8) {
    tone = "worse";
    lead = `Twój bieg obciążył ${siteAcc(focusSite)} o około ${Math.abs(vsEasy).toFixed(0)}% mocniej niż spokojne tempo.`;
  } else if (vsEasy < -5) {
    tone = "better";
    lead = `Twój bieg był lżejszy niż spokojne tempo dla ${siteFor(focusSite)} (${fmtPct(vsEasy)}).`;
  } else {
    lead = `Twój bieg był blisko spokojnego tempa dla ${siteFor(focusSite)} (${fmtPct(vsEasy)}).`;
  }
  if (vsSuggest < -3) {
    tone = tone === "worse" ? "better" : tone;
    lead += ` Po zmianach ta okolica wychodzi około ${Math.abs(vsSuggest).toFixed(0)}% lżej.`;
  } else if (Math.abs(vsSuggest) < 3) {
    lead += ` Proponowane zmiany niewiele zmieniają ten bieg. Pilnuj raczej kilometrów i regeneracji.`;
  }
  if (injury?.category === "bone") {
    lead += ` Przy podejrzeniu złamania zmęczeniowego to tylko orientacja. Potrzebna jest diagnostyka.`;
  }
  return { text: lead, tone };
}

function tipCountLabel(n) {
  if (n === 1) return "1 zmiana";
  if (n >= 2 && n <= 4) return `${n} zmiany`;
  return `${n} zmian`;
}

function updateStickyOutcome({ injury, vsEasy, tipsCount }) {
  const bar = $("stickyOutcome");
  const link = $("stickyOutcomeLink");
  if (!bar || !link) return;
  const label = injury?.short || injury?.name || "okolica";
  link.textContent = `Wynik: ${label} ${fmtPct(vsEasy)} względem easy · ${tipCountLabel(tipsCount)} ↓`;
  const results = $("results");
  if (!results) return;
  const nearResults = results.getBoundingClientRect().top < window.innerHeight * 0.55;
  bar.hidden = nearResults;
}

function populateFocusSelect(preferredId) {
  const sel = $("focus");
  const keep = preferredId || sel.value || "pfps";
  sel.innerHTML = "";
  for (const inj of INJURIES) {
    const o = document.createElement("option");
    o.value = inj.id;
    o.textContent = inj.name;
    sel.append(o);
  }
  sel.value = injuryById(keep) ? keep : "pfps";
}

function runScenario(run) {
  const base = prefSpm();
  return {
    pace: run.pace,
    gradeDeg: run.grade,
    cadSpm: run.cad,
    dur: run.dur,
    speedMps: paceToMps(run.pace),
    cadenceDeltaPct: run.cad / base,
  };
}

function writeLegacyFromRun(run, prefix) {
  $(prefix === "A" ? "paceA" : "paceB").value = run.pace;
  $(prefix === "A" ? "gradeA" : "gradeB").value = run.grade;
  $(prefix === "A" ? "cadA" : "cadB").value = run.cad;
  $(prefix === "A" ? "durA" : "durB").value = run.dur;
}

function applyTipsToRun(run, tips) {
  let state = { pace: run.pace, grade: run.grade, cad: run.cad, dur: run.dur };
  for (const tip of tips) {
    if (typeof tip.apply === "function") state = tip.apply(state);
  }
  return state;
}

function runsStructureSignature() {
  return `${runs.map((r) => r.key).join(",")}|${runs.length}`;
}

let lastRunsStructure = "";

function syncHeaviestBadges() {
  const root = $("runsMount");
  if (!root) return;
  root.querySelectorAll(".run-card").forEach((card) => {
    const key = card.dataset.runKey;
    const isHeavy = key === heaviestRunKey;
    card.classList.toggle("heaviest", isHeavy);
    const slot = card.querySelector(".run-card-head > div");
    let badge = card.querySelector(".run-badge");
    let why = card.querySelector(".run-why");
    if (isHeavy) {
      if (!badge && slot) {
        badge = document.createElement("div");
        badge.className = "run-badge";
        badge.textContent = "Najmocniejszy dla wybranej okolicy";
        slot.append(badge);
      }
      if (lastHeaviestWhy) {
        if (!why && slot) {
          why = document.createElement("p");
          why.className = "run-why";
          slot.append(why);
        }
        if (why) why.textContent = lastHeaviestWhy;
      }
    } else {
      badge?.remove();
      why?.remove();
    }
  });
}

function renderRuns(force = false) {
  const root = $("runsMount");
  if (!root) return;
  const sig = runsStructureSignature();
  if (!force && sig === lastRunsStructure && root.children.length === runs.length) {
    syncHeaviestBadges();
    if ($("addRun")) {
      $("addRun").disabled = runs.length >= 3;
      $("addRun").textContent =
        runs.length >= 3 ? "Maks. 3 biegi" : "Dodaj kolejny bieg";
    }
    return;
  }
  lastRunsStructure = sig;
  root.innerHTML = "";
  runs.forEach((run) => {
    const card = document.createElement("div");
    card.className = `run-card${run.key === heaviestRunKey ? " heaviest" : ""}`;
    card.dataset.runKey = run.key;
    const canRemove = runs.length > 1;
    const whyHtml =
      run.key === heaviestRunKey && lastHeaviestWhy
        ? `<p class="run-why">${lastHeaviestWhy}</p>`
        : "";
    card.innerHTML = `
      <div class="run-card-head">
        <div>
          <strong>${run.title}</strong>
          ${run.key === heaviestRunKey ? '<div class="run-badge">Najmocniejszy dla wybranej okolicy</div>' : ""}
          ${whyHtml}
        </div>
        ${canRemove ? `<button type="button" class="remove-run" data-remove-run="${run.key}">Usuń</button>` : ""}
      </div>
      <div class="control-grid you-grid">
        <label class="field">
          <span>Tempo <em id="paceVal-${run.key}">${formatPace(run.pace)}</em> /km</span>
          <input data-run="${run.key}" data-field="pace" type="range" min="3.3" max="7.0" step="0.05" value="${run.pace}" />
        </label>
        <label class="field">
          <span>Nachylenie <em id="gradeVal-${run.key}">${Number(run.grade).toFixed(1)}°</em></span>
          <input data-run="${run.key}" data-field="grade" type="range" min="-6" max="6" step="0.5" value="${run.grade}" />
        </label>
        <label class="field">
          <span>Kadencja vs zwykła <em id="cadVal-${run.key}"></em></span>
          <input data-run="${run.key}" data-field="cad" type="range" min="-10" max="15" step="1" value="${run.cad}" />
        </label>
        <label class="field">
          <span>Czas <em id="durVal-${run.key}">${run.dur}</em> min</span>
          <input data-run="${run.key}" data-field="dur" type="range" min="20" max="150" step="5" value="${run.dur}" />
        </label>
      </div>`;
    root.append(card);
  });
  if ($("addRun")) {
    $("addRun").disabled = runs.length >= 3;
    $("addRun").textContent =
      runs.length >= 3 ? "Maks. 3 biegi" : "Dodaj kolejny bieg";
  }
}

function setNum(id, raw) {
  if (raw == null || raw === "") return;
  const n = Number(raw);
  if (!Number.isFinite(n)) return;
  const el = $(id);
  if (!el) return;
  el.value = String(n);
}

function buildShareParams() {
  const you = readYou();
  const p = new URLSearchParams();
  p.set("f", $("focus").value);
  p.set("easy", String(you.easyPace));
  p.set("cad", String(you.prefCad));
  p.set("mass", String(you.massKg));
  p.set("surf", you.surface);
  p.set("km", you.kmWeek);
  p.set("pain", you.painNow);
  p.set("since", you.painSince);
  p.set("night", you.nightPain);
  p.set("hard", String(you.hard14));
  p.set("str", String(you.strength14));
  p.set("sleep", you.sleepBand);
  p.set("rest", String(you.restDays));
  const jumpParam = encodeJumpParam(fitApi?.getJump?.() ?? null);
  if (jumpParam) p.set("fj", jumpParam);
  p.set("n", String(runs.length));
  runs.forEach((run, i) => {
    p.set(`p${i}`, String(run.pace));
    p.set(`g${i}`, String(run.grade));
    p.set(`c${i}`, String(run.cad));
    p.set(`d${i}`, String(run.dur));
  });
  return p;
}

function writeShareHash() {
  const next = `#tl=${buildShareParams().toString()}`;
  if (location.hash !== next) {
    history.replaceState(null, "", `${location.pathname}${location.search}${next}`);
  }
}

function parseShareParams() {
  let raw = "";
  if (location.hash.startsWith("#tl=")) raw = location.hash.slice(4);
  else {
    const q = new URLSearchParams(location.search).get("tl");
    if (q) raw = q;
  }
  if (!raw) return null;
  try {
    return new URLSearchParams(raw);
  } catch {
    return null;
  }
}

function applyShareParams(p) {
  if (!p) return false;
  const focus = p.get("f");
  if (focus && injuryById(focus)) $("focus").value = focus;
  setNum("easyPace", p.get("easy"));
  setNum("prefCad", p.get("cad"));
  setNum("massKg", p.get("mass"));
  const surf = p.get("surf");
  if (surf && ["soft", "road", "track"].includes(surf)) $("surface").value = surf;
  const km = p.get("km");
  if (km && ["down", "similar", "up_10_20", "up_20_40", "up_40"].includes(km)) {
    $("kmWeek").value = km;
  }
  const pain = p.get("pain");
  if (pain && ["none", "warmup", "during", "after"].includes(pain)) $("painNow").value = pain;
  const since = p.get("since");
  if (since && ["none", "lt1w", "1_4w", "1_3m", "gt3m"].includes(since) && $("painSince")) $("painSince").value = since;
  const night = p.get("night");
  if (night && ["no", "yes"].includes(night) && $("nightPain")) $("nightPain").value = night;
  setNum("hard14", p.get("hard"));
  setNum("strength14", p.get("str"));
  const sleep = p.get("sleep");
  if (sleep && ["lt6", "6_7", "7_8", "gt8", "variable"].includes(sleep)) {
    $("sleepBand").value = sleep;
  }
  setNum("restDays", p.get("rest"));

  const n = Math.min(3, Math.max(1, Number(p.get("n") || 1)));
  const nextRuns = [];
  for (let i = 0; i < n; i++) {
    const pace = Number(p.get(`p${i}`));
    const grade = Number(p.get(`g${i}`));
    const cad = Number(p.get(`c${i}`));
    const dur = Number(p.get(`d${i}`));
    nextRuns.push({
      key: `r${i + 1}`,
      title: i === 0 ? "Dzisiejszy / ostatni" : `Bieg ${i + 1}`,
      pace: Number.isFinite(pace) ? pace : 5.0,
      grade: Number.isFinite(grade) ? grade : 0,
      cad: Number.isFinite(cad) ? cad : 0,
      dur: Number.isFinite(dur) ? dur : 45,
    });
  }
  runs = nextRuns;
  heaviestRunKey = runs[0].key;
  playManual = false;
  const linkJump = decodeJumpParam(p.get("fj"));
  if (linkJump) fitApi?.setLinkJump(linkJump);
  else fitApi?.clear();

  // Optional legacy A/B play overrides
  if (p.get("pa") != null) setNum("paceA", p.get("pa"));
  if (p.get("pb") != null) {
    setNum("paceB", p.get("pb"));
    playManual = true;
  }
  if (p.get("ga") != null) setNum("gradeA", p.get("ga"));
  if (p.get("gb") != null) setNum("gradeB", p.get("gb"));
  if (p.get("ca") != null) setNum("cadA", p.get("ca"));
  if (p.get("cb") != null) setNum("cadB", p.get("cb"));
  if (p.get("da") != null) setNum("durA", p.get("da"));
  if (p.get("db") != null) setNum("durB", p.get("db"));
  return true;
}

function syncPlayLabels() {
  if ($("paceAVal")) $("paceAVal").textContent = formatPace(Number($("paceA").value));
  if ($("gradeAVal")) $("gradeAVal").textContent = `${Number($("gradeA").value).toFixed(1)}°`;
  if ($("cadAVal")) {
    const n = Number($("cadA").value);
    $("cadAVal").textContent = `${n >= 0 ? "+" : ""}${n}`;
  }
  if ($("durAVal")) $("durAVal").textContent = String($("durA").value);
  if ($("paceBVal")) $("paceBVal").textContent = formatPace(Number($("paceB").value));
  if ($("gradeBVal")) $("gradeBVal").textContent = `${Number($("gradeB").value).toFixed(1)}°`;
  if ($("cadBVal")) {
    const n = Number($("cadB").value);
    $("cadBVal").textContent = `${n >= 0 ? "+" : ""}${n}`;
  }
  if ($("durBVal")) $("durBVal").textContent = String($("durB").value);
}

function pickHeaviestRun(estimateRaw, personalRef, focusSite) {
  let best = runs[0];
  let bestLoad = -Infinity;
  for (const run of runs) {
    const sc = runScenario(run);
    const loads = normalizeToPersonal(estimateRaw(sc), personalRef);
    const dose = sessionDose(loads[focusSite], run.dur, Number($("massKg").value), $("surface").value);
    if (dose > bestLoad) {
      bestLoad = dose;
      best = run;
    }
  }
  heaviestRunKey = best.key;
  return best;
}

async function copyShareLink() {
  writeShareHash();
  const url = location.href;
  const status = $("shareStatus");
  try {
    await navigator.clipboard.writeText(url);
    if (status) {
      status.hidden = false;
      status.textContent = "Link skopiowany. Działa po odblokowaniu hasłem.";
      window.setTimeout(() => {
        status.hidden = true;
      }, 3200);
    }
  } catch {
    if (status) {
      status.hidden = false;
      status.textContent = `Skopiuj ręcznie: ${url}`;
    }
  }
}

function showBootError(err) {
  const msg = err?.message || String(err);
  console.error("TissueLoad boot/redraw failed:", err);
  const status = $("status");
  if (status) status.textContent = `Błąd JS: ${msg}`;
  const bridge = $("bridge");
  if (bridge) {
    bridge.innerHTML = `<p><strong>Coś się wysypało przy starcie.</strong></p>
      <p class="bridge-where">${msg}</p>
      <p class="bridge-where">Zrób twarde odświeżenie (Cmd+Shift+R). Jeśli wraca — otwórz konsolę i przepisz ten komunikat.</p>`;
  }
}

async function main() {
  const status = $("status");
  try {
    validateAllCitations();
  } catch (err) {
    showBootError(err);
    return;
  }
  let fittedEstimate = null;
  let extendedParams = null;
  let muscleProxyEstimate = null;
  const bits = [];
  try {
    const res = await fetch("./tissue_surrogate_ridge.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fittedEstimate = makeFittedPredictor(await res.json());
    bits.push("OpenSim OK");
  } catch (err) {
    bits.push(`OpenSim fallback (${err.message})`);
    $("backend").value = "heuristic";
  }
  try {
    muscleProxyEstimate = await loadMuscleProxyModel();
    bits.push("Model B2 DO OK");
  } catch (err) {
    bits.push(`Model B2 fallback (${err.message})`);
  }
  try {
    extendedParams = await loadExtendedModel();
    bits.push("Model B lit OK");
  } catch (err) {
    bits.push(`Model B lit fallback (${err.message})`);
  }
  status.textContent = bits.join(" · ");

  populateFocusSelect();
  let redrawFn = null;
  fitApi = initFitImport({
    getPrefCad: prefSpm,
    onChange: () => redrawFn?.(),
    onApply: ({ easyPace, prefCad, runs: imported }) => {
      if (easyPace != null && $("easyPace")) $("easyPace").value = String(easyPace);
      if (prefCad != null && $("prefCad")) $("prefCad").value = String(prefCad);
      const next = sanitizeRuns(imported);
      if (next) {
        runs = next;
        heaviestRunKey = runs[0].key;
        lastRunsStructure = "";
      }
      playManual = false;
      hideSessionBanner();
    },
  });
  const shared = applyShareParams(parseShareParams());
  let sessionMeta = { restored: false, fromLegacy: false, savedAt: null };
  if (!shared) {
    sessionMeta = loadSession();
  }
  // Re-fill options without wiping focus restored from share/session.
  populateFocusSelect($("focus")?.value);
  if (shared && !pendingFitStored) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(saved?.fit) && saved.fit.length) pendingFitStored = saved.fit;
    } catch {
      /* ignore */
    }
  }
  if (pendingFitStored) {
    const linkJump = shared ? decodeJumpParam(parseShareParams()?.get("fj")) : null;
    if (!shared || linkJump) {
      fitApi?.restore(pendingFitStored);
      if (linkJump && fitApi?.getJump()?.pct !== linkJump.pct) fitApi.setLinkJump(linkJump);
    }
  }
  pendingFitStored = null;

  const estimateRaw = (scenario) => {
    const backend = $("backend").value;
    const fn = backend === "fitted" && fittedEstimate ? fittedEstimate : estimateHeuristic;
    const model = fn({
      speedMps: scenario.speedMps,
      gradeDeg: scenario.gradeDeg,
      cadenceDeltaPct: scenario.cadenceDeltaPct,
    });
    const lit = estimateLiteratureSites(
      {
        speedMps: scenario.speedMps,
        gradeDeg: scenario.gradeDeg,
        cadenceDeltaPct: scenario.cadenceDeltaPct,
      },
      extendedParams || undefined
    );
    // Soft sites: B2 DO proxies where LOSO is usable; plantar stays literature
    // (plantar DO R² ≈ 0.05: too weak to prefer over lit pattern).
    const proxy = muscleProxyEstimate
      ? muscleProxyEstimate({
          speedMps: scenario.speedMps,
          gradeDeg: scenario.gradeDeg,
          cadenceDeltaPct: scenario.cadenceDeltaPct,
        })
      : {};
    const soft = {
      patellar: proxy.patellar ?? lit.patellar,
      rectus: proxy.rectus ?? lit.rectus,
      iliopsoas: proxy.iliopsoas ?? lit.iliopsoas,
      glute_med: proxy.glute_med ?? lit.glute_med,
      itb: proxy.itb ?? lit.itb,
      hamstring: proxy.hamstring ?? lit.hamstring,
      plantar: lit.plantar,
    };
    const bone = Object.fromEntries(BONE_SITES.map((s) => [s, lit[s]]));
    return mergeLoads(model, { ...soft, ...bone });
  };

  const redraw = () => {
    try {
      syncLabels();
      saveYou();
      const you = readYou();
      const personalRef = estimateRaw({
        speedMps: paceToMps(you.easyPace),
        gradeDeg: 0,
        cadenceDeltaPct: 0,
      });
      const focusValue = $("focus").value;
      const injury = injuryById(focusValue);
      // Temporary site resolve from easy loads (stable keys)
      const focusSite = resolveFocusSite(focusValue, normalizeToPersonal(personalRef, personalRef));

      // Paint the pain picker first so a later tip/model error never leaves "…"
      renderChips(focusValue);
      renderBridge(injury, focusSite);

      const heaviest = pickHeaviestRun(estimateRaw, personalRef, focusSite);
      lastHeaviestWhy = explainHeaviestRun(heaviest, you);
      writeLegacyFromRun(heaviest, "A");

      const a = runScenario(heaviest);
      const aRaw = estimateRaw(a);
      const aLoads = normalizeToPersonal(aRaw, personalRef);

      const tips = recommend(
        {
          speedMps: a.speedMps,
          gradeDeg: a.gradeDeg,
          cadSpm: a.cadSpm,
          loads: aLoads,
          pace: heaviest.pace,
          grade: heaviest.grade,
          cad: heaviest.cad,
          dur: heaviest.dur,
        },
        (args) => normalizeToPersonal(estimateRaw(args), personalRef),
        focusSite,
        you
      );
      const suggested = applyTipsToRun(heaviest, tips);
      lastSuggestedRun = suggested;
      if (!playManual) writeLegacyFromRun(suggested, "B");

      const b = readScenario("B");
      b.dur = Number($("durB").value);
      const bRaw = estimateRaw(b);
      const bLoads = normalizeToPersonal(bRaw, personalRef);
      const easyLoad = 1;
      const todayLoad = aLoads[focusSite];
      const suggestLoad = bLoads[focusSite];
      const doseToday = sessionDose(todayLoad, heaviest.dur, you.massKg, you.surface);
      const doseSuggest = sessionDose(suggestLoad, Number($("durB").value), you.massKg, you.surface);
      const vsEasy = pct(todayLoad, easyLoad);
      const vsSuggest = pct(suggestLoad, todayLoad);

      const verdict = buildVerdict({ focusSite, vsEasy, vsSuggest, injury });
      const verdictEl = $("verdict");
      if (verdictEl) {
        verdictEl.textContent = verdict.text;
        verdictEl.className = `verdict ${verdict.tone === "neutral" ? "" : verdict.tone}`.trim();
      }
      if ($("compareTitle")) {
        $("compareTitle").textContent = injury
          ? `Wynik dla: ${injury.short || injury.name}`
          : "Co z tego wynika";
      }

      renderRuns();
      syncLabels();
      syncPlayLabels();
      renderFocusCard(injury, focusSite);
      renderSnapshot({
        focusSite,
        injury,
        vsEasy,
        vsSuggest,
        tipsCount: tips.length || 1,
      });
      renderLoadMeter(vsEasy);
      renderPhysioCallout({ vsEasy, you, injury });
      renderTomorrowWorkout({
        heaviest,
        suggested: playManual
          ? {
              pace: Number($("paceB").value),
              grade: Number($("gradeB").value),
              cad: Number($("cadB").value),
              dur: Number($("durB").value),
            }
          : suggested,
        tips,
        vsSuggest,
        injury,
        focusSite,
      });
      renderTips(tips, focusSite, injury, vsEasy);
      renderBsiRtr(injury);
      renderDeltaBoard({
        focusSite,
        easyLoad,
        todayLoad,
        suggestLoad,
        doseToday,
        doseSuggest,
      });
      const fusedA = fuseRisk(buildFusedArgs(you, a, todayLoad, focusSite));
      const fusedB = fuseRisk(
        buildFusedArgs(
          you,
          { ...b, cadenceDeltaPct: b.cadenceDeltaPct, gradeDeg: b.gradeDeg },
          suggestLoad,
          focusSite
        )
      );
      renderFusedBoard({ fusedA, fusedB, focusSite });
      renderReality({ you, injury });
      renderBars(aLoads, bLoads, focusSite);
      if ($("toggleAll")) {
        $("toggleAll").textContent = showAllSites ? "Ukryj inne okolice" : "Pokaż inne okolice";
      }
      updateStickyOutcome({
        injury,
        vsEasy,
        tipsCount: tips.length || 1,
      });
      lastExportCtx = { you, injury, heaviest, vsEasy, focusSite };
      writeShareHash();
    } catch (err) {
      showBootError(err);
    }
  };

  redrawFn = redraw;

  for (const id of [
    "backend",
    "focus",
    "easyPace",
    "prefCad",
    "massKg",
    "surface",
    "kmWeek",
    "painNow",
    "painSince",
    "nightPain",
    "hard14",
    "strength14",
    "sleepBand",
    "restDays",
  ]) {
    $(id)?.addEventListener("input", () => {
      playManual = false;
      redraw();
    });
    $(id)?.addEventListener("change", () => {
      playManual = false;
      redraw();
    });
  }

  for (const id of ["paceA", "gradeA", "cadA", "durA"]) {
    $(id)?.addEventListener("input", () => {
      // A is driven by heaviest run; keep labels live if user peeks at step 5
      syncPlayLabels();
    });
  }

  for (const id of ["paceB", "gradeB", "cadB", "durB"]) {
    $(id)?.addEventListener("input", () => {
      playManual = true;
      redraw();
    });
    $(id)?.addEventListener("change", () => {
      playManual = true;
      redraw();
    });
  }

  document.body.addEventListener("input", (ev) => {
    const field = ev.target.closest("[data-run][data-field]");
    if (!field) return;
    const run = runs.find((r) => r.key === field.dataset.run);
    if (!run) return;
    run[field.dataset.field] = Number(field.value);
    playManual = false;
    redraw();
  });

  document.body.addEventListener("click", (ev) => {
    const viewBtn = ev.target.closest("[data-body-view]");
    if (viewBtn && viewBtn.classList.contains("body-view-btn")) {
      setBodyMapView(viewBtn.dataset.bodyView);
      return;
    }
    const bodyRegionBtn = ev.target.closest("[data-body-region]");
    if (bodyRegionBtn) {
      selectRegion(bodyRegionBtn.dataset.bodyRegion);
      showAllSites = false;
      playManual = false;
      redraw();
      return;
    }
    const regionBtn = ev.target.closest("[data-region]");
    if (regionBtn) {
      selectRegion(regionBtn.dataset.region);
      showAllSites = false;
      playManual = false;
      redraw();
      return;
    }
    const injuryBtn = ev.target.closest("[data-pick-injury]");
    if (injuryBtn) {
      $("focus").value = injuryBtn.dataset.pickInjury;
      showAllSites = false;
      playManual = false;
      redraw();
      return;
    }
    const tipChoiceBtn = ev.target.closest("[data-tip-choice][data-tip-kind]");
    if (tipChoiceBtn) {
      const kind = tipChoiceBtn.dataset.tipKind;
      const choice = tipChoiceBtn.dataset.tipChoice;
      if (tipChoices[kind] === choice) delete tipChoices[kind];
      else tipChoices[kind] = choice;
      if (lastRecipe && lastLeverTips.length) {
        renderTips(
          lastLeverTips,
          lastRecipe.focusSite,
          injuryById($("focus").value),
          lastRecipe.vsEasy
        );
        const snap = $("snapshot");
        if (snap) {
          const takenCount = Object.values(tipChoices).filter((c) => c === "take").length;
          const meta = snap.querySelector(".snapshot-meta");
          if (meta) {
            meta.querySelectorAll(".snapshot-chip.tip-live").forEach((n) => n.remove());
            if (takenCount) {
              const chip = document.createElement("span");
              chip.className = "snapshot-chip tip-live";
              chip.textContent = `w planie ${takenCount}`;
              meta.append(chip);
            }
          }
          const p = snap.querySelector("h3 + p");
          if (p) {
            p.textContent =
              takenCount > 0
                ? `W wiadomości: ${takenCount === 1 ? "1 zmiana" : tipCountLabel(takenCount)}. Trening na jutro jest powyżej — wyślij go sobie.`
                : `Trening na jutro jest gotowy powyżej. Tu tylko zaznaczasz, co ma wejść do wiadomości.`;
          }
        }
      }
      return;
    }
    const removeBtn = ev.target.closest("[data-remove-run]");
    if (removeBtn) {
      const key = removeBtn.dataset.removeRun;
      if (runs.length > 1) {
        runs = runs.filter((r) => r.key !== key);
        lastRunsStructure = "";
        playManual = false;
        redraw();
      }
      return;
    }
  });

  document.querySelectorAll("[data-easy-pace]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("easyPace").value = btn.dataset.easyPace;
      playManual = false;
      redraw();
    });
  });

  document.querySelectorAll("[data-run-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const easy = Number($("easyPace").value);
      const target = runs[0];
      if (!target) return;
      const kind = btn.dataset.runPreset;
      if (kind === "easyish") {
        Object.assign(target, { pace: easy, grade: 0, cad: 0, dur: 45, title: "Jak easy" });
      } else if (kind === "tempo") {
        Object.assign(target, {
          pace: Math.max(3.5, easy - 0.6),
          grade: 0,
          cad: 2,
          dur: 40,
          title: "Tempo / ostrzej",
        });
      } else if (kind === "downhill") {
        Object.assign(target, {
          pace: Math.max(3.5, easy - 0.2),
          grade: -3,
          cad: 0,
          dur: 45,
          title: "Zbieg",
        });
      } else if (kind === "long") {
        Object.assign(target, {
          pace: easy + 0.15,
          grade: 0,
          cad: 0,
          dur: 90,
          title: "Długi",
        });
      }
      lastRunsStructure = "";
      playManual = false;
      redraw();
    });
  });

  $("addRun")?.addEventListener("click", () => {
    if (runs.length >= 3) return;
    const n = runs.length + 1;
    const seed = runs[0];
    runs.push({
      key: `r${n}`,
      title: `Bieg ${n}`,
      pace: seed.pace,
      grade: seed.grade,
      cad: seed.cad,
      dur: seed.dur,
    });
    lastRunsStructure = "";
    playManual = false;
    redraw();
  });

  $("resetPlayFromSuggest")?.addEventListener("click", () => {
    if (lastSuggestedRun) writeLegacyFromRun(lastSuggestedRun, "B");
    playManual = true;
    redraw();
  });

  $("copyTodayToPlay")?.addEventListener("click", () => {
    const heavy = runs.find((r) => r.key === heaviestRunKey) || runs[0];
    writeLegacyFromRun(heavy, "B");
    playManual = true;
    redraw();
  });

  $("toggleAll").addEventListener("click", () => {
    showAllSites = !showAllSites;
    redraw();
  });

  $("copyShare")?.addEventListener("click", () => {
    copyShareLink();
  });
  $("copyShareResults")?.addEventListener("click", () => {
    copyShareLink();
  });
  $("copyRecipe")?.addEventListener("click", () => {
    copyRecipeText();
  });
  $("shareTomorrow")?.addEventListener("click", () => {
    shareTomorrowPlan();
  });
  $("shareWhatsApp")?.addEventListener("click", () => {
    shareTomorrowPlan({ whatsapp: true });
  });
  const flashPhysioStatus = (msg) => {
    for (const id of ["physioShareStatus", "recipeCopyStatus"]) {
      const status = $(id);
      if (!status) continue;
      status.hidden = false;
      status.textContent = msg;
      window.setTimeout(() => {
        status.hidden = true;
      }, 3600);
    }
  };
  $("copyPhysio")?.addEventListener("click", () => {
    copyPhysioText();
  });
  $("copyPhysioPrimary")?.addEventListener("click", () => {
    copyPhysioText();
  });
  $("copySharePhysio")?.addEventListener("click", async () => {
    writeShareHash();
    const url = `${location.origin}${location.pathname}${location.search}${location.hash}`;
    try {
      await navigator.clipboard.writeText(url);
      flashPhysioStatus("Link do wyniku skopiowany. Wyślij fizjo razem z notatką.");
    } catch {
      flashPhysioStatus(url);
    }
  });
  document.body.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-share-tomorrow]")) {
      shareTomorrowPlan();
      return;
    }
    if (ev.target.closest("[data-share-whatsapp]")) {
      shareTomorrowPlan({ whatsapp: true });
    }
  });
  $("loadExample")?.addEventListener("click", () => {
    applyExampleScenario();
    populateFocusSelect("pfps");
    loadAnatBodyMap(bodyMapView);
    renderRuns(true);
    redraw();
    $("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("sessionKeep")?.addEventListener("click", () => {
    hideSessionBanner();
  });
  $("sessionClear")?.addEventListener("click", () => {
    resetToDefaults();
    hideSessionBanner();
    populateFocusSelect("pfps");
    loadAnatBodyMap(bodyMapView);
    renderRuns(true);
    redraw();
    $("step-pain")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  window.addEventListener(
    "scroll",
    () => {
      const bar = $("stickyOutcome");
      const results = $("results");
      if (!bar || bar.hidden === undefined || !results) return;
      if (!bar.querySelector("a")?.textContent?.startsWith("Wynik:")) return;
      const nearResults = results.getBoundingClientRect().top < window.innerHeight * 0.55;
      bar.hidden = nearResults;
    },
    { passive: true }
  );

  window.addEventListener("hashchange", () => {
    if (applyShareParams(parseShareParams())) {
      lastRunsStructure = "";
      renderRuns(true);
      redraw();
    }
  });

  document.body.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    const path = ev.target.closest?.("svg.anat-body .region[data-body-region]");
    if (!path) return;
    ev.preventDefault();
    selectRegion(path.dataset.bodyRegion);
    showAllSites = false;
    playManual = false;
    redraw();
  });

  initFlowProgressSpy();
  loadAnatBodyMap(bodyMapView);
  renderRuns(true);
  redraw();
  if (sessionMeta.restored && !shared) {
    showSessionBanner(sessionMeta);
  }
}

function initFlowProgressSpy() {
  const nav = $("flowProgress");
  if (!nav || typeof IntersectionObserver !== "function") return;
  const links = [...nav.querySelectorAll("a[href^='#']")];
  if (!links.length) return;
  const sections = links
    .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
    .filter(Boolean);
  const setActive = (id) => {
    links.forEach((a) => {
      a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) setActive(visible[0].target.id);
    },
    { rootMargin: "-18% 0px -52% 0px", threshold: [0.12, 0.35, 0.6] }
  );
  sections.forEach((s) => io.observe(s));
  setActive(sections[0]?.id || "step-pain");
}

main().catch(showBootError);
