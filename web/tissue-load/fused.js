/**
 * Browser port of cadence_study.fused_risk. explainable overload index.
 * Tissue points use the UI's already-normalized relative load (Model A / B2 / lit).
 * Not a validated injury-onset predictor.
 */

const LEVEL_LABEL = {
  low: "spokojnie",
  elevated: "podwyższony",
  high: "wysoki",
  urgent: "pilny",
};

const PAIN_MAP = {
  none: { painDays: 0, impact: "none" },
  warmup: { painDays: 3, impact: "run_through" },
  during: { painDays: 7, impact: "reduced" },
  after: { painDays: 4, impact: "run_through" },
};

export function mapPainNow(painNow) {
  return PAIN_MAP[painNow] || PAIN_MAP.none;
}

function tissuePoints(relLoad, { cadenceDeltaPct = 0, gradeDeg = 0, focusSite = "any" } = {}) {
  const rel = Number(relLoad) || 1;
  const excess = Math.max(0, rel - 0.95);
  let points = Math.min(35, excess * 80);
  if (cadenceDeltaPct >= 0.075) points *= 0.85;
  const reasons = [];
  if (rel >= 1.15) {
    reasons.push(
      `Scenariusz techniki podbija okolicę (${focusSite}, wskaźnik ${rel.toFixed(2)}).`
    );
  }
  if (cadenceDeltaPct <= -0.05) {
    reasons.push("Niższa kadencja zwykle ↑ obciążenie stawów/ścięgien.");
  }
  if (
    gradeDeg >= 3 &&
    ["achilles", "tibia", "hamstring", "patellar", "rectus", "iliopsoas"].includes(
      focusSite
    )
  ) {
    reasons.push("Podbiegi dokładają tej okolicy.");
  }
  if (
    gradeDeg <= -3 &&
    ["pfj", "itb", "glute_med", "plantar", "metatarsal"].includes(focusSite)
  ) {
    reasons.push("Zbiegi dokładają tej okolicy.");
  }
  return { points, reasons };
}

function loadPoints({
  kmWeek = "similar",
  hardSessions14d = 1,
  longestVsTypical = "similar",
  events = [],
} = {}) {
  let pts = 0;
  const reasons = [];
  const kmMap = {
    down: 0,
    similar: 2,
    up_10_20: 8,
    up_20_40: 16,
    up_40: 24,
    chaos: 14,
  };
  pts += kmMap[kmWeek] ?? 4;
  if (kmWeek === "up_20_40" || kmWeek === "up_40") {
    reasons.push("Wyraźny skok kilometrażu w ostatnich 7 dniach.");
  }
  if (kmWeek === "chaos") {
    reasons.push("Nieregularny lub powrotny kilometraż: trudniejsza adaptacja.");
  }

  const hs = Math.max(0, Math.min(6, Number(hardSessions14d) || 0));
  pts += hs * 3.5;
  if (hs >= 3) {
    reasons.push(`Dużo ostrych treningów w ostatnich 2 tyg. (${hs}×).`);
  }

  const longMap = {
    none: 0,
    shorter: 0,
    similar: 1,
    up_10_20: 5,
    up_20_40: 10,
    up_40: 14,
  };
  pts += longMap[longestVsTypical] ?? 2;
  if (longestVsTypical === "up_20_40" || longestVsTypical === "up_40") {
    reasons.push("Long wyraźnie dłuższy niż typowy.");
  }

  const eventW = {
    new_shoes: 4,
    km_spike: 6,
    first_quality: 7,
    first_hills: 6,
    race: 5,
    return_7d: 8,
  };
  for (const e of events) {
    if (eventW[e]) pts += eventW[e];
  }
  if (events.includes("return_7d")) {
    reasons.push("Powrót po ≥7 dniach przerwy + obciążenie.");
  }
  if (events.includes("first_quality")) {
    reasons.push("Pierwszy ostry trening po dłuższej przerwie.");
  }
  if (events.includes("new_shoes")) {
    reasons.push("Nowe buty w większości biegów.");
  }

  return { points: Math.min(40, pts), reasons };
}

function symptomPoints({ painDays = 0, priorInjury12m = false, trainingImpact = "none" } = {}) {
  let pts = 0;
  const reasons = [];
  const pd = Math.max(0, Math.min(14, Number(painDays) || 0));
  if (pd >= 1) {
    pts += Math.min(25, 4 + pd * 1.8);
    reasons.push(`Ból związany z bieganiem przez ${pd} dni w ostatnich 14.`);
  }
  if (priorInjury12m) {
    pts += 6;
    reasons.push("Kontuzja ograniczająca trening w ostatnich 12 mies.");
  }
  const impact = {
    none: 0,
    run_through: 4,
    reduced: 8,
    missed_2: 12,
    break: 14,
    returning: 7,
  };
  pts += impact[trainingImpact] ?? 0;
  if (trainingImpact === "missed_2" || trainingImpact === "break") {
    reasons.push("Dolegliwość już zmienia / zatrzymuje trening.");
  }
  return { points: Math.min(35, pts), reasons };
}

function capacityAdjustment({
  strengthSessions14d = 1,
  sleepBand = "7_8",
  restDaysPerWeek = 2,
} = {}) {
  let adj = 0;
  const reasons = [];
  const st = Math.max(0, Math.min(4, Number(strengthSessions14d) || 0));
  if (st === 0) {
    adj += 5;
    reasons.push("Brak ćwiczeń siłowych w 2 tyg. (słabszy bufor).");
  } else if (st >= 2) {
    adj -= 6;
    reasons.push("Ćwiczenia siłowe ≥2× w 2 tyg.: lepszy bufor.");
  }

  if (sleepBand === "lt6") {
    adj += 5;
    reasons.push("Sen zwykle <6 h.");
  } else if (sleepBand === "7_8" || sleepBand === "gt8") {
    adj -= 2;
  }

  const rest = Math.max(0, Math.min(5, Number(restDaysPerWeek) || 0));
  if (rest === 0) {
    adj += 5;
    reasons.push("Brak dni bez biegania w typowym tygodniu.");
  } else if (rest >= 2) {
    adj -= 3;
  }

  return { adj, reasons };
}

function levelFromScore(score, symptomHeavy) {
  if (score >= 75 || (symptomHeavy && score >= 60)) return "urgent";
  if (score >= 55) return "high";
  if (score >= 35) return "elevated";
  return "low";
}

function actionsFor(level, focusSite) {
  const focus = focusSite || "okolicy";
  const base = {
    low: [
      "Kontynuuj plan; trzymaj ≥1–2 easy + rozsądny long.",
      "Rozważ +5–10 kroków/min na easy jako profilaktykę.",
    ],
    elevated: [
      "W tym tygodniu bez skoku km i bez kolejnych ostrych treningów.",
      `Jeśli zmieniasz technikę: +8–10 kroków/min, zwłaszcza przy ${focus}.`,
      "Zrób 1–2 sesje ćwiczeń bioder / core.",
    ],
    high: [
      "Obniż kilometraż o ~20–30% i wyłącz ostre treningi na 7–14 dni.",
      "Zostaw tylko spokojne biegi + lekką siłę; obserwuj ból 24–48 h po.",
      "Przy bólu narastającym lub w spoczynku: konsultacja z fizjoterapeutą.",
    ],
    urgent: [
      "Priorytet: odciążenie i konsultacja fizjo/lekarza, nie kolejny ostry trening.",
      "Nie wracaj do biegania przy bólu >48 h lub kuleniu.",
      "Wróć do treningu dopiero po jasnym planie obciążenia.",
    ],
  };
  return base[level] || base.elevated;
}

/**
 * @param {object} args
 * @param {number} args.relLoad - personal relative tissue load for focus site
 */
export function fuseRisk({
  relLoad,
  focusSite = "any",
  cadenceDeltaPct = 0,
  gradeDeg = 0,
  kmWeek = "similar",
  hardSessions14d = 1,
  longestVsTypical = "similar",
  events = [],
  painDays = 0,
  priorInjury12m = false,
  trainingImpact = "none",
  strengthSessions14d = 1,
  sleepBand = "7_8",
  restDaysPerWeek = 2,
} = {}) {
  const tissue = tissuePoints(relLoad, { cadenceDeltaPct, gradeDeg, focusSite });
  const load = loadPoints({ kmWeek, hardSessions14d, longestVsTypical, events });
  const symptoms = symptomPoints({ painDays, priorInjury12m, trainingImpact });
  const capacity = capacityAdjustment({
    strengthSessions14d,
    sleepBand,
    restDaysPerWeek,
  });

  const raw = tissue.points + load.points + symptoms.points + capacity.adj;
  const score = Math.round(Math.max(0, Math.min(100, raw)));
  const symptomHeavy =
    painDays >= 6 || trainingImpact === "missed_2" || trainingImpact === "break";
  const level = levelFromScore(score, symptomHeavy);
  let reasons = [
    ...tissue.reasons,
    ...load.reasons,
    ...symptoms.reasons,
    ...capacity.reasons,
  ];
  if (!reasons.length) {
    reasons = ["Brak silnych red-flagów w podanych sygnałach."];
  }

  return {
    score0_100: score,
    level,
    levelLabel: LEVEL_LABEL[level] || level,
    components: {
      tissue_0_35: Math.round(tissue.points * 10) / 10,
      load_0_40: Math.round(load.points * 10) / 10,
      symptoms_0_35: Math.round(symptoms.points * 10) / 10,
      capacity_adj: Math.round(capacity.adj * 10) / 10,
    },
    reasons,
    actions: actionsFor(level, focusSite),
    disclaimer:
      "Indeks przeciążenia (technika × load × objawy × pojemność). Nie walidowany model onset i nie diagnoza.",
  };
}

export { LEVEL_LABEL };
