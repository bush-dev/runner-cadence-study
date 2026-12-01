import test from "node:test";
import assert from "node:assert/strict";
import {
  CITATIONS,
  LEVER_CITE_IDS,
  assertCitationRegistry,
} from "../../web/tissue-load/citations.js";
import { leverPriority } from "../../web/tissue-load/tip-engine.js";

test("citation registry boots and every entry has a deep article URL", () => {
  assertCitationRegistry();
  for (const [id, c] of Object.entries(CITATIONS)) {
    assert.ok(c.url?.startsWith("http"), id);
    assert.doesNotMatch(c.url, /jospt\.org\/?$/);
    assert.ok(
      /pubmed\.ncbi\.nlm\.nih\.gov\/\d+|pmc\.ncbi\.nlm\.nih\.gov\/articles\/|doi\.org\/|frontiersin\.org|aspetar\.com|springer\.com|wiley\.com|tandfonline\.com|jospt\.org\/doi/.test(
        c.url
      ) || c.url.includes("/doi/") || c.url.includes("pmc.ncbi"),
      `${id} looks like a weak URL: ${c.url}`
    );
  }
});

test("similar-article primaries are wired into levers", () => {
  assert.ok(LEVER_CITE_IDS.pace.includes("starbuck2021"));
  assert.ok(LEVER_CITE_IDS.pace.includes("rice2023_tibia"));
  assert.ok(LEVER_CITE_IDS.uphill.includes("rice2024_steep"));
  assert.ok(LEVER_CITE_IDS.volume.includes("esculier2018"));
  assert.ok(CITATIONS.lorimer2014);
  assert.ok(CITATIONS.lorimer2016);
  assert.ok(CITATIONS.grimaldi2015.url.includes("26381486"));
});

test("injury sweep citations exist for ITBS plantar PHT GTPS MTSS", () => {
  for (const id of [
    "orchard1996_itbs",
    "aderiem2015_itbs",
    "wellenkotter2014",
    "goom2016_pht",
    "newman2013_mtss",
    "nielsen2013_pacevol",
  ]) {
    assert.ok(CITATIONS[id]?.url?.includes("pubmed"), id);
  }
});

test("tibia tip priority favors uphill over downhill (Rice 2024)", () => {
  const p = leverPriority("tibia");
  assert.ok(p.indexOf("uphill") < p.indexOf("downhill"));
});

test("PFPS tip priority puts volume before cadence (Esculier load education)", () => {
  const p = leverPriority("pfj");
  assert.ok(p.indexOf("volume") < p.indexOf("cadence"));
});

test("ITBS tip priority puts volume before cadence (Nielsen volume class)", () => {
  const p = leverPriority("itb");
  assert.ok(p.indexOf("volume") < p.indexOf("cadence"));
});
