/**
 * Deterministic tip engine (no LLM). Pure inputs/outputs for evals.
 * Van Hooren levers + Barton cadence + Frandsen jump + volume heuristics.
 */
import { LEVER_CITE_IDS } from "./citations.js?v=20261201d";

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
      pfj: "krótszy krok zwykle odciąża przód kolana",
      itb: "częstszy krok bywa łagodniejszy przy bólu boku kolana, zwłaszcza na zbiegu",
      glute_med: "krótszy krok mniej „zapada” biodro w bok",
      plantar: "+5% kadencji obniża obciążenie pięty i śródstopia (Wellenkotter 2014)",
      metatarsal: "mniej szarpania przodem stopy przy każdym kroku",
      tibia: "niższe tempo lądowania na goleń",
      achilles:
        "wyższa kadencja bywa łagodniejsza na szczyt obciążenia Achillesa; skumulowanie na km bywa mieszane — nie zastępuje objętości",
      patellar: "mniej gwałtownego obciążenia ścięgna rzepki",
      rectus: "mniej długiego kroku i „high knees” na ostro",
      iliopsoas: "krótszy krok mniej szarpie zginaczem przy szybkości",
      hamstring: "krótszy krok mniej rozciąga przyczep przy przyspieszeniu",
      femoral_neck: "delikatniejszy krok przy podejrzeniu złamania zmęczeniowego: tylko jako orientacja",
      default: "wyższa liczba kroków na minutę zwykle zmniejsza skumulowane obciążenie",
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

/** Which levers matter most for this tissue (Van Hooren + Rice + Esculier + RTR). */
export function leverPriority(focusSite) {
  const table = {
    // Downhill ↑ PFJ; speed ↑ PFJ/AT (Starbuck); Esculier: load education ≥ gait alone
    pfj: ["downhill", "pace", "volume", "cadence", "duration"],
    // Orchard: downhill friction; Nielsen 2013b: ITBS ~ volume injury; cadence ↓ hip add
    itb: ["downhill", "volume", "cadence", "pace", "duration"],
    // Grimaldi: compression in adduction; hills/volume; cadence may reduce hip add
    glute_med: ["volume", "downhill", "cadence", "pace", "duration"],
    // Plantar pressure ↓ on grass; tartan linked to heel pain (Takahashi)
    // Tessutti/Hong surfaces; Wellenkotter cadence ↓ plantar load; Nielsen: pace injury
    plantar: ["surface", "cadence", "volume", "pace", "downhill", "duration"],
    metatarsal: ["volume", "surface", "pace", "cadence", "downhill", "duration"],
    // Rice 2024: uphill ≥+10% ↑ tibial load; steep downhill ↓ — demote downhill vs Van Hooren-only reading
    tibia: ["volume", "pace", "uphill", "surface", "duration", "cadence", "downhill"],
    // Uphill ↑ Achilles; speed ↑ (Starbuck/Van Hooren); cadence peak≠cumulative (Willy); Lorimer: training errors
    achilles: ["uphill", "pace", "volume", "duration", "cadence"],
    // Nielsen 2013b: patellar tendinopathy ~ volume; uphill/speed still load quads
    patellar: ["volume", "uphill", "pace", "cadence", "duration"],
    rectus: ["uphill", "pace", "duration", "cadence", "volume"],
    // Anderson/Rauseo: load jump + hip flexion demand (hills/speed)
    iliopsoas: ["uphill", "volume", "pace", "duration", "cadence"],
    // Goom: uphill/speed + sitting; cadence mixed for PHT — volume/load first
    hamstring: ["uphill", "volume", "pace", "duration", "cadence"],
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

export { SURFACE_MULT };
