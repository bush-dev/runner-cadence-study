/**
 * Lightweight clinical ontology for the TissueLoad injury atlas.
 * Purpose: stable codes + relations for physio handoff / future B2B —
 * NOT a replacement for the load model, and NOT a diagnosis engine.
 *
 * Codes are best-effort SNOMED CT / ICD-10-CM maps with match confidence.
 * Prefer exact concepts; mark approx when only a parent/near concept exists.
 */

/** @typedef {"exact"|"approx"|"local"} CodeMatch */

/**
 * @typedef {object} ClinicalCodes
 * @property {{ snomed?: string, snomedLabel?: string, icd10?: string, icd10Label?: string, match: CodeMatch, note?: string }} codes
 * @property {string[]} isA local class ids (soft_tissue | bone_stress | overuse_running)
 * @property {string[]} differential other atlas injury ids to consider
 * @property {boolean} redFlag high-risk / do-not-self-manage framing
 * @property {"common"|"less_common"|"rare"} commonInRunners
 */

/** @type {Record<string, ClinicalCodes>} */
export const INJURY_ONTOLOGY = {
  pfps: {
    codes: {
      snomed: "430725003",
      snomedLabel: "Patellofemoral stress syndrome",
      icd10: "M22.2",
      icd10Label: "Patellofemoral disorders",
      match: "exact",
    },
    isA: ["soft_tissue", "overuse_running", "knee_pain"],
    differential: ["patellar_t", "itbs"],
    redFlag: false,
    commonInRunners: "common",
  },
  patellar_t: {
    codes: {
      snomed: "37785001",
      snomedLabel: "Patellar tendonitis",
      icd10: "M76.5",
      icd10Label: "Patellar tendinitis",
      match: "exact",
    },
    isA: ["soft_tissue", "overuse_running", "knee_pain"],
    differential: ["pfps", "rectus_prox"],
    redFlag: false,
    commonInRunners: "common",
  },
  itbs: {
    codes: {
      snomed: "423849004",
      snomedLabel: "Iliotibial band friction syndrome",
      icd10: "M76.3",
      icd10Label: "Iliotibial band syndrome",
      match: "exact",
    },
    isA: ["soft_tissue", "overuse_running", "knee_pain"],
    differential: ["gtps", "pfps"],
    redFlag: false,
    commonInRunners: "common",
  },
  mtss: {
    codes: {
      snomed: "1290770000",
      snomedLabel: "Medial tibial stress syndrome",
      icd10: "S86.8",
      icd10Label: "Injury of other muscle/tendon at lower leg (approx)",
      match: "exact",
      note: "ICD-10-CM has no clean single MTSS code; SNOMED preferred.",
    },
    isA: ["soft_tissue", "overuse_running", "leg_pain"],
    differential: ["tibial_bsi"],
    redFlag: false,
    commonInRunners: "common",
  },
  tibial_bsi: {
    codes: {
      snomed: "442205007",
      snomedLabel: "Stress fracture of tibia",
      icd10: "M84.36",
      icd10Label: "Stress fracture, tibia",
      match: "exact",
    },
    isA: ["bone_stress", "overuse_running", "leg_pain"],
    differential: ["mtss"],
    redFlag: true,
    commonInRunners: "rare",
  },
  metatarsal_bsi: {
    codes: {
      snomed: "441558003",
      snomedLabel: "Stress fracture of metatarsal bone",
      icd10: "M84.37",
      icd10Label: "Stress fracture, metatarsus",
      match: "exact",
    },
    isA: ["bone_stress", "overuse_running", "foot_pain"],
    differential: ["plantar_f"],
    redFlag: true,
    commonInRunners: "rare",
  },
  femoral_bsi: {
    codes: {
      snomed: "704063001",
      snomedLabel: "Stress fracture of neck of femur",
      icd10: "M84.35",
      icd10Label: "Stress fracture, pelvis/hip",
      match: "exact",
    },
    isA: ["bone_stress", "overuse_running", "hip_pain"],
    differential: ["iliopsoas_t", "gtps", "rectus_prox"],
    redFlag: true,
    commonInRunners: "rare",
  },
  achilles_t: {
    codes: {
      snomed: "11654001",
      snomedLabel: "Achilles tendinitis",
      icd10: "M76.6",
      icd10Label: "Achilles tendinitis",
      match: "exact",
    },
    isA: ["soft_tissue", "overuse_running", "ankle_pain"],
    differential: ["plantar_f"],
    redFlag: false,
    commonInRunners: "common",
  },
  plantar_f: {
    codes: {
      snomed: "202882003",
      snomedLabel: "Plantar fasciitis",
      icd10: "M72.2",
      icd10Label: "Plantar fascial fibromatosis",
      match: "exact",
    },
    isA: ["soft_tissue", "overuse_running", "foot_pain"],
    differential: ["metatarsal_bsi", "achilles_t"],
    redFlag: false,
    commonInRunners: "common",
  },
  gtps: {
    codes: {
      snomed: "7674000",
      snomedLabel: "Greater trochanteric pain syndrome",
      icd10: "M70.6",
      icd10Label: "Trochanteric bursitis",
      match: "exact",
      note: "Primary pathology is often gluteal tendinopathy; GTPS is the umbrella code.",
    },
    isA: ["soft_tissue", "overuse_running", "hip_pain"],
    differential: ["itbs", "hamstring_t", "femoral_bsi"],
    redFlag: false,
    commonInRunners: "common",
  },
  hamstring_t: {
    codes: {
      snomed: null,
      snomedLabel: null,
      icd10: "M76.89",
      icd10Label: "Other specified enthesopathies of lower limb (approx)",
      match: "local",
      note: "No clean universal SNOMED for proximal hamstring tendinopathy; keep TissueLoad id + clinical label.",
    },
    isA: ["soft_tissue", "overuse_running", "hip_pain"],
    differential: ["gtps", "iliopsoas_t"],
    redFlag: false,
    commonInRunners: "less_common",
  },
  iliopsoas_t: {
    codes: {
      snomed: null,
      snomedLabel: null,
      icd10: "M76.1",
      icd10Label: "Psoas tendinitis (approx)",
      match: "approx",
      note: "Runner-specific iliopsoas tendinopathy sparsely coded; approximate only.",
    },
    isA: ["soft_tissue", "overuse_running", "hip_pain"],
    differential: ["rectus_prox", "femoral_bsi"],
    redFlag: false,
    commonInRunners: "less_common",
  },
  rectus_prox: {
    codes: {
      snomed: null,
      snomedLabel: null,
      icd10: "S76.1",
      icd10Label: "Injury of quadriceps muscle and tendon (approx)",
      match: "approx",
      note: "Proximal RF / AIIS pain often lacks a dedicated ambulatory code.",
    },
    isA: ["soft_tissue", "overuse_running", "hip_pain"],
    differential: ["iliopsoas_t", "patellar_t", "femoral_bsi"],
    redFlag: false,
    commonInRunners: "less_common",
  },
};

export const ONTOLOGY_CLASS_LABELS = {
  soft_tissue: "tkanka miękka / tendinopatia-overload",
  bone_stress: "kość / bone stress injury",
  overuse_running: "przeciążenie biegowe",
  knee_pain: "okolica kolana",
  hip_pain: "okolica biodra",
  leg_pain: "okolica goleni",
  foot_pain: "okolica stopy",
  ankle_pain: "okolica Achillesa / kostki",
};

export function ontologyFor(injuryId) {
  if (!injuryId) return null;
  return INJURY_ONTOLOGY[injuryId] || null;
}

export function assertInjuryOntology(injuryIds = []) {
  for (const id of injuryIds) {
    const node = ontologyFor(id);
    if (!node) throw new Error(`TissueLoad ontology missing for injury "${id}"`);
    if (!node.isA?.length) throw new Error(`ontology.${id} missing isA`);
    if (!node.commonInRunners) throw new Error(`ontology.${id} missing commonInRunners`);
    for (const d of node.differential || []) {
      if (!ontologyFor(d)) throw new Error(`ontology.${id} differential "${d}" unknown`);
    }
  }
  return true;
}

/**
 * Plain-text lines for physio note / export.
 * @param {string} injuryId
 * @param {{ shortById?: (id: string) => string }} [opts]
 */
export function formatOntologyNoteLines(injuryId, { shortById } = {}) {
  const node = ontologyFor(injuryId);
  if (!node) return [];
  const lines = [];
  const { codes } = node;
  const codeBits = [];
  if (codes.snomed) codeBits.push(`SNOMED ${codes.snomed} (${codes.snomedLabel})`);
  if (codes.icd10 && codes.match !== "local") {
    codeBits.push(`ICD-10 ${codes.icd10}${codes.icd10Label ? ` ~ ${codes.icd10Label}` : ""}`);
  }
  if (codeBits.length) {
    lines.push(`• Kody (orientacyjne, match=${codes.match}): ${codeBits.join(" · ")}`);
  } else {
    lines.push(`• Kody: brak czystego mapowania SNOMED/ICD — id lokalne "${injuryId}"`);
  }
  if (codes.note) lines.push(`• Uwaga kodowania: ${codes.note}`);
  lines.push(
    `• Klasy: ${node.isA.map((c) => ONTOLOGY_CLASS_LABELS[c] || c).join(" · ")}`
  );
  lines.push(
    `• Częstość u biegaczy (atlas): ${node.commonInRunners}${node.redFlag ? " · RED FLAG" : ""}`
  );
  if (node.differential?.length) {
    const diffs = node.differential
      .map((id) => (shortById ? shortById(id) : id))
      .join(", ");
    lines.push(`• Różnicowanie w atlasie: ${diffs}`);
  }
  return lines;
}
