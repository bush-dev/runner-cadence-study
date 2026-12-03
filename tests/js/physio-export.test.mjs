import test from "node:test";
import assert from "node:assert/strict";
import {
  assertPhysioNoteShape,
  buildPhysioNoteText,
  collectPhysioFlags,
  physioCalloutKind,
  SURFACE_LABELS,
} from "../../web/tissue-load/physio-export.js";

const baseYou = {
  easyPace: 5.3,
  prefCad: 168,
  massKg: 72,
  surface: "road",
  kmWeek: "up_10_20",
  painNow: "during",
  painSince: "1_4w",
  nightPain: "no",
  hard14: 2,
  strength14: 0,
  sleepBand: "6_7",
  sleepQuality: "mixed",
  restDays: 1,
};

test("callout prioritizes bone, then night, then during, then long", () => {
  assert.equal(physioCalloutKind(baseYou, { category: "bone" }), "bone");
  assert.equal(physioCalloutKind({ ...baseYou, nightPain: "yes" }, { category: "soft" }), "night");
  assert.equal(physioCalloutKind(baseYou, { category: "soft" }), "during");
  assert.equal(
    physioCalloutKind({ ...baseYou, painNow: "after", painSince: "gt3m" }, { category: "soft" }),
    "long"
  );
  assert.equal(
    physioCalloutKind({ ...baseYou, painNow: "none", painSince: "none", nightPain: "no" }, null),
    null
  );
});

test("flags include night pain, duration, and Frandsen jump when present", () => {
  const flags = collectPhysioFlags({
    you: { ...baseYou, nightPain: "yes", painSince: "gt3m" },
    injury: { category: "soft" },
    jump: { flag: true, distKm: 12, refKm: 8.5, pct: 41 },
  });
  assert.ok(flags.some((f) => /nocy/.test(f)));
  assert.ok(flags.some((f) => /3 miesiące/.test(f)));
  assert.ok(flags.some((f) => /Frandsen/.test(f)));
});

test("physio note uses Polish surface labels and stable sections", () => {
  const text = buildPhysioNoteText({
    you: baseYou,
    injury: { id: "pfps", name: "Przód kolana (PFPS)", short: "PFPS", category: "soft" },
    vsEasyLabel: "+22%",
    heaviestWhy: "zbieg + tempo",
    runs: [
      { key: "r1", title: "Wczorajszy zbieg", pace: 4.7, grade: -2.5, cad: -2, dur: 48 },
      { key: "r2", title: "Spokojny", pace: 5.4, grade: 0, cad: 0, dur: 40 },
    ],
    heavyKey: "r1",
    levers: [{ kind: "grade", text: "Ogranicz zbieg", why: "odciąża kolano" }],
    tipChoices: { grade: "take" },
    exerciseLines: ["1. Squats - 3x10. Kolano nad stopą."],
    sourceLines: ["Van Hooren 2024 (https://example.test)"],
    shareLink: "http://localhost:3000/tissueload#tl=f=pfps&since=1_4w&night=no",
    formatPace: (p) => {
      const m = Math.floor(p);
      const s = Math.round((p - m) * 60);
      return `${m}:${String(s).padStart(2, "0")}`;
    },
  });
  assertPhysioNoteShape(text);
  assert.match(text, /nawierzchnia: asfalt/);
  assert.doesNotMatch(text, /nawierzchnia: road/);
  assert.match(text, /BIERZE: Ogranicz zbieg/);
  assert.match(text, /#tl=f=pfps/);
  assert.match(text, /Sen: 6-7 h/);
  assert.match(text, /jakość: średnio \/ różnie/);
  assert.match(text, /Mapowanie kliniczne \(orientacyjne\):/);
  assert.match(text, /SNOMED 430725003/);
  assert.match(text, /Różnicowanie w atlasie:/);
  assert.equal(SURFACE_LABELS.road, "asfalt");
  assert.doesNotMatch(text, /—/);
});

test("empty flag list still keeps red-flag section", () => {
  const text = buildPhysioNoteText({
    you: { ...baseYou, painNow: "none", painSince: "none", nightPain: "no" },
    injury: { id: "x", name: "Test", category: "soft" },
    vsEasyLabel: "0%",
    runs: [{ key: "r1", title: "Easy", pace: 5.5, grade: 0, cad: 0, dur: 40 }],
    heavyKey: "r1",
  });
  assert.match(text, /Brak zgłoszonych czerwonych flag/);
  assert.match(text, /Brak mapowania ontologii dla id "x"/);
});

test("ontology redFlag surfaces in physio flags for femoral BSI", () => {
  const flags = collectPhysioFlags({
    you: { ...baseYou, nightPain: "no", painSince: "1_4w" },
    injury: { id: "femoral_bsi", category: "soft" },
  });
  assert.ok(flags.some((f) => /kości|BSI|red flag/i.test(f)));
});
