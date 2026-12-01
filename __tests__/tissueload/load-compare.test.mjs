import test from "node:test";
import assert from "node:assert/strict";
import {
  PERSONAL_REL_MAX,
  clampPersonalRel,
  describeRelief,
  describeVsEasy,
  formatLoadDelta,
  meterMarkerPercent,
  meterReading,
  pctDelta,
  tameFittedTowardHeuristic,
} from "../../web/tissue-load/load-compare.js";

test("648%-style deltas never render as raw percent mocniej", () => {
  const vs = pctDelta(7.48, 1);
  assert.ok(vs > 500);
  const label = formatLoadDelta(vs);
  assert.doesNotMatch(label, /648|500|%/);
  assert.match(label, /×/);
  assert.doesNotMatch(describeVsEasy(vs), /%\s*mocniej/);
});

test("modest deltas keep percent wording", () => {
  assert.equal(formatLoadDelta(23), "+23%");
  assert.equal(formatLoadDelta(-12), "-12%");
  assert.match(describeVsEasy(23), /23% mocniej/);
  assert.equal(describeRelief(-40), "około 40% lżej");
});

test("personal relative load is capped", () => {
  assert.equal(clampPersonalRel(7.48), PERSONAL_REL_MAX);
  assert.equal(clampPersonalRel(0.05), 0.4);
  assert.equal(clampPersonalRel(1.2), 1.2);
});

test("tameFitted pulls exploding PFJ toward heuristic", () => {
  const raw = 8.8;
  const heur = 1.15;
  const tamed = tameFittedTowardHeuristic(raw, heur);
  assert.ok(tamed < raw);
  assert.ok(tamed > heur);
  assert.ok(tamed < 4, `still too high: ${tamed}`);
});

test("example-ish personal ratio after tame+clamp stays ≤ 2.5×", () => {
  // fitted ~3.24 vs heur ~1.13 at example downhill (from ridge repro)
  const tamed = tameFittedTowardHeuristic(3.24, 1.13);
  const easy = 0.95;
  const personal = clampPersonalRel(tamed / easy);
  assert.ok(personal <= PERSONAL_REL_MAX);
  const vsEasy = pctDelta(personal, 1);
  assert.ok(vsEasy <= 150, `vsEasy ${vsEasy}`);
  assert.doesNotMatch(describeVsEasy(vsEasy), /[3-9]\d{2}%/);
});

test("meter reading centers easy and speaks plain Polish", () => {
  const near = meterReading(4);
  assert.equal(near.tone, "near");
  assert.match(near.title, /Prawie jak spokojny/);
  assert.doesNotMatch(near.detail, /easy\s*=/);
  assert.equal(meterMarkerPercent(0), 50);
  assert.ok(meterMarkerPercent(4) > 50 && meterMarkerPercent(4) < 60);
  assert.ok(meterMarkerPercent(-10) < 50);
  assert.equal(meterReading(18).tone, "heavy");
  assert.equal(meterReading(-8).tone, "light");
});
