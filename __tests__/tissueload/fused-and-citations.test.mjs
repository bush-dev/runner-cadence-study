import test from "node:test";
import assert from "node:assert/strict";
import { fuseRisk, mapPainNow } from "../../web/tissue-load/fused.js";
import {
  assertCitationRegistry,
  citation,
  LEVER_CITE_IDS,
} from "../../web/tissue-load/citations.js";

test("citation registry boots without missing ids", () => {
  assertCitationRegistry();
  assert.ok(citation("vanhooren2024").url);
  assert.ok(LEVER_CITE_IDS.jump?.length, "Frandsen jump lever must be cited");
  for (const id of LEVER_CITE_IDS.jump) {
    assert.ok(citation(id).full);
  }
});

test("mapPainNow elevates during-run pain", () => {
  assert.equal(mapPainNow("during").painDays, 7);
  assert.equal(mapPainNow("none").painDays, 0);
});

test("fuseRisk marks high tissue load as elevated/high, not inventing diagnosis", () => {
  const out = fuseRisk({
    relLoad: 1.35,
    focusSite: "pfj",
    cadenceDeltaPct: 0,
    gradeDeg: -3,
    painDays: 7,
    trainingImpact: "reduced",
    hardSessions14d: 3,
    strengthSessions14d: 0,
    sleepBand: "6_7",
    restDaysPerWeek: 1,
    kmWeek: "up_20_40",
  });
  assert.ok(["elevated", "high", "urgent"].includes(out.level), out.level);
  assert.ok(Array.isArray(out.reasons) && out.reasons.length > 0);
  assert.match(out.disclaimer, /nie diagnoza/i);
});

test("poor sleep and zero rest days raise capacity_adj vs good recovery", () => {
  const base = {
    relLoad: 1.05,
    focusSite: "pfj",
    painDays: 0,
    trainingImpact: "none",
    hardSessions14d: 1,
    strengthSessions14d: 1,
    kmWeek: "similar",
  };
  const good = fuseRisk({
    ...base,
    sleepBand: "7_8",
    restDaysPerWeek: 2,
  });
  const bad = fuseRisk({
    ...base,
    sleepBand: "lt6",
    restDaysPerWeek: 0,
  });
  assert.ok(
    bad.components.capacity_adj > good.components.capacity_adj,
    `bad ${bad.components.capacity_adj} vs good ${good.components.capacity_adj}`
  );
  assert.ok(bad.score0_100 > good.score0_100);
  assert.ok(bad.reasons.some((r) => /Johnston|Ristolainen|<6 h|0 dni/i.test(r)));
});

test("load spike plus poor recovery adds synergy reason", () => {
  const out = fuseRisk({
    relLoad: 1.1,
    focusSite: "tibia",
    sleepBand: "lt6",
    sleepQuality: "poor",
    restDaysPerWeek: 0,
    kmWeek: "up_40",
    hardSessions14d: 3,
    strengthSessions14d: 0,
  });
  assert.ok(out.reasons.some((r) => /Skok obciążenia przy słabej regeneracji/i.test(r)));
  assert.ok(out.components.capacity_adj >= 20);
});

test("poor sleep quality raises capacity even when hours are 7-8", () => {
  const base = {
    relLoad: 1.05,
    focusSite: "pfj",
    painDays: 0,
    trainingImpact: "none",
    hardSessions14d: 1,
    strengthSessions14d: 1,
    kmWeek: "similar",
    sleepBand: "7_8",
    restDaysPerWeek: 2,
  };
  const good = fuseRisk({ ...base, sleepQuality: "good" });
  const poor = fuseRisk({ ...base, sleepQuality: "poor" });
  assert.ok(poor.components.capacity_adj > good.components.capacity_adj);
  assert.ok(poor.reasons.some((r) => /Goldberg|jakość snu/i.test(r)));
});
