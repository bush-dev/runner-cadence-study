/**
 * Pure helpers for the physiotherapist handoff note / callouts.
 * Kept free of DOM so node:test can evaluate behaviour without a browser.
 */
import { injuryById } from "./injuries.js";
import { formatOntologyNoteLines, ontologyFor } from "./ontology.js";

export const PAIN_NOW_LABELS = {
  none: "bez bólu w trakcie",
  warmup: "ból na rozgrzewce, potem lżej",
  during: "ból w trakcie biegu",
  after: "ból głównie po biegu",
};

export const PAIN_SINCE_LABELS = {
  none: "bez objawów / nie podano",
  lt1w: "mniej niż tydzień",
  "1_4w": "1-4 tygodnie",
  "1_3m": "1-3 miesiące",
  gt3m: "ponad 3 miesiące",
};

export const KM_WEEK_LABELS = {
  down: "mniej km niż zwykle",
  similar: "podobna objętość",
  up_10_20: "lekki wzrost km (+10-20%)",
  up_20_40: "większy wzrost km (+20-40%)",
  up_40: "duży skok km (+40%+)",
};

export const SLEEP_LABELS = {
  lt6: "poniżej 6 h",
  "6_7": "6-7 h",
  "7_8": "7-8 h",
  gt8: "powyżej 8 h",
  variable: "różnie",
};

export const SLEEP_QUALITY_LABELS = {
  good: "dobrze / spokojnie",
  mixed: "średnio / różnie",
  poor: "źle / niespokojnie",
};

export const SURFACE_LABELS = {
  soft: "las / miękko",
  road: "asfalt",
  track: "tarta / twarde",
};

/** @returns {"bone"|"night"|"during"|"long"|null} */
export function physioCalloutKind(you = {}, injury = null) {
  if (injury?.category === "bone") return "bone";
  if (you.nightPain === "yes") return "night";
  if (you.painNow === "during") return "during";
  const long = you.painSince === "gt3m" || you.painSince === "1_3m";
  if (long && you.painNow && you.painNow !== "none") return "long";
  return null;
}

/**
 * @param {{ you?: object, injury?: object|null, jump?: {flag?: boolean, distKm?: number, refKm?: number, pct?: number}|null }} input
 * @returns {string[]}
 */
export function collectPhysioFlags({ you = {}, injury = null, jump = null } = {}) {
  const flags = [];
  const onto = ontologyFor(injury?.id);
  if (injury?.category === "bone" || onto?.redFlag) {
    flags.push("Kategoria kości / BSI / red flag ontologii: narzędzie nie prowadzi powrotu samodzielnie.");
  }
  if (you.nightPain === "yes") {
    flags.push("Ból w nocy albo w spoczynku (czerwona flaga).");
  }
  if (you.painNow === "during") {
    flags.push("Ból w trakcie biegu.");
  }
  if (you.painSince === "gt3m") {
    flags.push("Objawy trwają ponad 3 miesiące.");
  } else if (you.painSince === "1_3m") {
    flags.push("Objawy trwają 1-3 miesiące.");
  }
  if (jump?.flag) {
    flags.push(
      `Skok pojedynczej sesji: ostatni długi ${jump.distKm} km vs max 30 dni ${jump.refKm} km (+${jump.pct}%, Frandsen 2025).`
    );
  }
  return flags;
}

/**
 * Required section headers in the clinician plain-text note.
 * Used by tests and by the builder to keep structure stable.
 */
export const PHYSIO_NOTE_SECTIONS = [
  "TissueLoad - notatka dla fizjoterapeuty",
  "Czerwone flagi / uwagi:",
  "Objawy (deklaracja biegacza):",
  "Mapowanie kliniczne (orientacyjne):",
  "Obciążenie (model edukacyjny):",
  "Wpisywane biegi:",
];

export function assertPhysioNoteShape(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Physio note is empty");
  }
  for (const section of PHYSIO_NOTE_SECTIONS) {
    if (!text.includes(section)) {
      throw new Error(`Physio note missing section: ${section}`);
    }
  }
  if (text.includes("—")) {
    throw new Error("Physio note contains em dash; use ASCII hyphen in UI copy");
  }
  if (!/NIE diagnoza/.test(text)) {
    throw new Error("Physio note missing non-diagnostic disclaimer");
  }
  return true;
}

/**
 * Build the clinician note body from already-resolved values (no DOM).
 */
export function buildPhysioNoteText({
  you,
  injury,
  vsEasyLabel,
  heaviestWhy = "",
  runs = [],
  heavyKey = "",
  levers = [],
  tipChoices = {},
  exerciseLines = [],
  sourceLines = [],
  jump = null,
  shareLink = "",
  formatPace = (p) => String(p),
} = {}) {
  const flags = collectPhysioFlags({ you, injury, jump });
  const taken = levers.filter((t) => tipChoices[t.kind] === "take");
  const skipped = levers.filter((t) => tipChoices[t.kind] === "skip");

  const lines = [
    "TissueLoad - notatka dla fizjoterapeuty",
    "(edukacja / porównanie obciążenia treningowego, NIE diagnoza i NIE plan leczenia)",
    "",
    "Czerwone flagi / uwagi:",
    ...(flags.length ? flags.map((f) => `• ${f}`) : ["• Brak zgłoszonych czerwonych flag w formularzu."]),
    "",
    "Objawy (deklaracja biegacza):",
    `• Okolica / wzorzec: ${injury?.name || injury?.short || "-"}`,
    `• Ból względem biegu: ${PAIN_NOW_LABELS[you.painNow] || you.painNow}`,
    `• Od kiedy: ${PAIN_SINCE_LABELS[you.painSince] || you.painSince}`,
    `• Ból w nocy / spoczynku: ${you.nightPain === "yes" ? "TAK" : "nie"}`,
    "",
    "Mapowanie kliniczne (orientacyjne):",
    ...(() => {
      if (!injury?.id) return ["• Brak wybranego wzorca bólu."];
      const ontoLines = formatOntologyNoteLines(injury.id, {
        shortById: (id) => injuryById(id)?.short || injuryById(id)?.name || id,
      });
      return ontoLines.length
        ? ontoLines
        : [`• Brak mapowania ontologii dla id "${injury.id}".`];
    })(),
    "",
    "Obciążenie (model edukacyjny):",
    `• Względem spokojnego tempa (easy = 1,0): ${vsEasyLabel}`,
    heaviestWhy ? `• Najmocniejszy z wpisanych biegów: ${heaviestWhy}` : "",
    `• Spokojne tempo: ${formatPace(you.easyPace)} /km · kadencja zwykła ${you.prefCad} spm`,
    `• Masa: ${you.massKg} kg · nawierzchnia: ${SURFACE_LABELS[you.surface] || you.surface}`,
    `• Objętość vs tydzień wcześniej: ${KM_WEEK_LABELS[you.kmWeek] || you.kmWeek}`,
    `• Treningi ostre / siła (14 dni): ${you.hard14} / ${you.strength14}`,
    `• Sen: ${SLEEP_LABELS[you.sleepBand] || you.sleepBand} · jakość: ${SLEEP_QUALITY_LABELS[you.sleepQuality] || you.sleepQuality || "średnio / różnie"} · dni odpoczynku/tyg.: ${you.restDays}`,
    "",
    "Wpisywane biegi:",
    ...runs.map((r) => {
      const mark = r.key === heavyKey ? " ★ najmocniejszy" : "";
      const cad = `${r.cad >= 0 ? "+" : ""}${r.cad}`;
      return `• ${r.title}: ${formatPace(r.pace)} /km, ${Number(r.grade).toFixed(1)}°, kadencja ${cad} vs zwykła, ${r.dur} min${mark}`;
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

  if (exerciseLines?.length) {
    lines.push("", `Ćwiczenia pokazane w narzędziu (pakiet: ${injury?.id || "-"}):`);
    lines.push(...exerciseLines);
  }

  if (sourceLines?.length) {
    lines.push("", "Źródła (pełne):", ...sourceLines.map((x) => `• ${x}`));
  }
  if (shareLink) lines.push("", `Link do wyniku (stan w #tl=): ${shareLink}`);
  lines.push(
    "",
    "Prośba do specjalisty: oceń, czy tipy nie są niebezpiecznie mylące, czy czerwone flagi wystarczają,",
    "i czego brakuje w tej notatce przed wizytą.",
    "",
    "Wygenerowano w TissueLoad · https://bushdev.tech/tissueload"
  );

  const text = lines
    .join("\n")
    .replaceAll("—", " - ")
    .replaceAll("–", "-");
  assertPhysioNoteShape(text);
  return text;
}
