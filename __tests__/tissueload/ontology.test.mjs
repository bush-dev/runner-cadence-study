import test from "node:test";
import assert from "node:assert/strict";
import { INJURIES } from "../../web/tissue-load/injuries.js";
import {
  INJURY_ONTOLOGY,
  assertInjuryOntology,
  formatOntologyNoteLines,
  ontologyFor,
} from "../../web/tissue-load/ontology.js";

test("every atlas injury has an ontology node with valid differentials", () => {
  assertInjuryOntology(INJURIES.map((inj) => inj.id));
  assert.equal(Object.keys(INJURY_ONTOLOGY).length, INJURIES.length);
});

test("bone stress injuries are red-flagged", () => {
  for (const id of ["tibial_bsi", "metatarsal_bsi", "femoral_bsi"]) {
    assert.equal(ontologyFor(id).redFlag, true);
    assert.ok(ontologyFor(id).isA.includes("bone_stress"));
  }
});

test("formatOntologyNoteLines includes codes and differential for PFPS", () => {
  const lines = formatOntologyNoteLines("pfps", {
    shortById: (id) => ({ patellar_t: "ścięgno rzepki", itbs: "ITBS" })[id] || id,
  });
  assert.ok(lines.some((l) => /SNOMED 430725003/.test(l)));
  assert.ok(lines.some((l) => /ICD-10 M22\.2/.test(l)));
  assert.ok(lines.some((l) => /ścięgno rzepki/.test(l) && /ITBS/.test(l)));
  assert.ok(lines.some((l) => /common/.test(l)));
});

test("local match without SNOMED still prints local id line", () => {
  const lines = formatOntologyNoteLines("hamstring_t");
  assert.ok(lines.some((l) => /id lokalne "hamstring_t"/.test(l)));
});
