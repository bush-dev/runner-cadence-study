import test from "node:test";
import assert from "node:assert/strict";
import {
  injuriesInRegion,
  injuryById,
  LIKELIHOOD_RANK,
} from "../../web/tissue-load/injuries.js";

test("hip lists common GTPS before rare femoral BSI", () => {
  const hip = injuriesInRegion("hip");
  const ids = hip.map((inj) => inj.id);
  assert.ok(ids.includes("gtps"));
  assert.ok(ids.includes("femoral_bsi"));
  assert.ok(ids.indexOf("gtps") < ids.indexOf("femoral_bsi"));
  assert.equal(injuryById("femoral_bsi").likelihood, "rare");
  assert.equal(injuryById("gtps").likelihood, "common");
  assert.ok(LIKELIHOOD_RANK.common < LIKELIHOOD_RANK.rare);
});

test("bone injuries default to rare tier", () => {
  for (const id of ["femoral_bsi", "tibial_bsi", "metatarsal_bsi"]) {
    assert.equal(injuryById(id).likelihood, "rare");
  }
});
