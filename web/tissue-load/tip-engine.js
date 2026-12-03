/**
 * Deterministic tip engine (no LLM). Pure inputs/outputs for evals.
 * Van Hooren levers + Barton cadence + Frandsen jump + volume + recovery (sleep/rest/strength).
 */
import { LEVER_CITE_IDS } from "./citations.js?v=20261202c";

const SURFACE_MULT = { soft: 0.92, road: 1.0, track: 1.05 };

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function paceToMps(paceMinPerKm) {
  return 1000 / (paceMinPerKm * 60);
}

function formatPace(paceMinPerKm) {
  const totalSec = Math.round(Number(paceMinPerKm) * 60);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

function pct(a, b) {
  if (!b) return NaN;
  return (100 * (a - b)) / b;
}

export function siteWhy(focusSite, kind) {
  const map = {
    cadence: {
      pfj: "krótszy krok zwykle odciąża przód kolana (biomechanika); to dźwignia obciążenia, nie udowodniona profilaktyka",
      itb: "częstszy krok bywa łagodniejszy na zbiegu, ale czynniki ryzyka ITBS w badaniach są sprzeczne — nie stawiaj tego przed objętością",
      glute_med: "krótszy krok mniej „zapada” biodro; przy GTPS ważniejsze są km i unikanie kompresji niż sama kadencja",
      plantar: "+5% kadencji obniża obciążenie pięty i śródstopia (Wellenkotter 2014)",
      metatarsal: "mniej szarpania przodem stopy przy każdym kroku",
      tibia: "niższe tempo lądowania na goleń; przy MTSS/BSI i tak najpierw objętość i regeneracja",
      achilles:
        "wyższa kadencja bywa łagodniejsza na szczyt obciążenia Achillesa; skumulowanie na km bywa mieszane — nie zastępuje objętości",
      patellar: "mniej gwałtownego obciążenia ścięgna; nadal najpierw pilnuj skoku kilometrów",
      rectus: "mniej długiego kroku i „high knees” na ostro (częściej sprint/kopnięcie niż same km)",
      iliopsoas: "krótszy krok mniej szarpie zginaczem przy szybkości",
      hamstring: "kadencja to dodatek; przy PHT najpierw mniej podbiegów i tempa (Nasser)",
      femoral_neck: "przy podejrzeniu BSI biodra technika nie leczy — diagnostyka i odciążenie",
      default:
        "wyższa kadencja bywa dźwignią obciążenia w labie; dowody, że sama zapobiega kontuzjom, są słabe",
    },
    downhill: {
      pfj: "zbieg mocno podbija obciążenie przodu kolana",
      itb: "zbieg zmniejsza zgięcie kolana przy lądowaniu i sprzyja tarciu ITB (Orchard 1996)",
      glute_med: "zbieg mocniej obciąża bok biodra",
      plantar: "hamowanie na zbiegu mocno obciąża łuk",
      metatarsal: "zbieg i twarde hamowanie dokłada śródstopiu",
      tibia:
        "przy stromym zbiegu wewnętrzne obciążenie piszczeli bywa niższe (Rice 2024); Van Hooren i tak ostrzegał przy innych wskaźnikach — nie traktuj zbiegu jako „lekcji” na BSI",
      default: "zbieg dokłada tej okolicy",
    },
    uphill: {
      achilles: "podbieg mocno ciągnie Achillesa",
      tibia: "podbieg od ok. +10% nachylenia wyraźnie podbija wewnętrzne obciążenie piszczeli (Rice 2024)",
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
      tibia: "kość i MTSS: najgorzej znoszą skok km/ostrych naraz; ustawienie stopy bywa ważniejsze niż sama kadencja",
      metatarsal: "kości śródstopia: najpierw objętość i regeneracja, potem tempo",
      femoral_neck:
        "BSI biodra jest rzadkie, ale high-risk: najpierw diagnostyka i odciążenie, nie „lepszy krok” (Bernstein 2022)",
      pfj: "Nielsen 2014: skok dystansu (>~30%/tydzień) wiąże się z kontuzjami „dystansowymi” jak PFPS — mimo lepszego kroku",
      itb: "ITBS jest w klasie volume-related (Nielsen): pilnuj skoku km zanim „naprawiasz” technikę",
      glute_med: "GTPS/gluteal: skok km i kompresja (zbieg, wąski krok) ważniejsze niż sama kadencja",
      patellar: "ścięgno rzepki: klasa volume-related — jedna zmienna naraz (km albo tempo)",
      achilles: "ścięgno lubi stopniowanie: jedna zmienna naraz (czas, tempo albo góry)",
      hamstring: "PHT: najpierw mniej podbiegów/tempa i siedzenia na twardym; nie szukaj magicznej kadencji",
      default: "skok kilometrów lub ostrych treningów często boli bardziej niż sam sposób biegu",
    },
    sleep: {
      default:
        "U biegaczy słaba jakość snu wiązała się z RRI (Goldberg 2025, HRR≈1.36); w endurance krótki sen (<7 h) też podbijał ryzyko z opóźnieniem ~14 dni (Johnston)",
      tibia: "kość regeneruje się w nocy — zły sen to zły moment na skok km/ostrych",
      metatarsal: "BSI stopy: regeneracja i sen ważniejsze niż „lepszy krok”",
      femoral_neck: "przy high-risk BSI biodra sen i odciążenie są przed dźwigniami techniki",
    },
    rest: {
      default:
        "U endurance sportowców <2 dni bez treningu/tyg. mocno podbijało urazy przeciążeniowe (Ristolainen 2014)",
      tibia: "MTSS/BSI: dni bez biegania to część planu, nie „strata formy”",
      metatarsal: "kości śródstopia potrzebują dni bez powtarzalnego loadu",
      femoral_neck: "BSI biodra: rest days nie zastępują diagnostyki, ale bez nich nie ma sensu „naprawiać” techniki",
    },
    strength: {
      default:
        "Siła bywa buforem, ale u biegaczy programy bez nadzoru często nie obniżają RRI (Wu 2024) — cel: 1–2 krótkie, regularne sesje bioder/core",
      pfj: "edukacja obciążenia + prosta siła bioder bywa tak skuteczna jak dokładanie techniki (Esculier)",
      glute_med: "GTPS: siła odwodzicieli + zarządzanie loadem, nie sama kadencja",
    },
  };
  return map[kind]?.[focusSite] || map[kind]?.default || "";
}

const BSI_SITES = new Set(["tibia", "metatarsal", "femoral_neck"]);
/** Nielsen 2014 distance-related injury class — volume tips get priority boost. */
const DISTANCE_CLASS_SITES = new Set(["pfj", "itb", "tibia", "glute_med", "patellar"]);
/**
 * Sites where +cadence has clearer *load* support in lab.
 * Not a claim of injury prevention (Anderson 2022 / Correia 2024 ceiling).
 */
const CADENCE_PRIORITY_SITES = new Set(["pfj", "itb", "tibia"]);

/** Which levers matter most for this tissue (deep PubMed + recovery pass 2026-12). */
export function leverPriority(focusSite) {
  const table = {
    // Esculier: load/education; Nielsen 2014: PFPS distance-class; downhill still mechanical
    pfj: ["downhill", "volume", "rest", "pace", "sleep", "cadence", "duration", "strength"],
    // Orchard downhill + Nielsen volume-class; cadence BRFs conflicting (Willwacher 2022)
    itb: ["downhill", "volume", "rest", "pace", "duration", "sleep", "cadence", "strength"],
    // Grimaldi 2024: education/load; Kakouris: uncommon vs knee — volume first, cadence last
    glute_med: ["volume", "rest", "downhill", "pace", "sleep", "duration", "strength", "cadence"],
    // Tessutti/Hong + Wellenkotter; plantar often pace-class too
    plantar: ["surface", "volume", "rest", "cadence", "pace", "sleep", "downhill", "duration"],
    metatarsal: ["volume", "rest", "sleep", "surface", "pace", "duration", "cadence", "downhill"],
    // Rice uphill; cadence after volume/surface (MTSS alignment >> gait cue)
    tibia: ["volume", "rest", "sleep", "pace", "uphill", "surface", "duration", "cadence", "downhill"],
    achilles: ["uphill", "pace", "volume", "rest", "duration", "sleep", "cadence", "strength"],
    patellar: ["volume", "rest", "uphill", "pace", "duration", "sleep", "cadence", "strength"],
    // Prox RF SR: kicking/sprint, not mileage — pace/uphill before volume
    rectus: ["uphill", "pace", "duration", "rest", "cadence", "volume", "sleep", "strength"],
    iliopsoas: ["uphill", "pace", "volume", "rest", "duration", "sleep", "cadence", "strength"],
    // Nasser: cut speed/uphill + load education; cadence last
    hamstring: ["uphill", "pace", "volume", "rest", "duration", "sleep", "strength", "cadence"],
    // Bernstein: rare high-risk — recovery before gait
    femoral_neck: ["volume", "rest", "sleep", "duration", "pace", "uphill"],
  };
  return table[focusSite] || ["volume", "rest", "pace", "sleep", "duration", "cadence", "strength"];
}

/** Dose delta from switching current surface → soft, using SURFACE_MULT. */
function surfaceDoseDelta(surface) {
  const now = SURFACE_MULT[surface] || 1;
  const soft = SURFACE_MULT.soft;
  return ((soft / now) - 1) * 100;
}

export function recommendTips({
  current,
  estimateFn,
  focusSite,
  you = null,
  jump = null,
  prefSpm = 170,
  surfaceFallback = "road",
} = {}) {
  const tips = [];
  const base = prefSpm;
  const easyPace = you?.easyPace ?? 5.3;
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
  const surface = you?.surface || surfaceFallback;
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

  // 7) Weekly volume / hard sessions — Nielsen distance-class + BSI volume-first
  if (you) {
    const distanceClass = DISTANCE_CLASS_SITES.has(focusSite);
    const volRank = (raw) => raw - rankBonus("volume") - (distanceClass ? 1.25 : 0);
    if (you.kmWeek === "up_40" || you.kmWeek === "up_20_40") {
      const raw = you.kmWeek === "up_40" ? (isBsi ? -12 : -9) : isBsi ? -8 : -6.5;
      tips.push({
        kind: "volume",
        text:
          you.kmWeek === "up_40"
            ? isBsi
              ? "Wróć do ~70% normy km na 7–14 dni; bez ostrych i bez nowych gór"
              : "Wstrzymaj skok km: wróć bliżej swojej normy na 7–10 dni"
            : isBsi
              ? "Przy +20–40% km: tylko easy, płasko; nie dokładaj tempa ani dystansu naraz"
              : distanceClass
                ? "Skok dystansu często wraca ból w tej okolicy: albo mniej km, albo mniej tempa — nie oba"
                : "Zmieniaj jedną rzecz: albo mniej km, albo mniej tempa — nie oba naraz",
        why: siteWhy(focusSite, "volume"),
        delta: volRank(raw),
        rawDelta: raw,
        apply: null,
      });
    } else if (you.kmWeek === "up_10_20" && (isBsi || distanceClass)) {
      tips.push({
        kind: "volume",
        text: isBsi
          ? "Lekki wzrost km OK, ale trzymaj tempo przy easy i unikaj ostrych podbiegów"
          : "Lekki wzrost km: trzymaj easy i nie dokładaj ostrych w tym samym tygodniu",
        why: siteWhy(focusSite, "volume"),
        delta: volRank(-4.5),
        rawDelta: -4.5,
        apply: null,
      });
    } else if (you.hard14 >= 3) {
      const raw = isBsi ? -7 : distanceClass ? -6.2 : -5.5;
      tips.push({
        kind: "volume",
        text: isBsi
          ? "Wytnij wszystkie ostre na 7–10 dni; zostaw krótkie easy"
          : "Wytnij 1 ostry trening w najbliższych 7–10 dniach (zostaw easy)",
        why: siteWhy(focusSite, "volume"),
        delta: volRank(raw),
        rawDelta: raw,
        apply: null,
      });
    }
  }

  // 8) Single-session jump (Frandsen 2025), only when a .fit import or shared link carries one.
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

  // 9) Recovery capacity — sleep / rest days / strength (not OpenSim tissue deltas).
  if (you) {
    const loadSpike =
      you.kmWeek === "up_20_40" || you.kmWeek === "up_40" || Number(you.hard14) >= 3;
    const spikeBoost = loadSpike ? 1.5 : 0;
    const restDays = Number(you.restDays);
    if (restDays === 0) {
      const raw = -9.5 - spikeBoost;
      tips.push({
        kind: "rest",
        text: isBsi
          ? "Wstaw ≥2 dni bez biegania w tym tygodniu (kość potrzebuje regeneracji)"
          : "Wstaw ≥2 dni bez biegania w typowym tygodniu",
        why: siteWhy(focusSite, "rest"),
        delta: raw - rankBonus("rest"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    } else if (restDays === 1) {
      const raw = -6 - spikeBoost * 0.5;
      tips.push({
        kind: "rest",
        text: "Dokładaj drugi dzień bez biegania (cel ≥2 / tydzień)",
        why: siteWhy(focusSite, "rest"),
        delta: raw - rankBonus("rest"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    }

    const sleepQuality = you.sleepQuality || "mixed";
    if (sleepQuality === "poor") {
      const raw = -8.5 - spikeBoost;
      tips.push({
        kind: "sleep",
        text: you.sleepBand === "lt6" || you.sleepBand === "6_7"
          ? "Najpierw jakość i ≥7 h snu przez 10–14 nocy — dopiero potem dokładaj km/ostre"
          : "Popraw jakość snu (stałe godziny, mniej ekranu wieczorem) zanim dokładasz km/ostre",
        why: siteWhy(focusSite, "sleep"),
        delta: raw - rankBonus("sleep"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    } else if (you.sleepBand === "lt6") {
      const raw = -8 - spikeBoost;
      tips.push({
        kind: "sleep",
        text: "Celuj w ≥7 h snu przez kolejne 10–14 nocy zanim dokładasz km/ostre",
        why: siteWhy(focusSite, "sleep"),
        delta: raw - rankBonus("sleep"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    } else if (you.sleepBand === "6_7" || you.sleepBand === "variable") {
      const raw = (you.sleepBand === "variable" ? -4.5 : -5.5) - spikeBoost * 0.5;
      tips.push({
        kind: "sleep",
        text:
          you.sleepBand === "variable"
            ? "Ustabilizuj ilość snu (stałe godziny) — nieregularność utrudnia regenerację"
            : "Dopnij sen bliżej ≥7 h (strefa 6–7 h to słabszy bufor regeneracji)",
        why: siteWhy(focusSite, "sleep"),
        delta: raw - rankBonus("sleep"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    }

    if (Number(you.strength14) === 0 && focusSite !== "femoral_neck") {
      const raw = -4.2;
      tips.push({
        kind: "strength",
        text: "Dodaj 1–2 krótkie sesje siły bioder/core w tym tygodniu (lepiej regularnie niż „raz na zawsze”)",
        why: siteWhy(focusSite, "strength"),
        delta: raw - rankBonus("strength"),
        rawDelta: raw,
        noRelief: true,
        apply: null,
      });
    }
  }

  tips.sort((a, b) => a.delta - b.delta);
  const seen = new Set();
  const unique = [];
  const softKinds = new Set(["volume", "surface", "jump", "sleep", "rest", "strength"]);
  for (const t of tips) {
    if (t.rawDelta >= -1 && !softKinds.has(t.kind)) continue;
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

export { SURFACE_MULT };
