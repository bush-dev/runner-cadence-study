import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeFitBuffer } from "../../web/tissue-load/fit-worker.js";
import {
  decodeJumpParam,
  easyBaseline,
  encodeJumpParam,
  evaluateJump,
  jumpFromTarget,
  mergeCloseSessions,
  selectModelRuns,
  toModelRun,
} from "../../web/tissue-load/fit-analysis.js";
import { CITATIONS, LEVER_CITE_IDS, assertCitationRegistry } from "../../web/tissue-load/citations.js";
import { makeRun } from "../../scripts/make_sample_fit.mjs";

const load = (name) => {
  const b = readFileSync(new URL(`../../fixtures/fit/${name}`, import.meta.url));
  return decodeFitBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), name);
};
const DAY = 86400000;
const NOW = Date.parse("2026-11-24T12:00:00Z");

test("decodes sample runs and skips cycling", () => {
  const r = load("sample-run-5.fit");
  assert.ok(r.ok);
  assert.ok(Math.abs(r.run.distM - 12000) < 1);
  assert.ok(Math.abs(r.run.paceMinKm - 5.8) < 0.01);
  assert.equal(Math.round(r.run.cadSpm), 170);
  assert.equal(r.run.ascentM, 40);
  const bike = load("sample-bike.fit");
  assert.equal(bike.ok, false);
});

test("rejects non-FIT bytes", () => {
  const r = decodeFitBuffer(new Uint8Array([1, 2, 3, 4]).buffer, "x.fit");
  assert.equal(r.ok, false);
});

function sampleSet() {
  return [1, 2, 3, 4, 5].map((i) => load(`sample-run-${i}.fit`).run);
}

test("jump rule flags +41% on the last run (12 km vs 8.5 km longest in prior 30 days)", () => {
  const ev = evaluateJump(mergeCloseSessions(sampleSet()), NOW);
  assert.equal(ev.flagged.length, 1);
  assert.equal(ev.tipTarget.pct, 41);
  assert.equal(ev.tipTarget.band, "moderate");
  assert.equal(Math.round(ev.tipTarget.refM), 8500);
  const j = jumpFromTarget(ev.tipTarget);
  assert.equal(encodeJumpParam(j), "41,12.0,8.5");
  assert.equal(decodeJumpParam("41,12.0,8.5").pct, 41);
  assert.equal(decodeJumpParam("5,12.0,8.5"), null);
});

test("no flag when the longest run stays within +10%", () => {
  const set = sampleSet().slice(0, 3);
  assert.equal(evaluateJump(set, NOW).flagged.length, 0);
});

test("prior runs older than 30 days are ignored (not assessable)", () => {
  const old = { ...sampleSet()[2], startMs: NOW - 90 * DAY };
  const cur = { ...sampleSet()[4], startMs: NOW - 1 * DAY };
  const ev = evaluateJump([old, cur], NOW);
  assert.equal(ev.assessable, 0);
  assert.equal(ev.flagged.length, 0);
});

test("undated runs fall back to longest of the rest of the set", () => {
  const a = { ...sampleSet()[2], startMs: null };
  const b = { ...sampleSet()[4], startMs: null };
  const ev = evaluateJump([a, b], NOW);
  assert.equal(ev.flagged.length, 1);
  assert.equal(ev.flagged[0].basis, "set");
});

test("old spike is flagged but does not drive the tip", () => {
  const set = sampleSet().map((r) => ({ ...r, startMs: r.startMs - 40 * DAY }));
  const ev = evaluateJump(set, NOW);
  assert.equal(ev.flagged.length, 1);
  assert.equal(ev.tipTarget, null);
});

test("sessions under 15 min apart merge into one", () => {
  const t0 = Date.parse("2026-11-20T07:00:00Z");
  const a = decodeFitBuffer(makeRun({ start: t0, km: 5, paceMinKm: 6 }).buffer.slice(0), "a").run;
  const b = decodeFitBuffer(makeRun({ start: t0 + 33 * 60000, km: 5, paceMinKm: 6 }).buffer.slice(0), "b").run;
  const merged = mergeCloseSessions([a, b]);
  assert.equal(merged.length, 1);
  assert.equal(Math.round(merged[0].distM), 10000);
});

test("easy baseline = median of the slower half; single run has none", () => {
  const runs = mergeCloseSessions(sampleSet());
  const b = easyBaseline(runs);
  assert.equal(b.basedOn, 3);
  assert.ok(Math.abs(b.paceMinKm - 6.0) < 0.01);
  assert.equal(easyBaseline([runs[0]]), null);
});

test("model runs: up to 3, newest first, mapped into slider ranges", () => {
  const runs = mergeCloseSessions(sampleSet());
  const picked = selectModelRuns(runs);
  assert.equal(picked.length, 3);
  assert.ok(picked[0].startMs >= picked[1].startMs);
  const m = toModelRun(runs.find((r) => Math.round(r.distM) === 12000), { prefCad: 170 });
  assert.equal(m.dur, 70);
  assert.ok(m.grade < 0 && m.grade >= -6);
  assert.equal(m.cad, 0);
});

test("citation registry includes jump lever -> Frandsen 2025", () => {
  assertCitationRegistry();
  assert.deepEqual(LEVER_CITE_IDS.jump, ["frandsen2025"]);
  assert.ok(CITATIONS.frandsen2025.url.includes("40623829"));
});
