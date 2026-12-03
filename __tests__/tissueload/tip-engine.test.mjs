import test from "node:test";
import assert from "node:assert/strict";
import { recommendTips, leverPriority, siteWhy } from "../../web/tissue-load/tip-engine.js";

/** Tiny deterministic load model for evals (Van Hooren-shaped signs only). */
function heuristicEstimate({ speedMps, gradeDeg, cadenceDeltaPct }) {
  const s = speedMps / 3.33;
  const g = gradeDeg / 6;
  const cad = Math.max(0.75, Math.min(1.2, 1 - 1.2 * cadenceDeltaPct));
  return {
    pfj: Math.max(0.4, (1 + 0.55 * (s - 1)) * (1 - 0.18 * g) * cad),
    tibia: Math.max(0.4, (1 + 0.25 * (s - 1)) * (1 + 0.22 * g) * cad),
    achilles: Math.max(0.4, (1 + 0.2 * (s - 1)) * (1 + 0.28 * g) * cad),
  };
}

function baseCurrent(over = {}) {
  const pace = over.pace ?? 4.7;
  const speedMps = 1000 / (pace * 60);
  const cadSpm = over.cadSpm ?? -2;
  const loads = heuristicEstimate({
    speedMps,
    gradeDeg: over.gradeDeg ?? 0,
    cadenceDeltaPct: cadSpm / 170,
  });
  return {
    pace,
    gradeDeg: over.gradeDeg ?? 0,
    cadSpm,
    speedMps,
    cadenceDeltaPct: cadSpm / 170,
    dur: over.dur ?? 48,
    loads,
  };
}

test("PFPS downhill+fast ranks downhill or pace before generic volume", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 4.5, gradeDeg: -3, cadSpm: -2, dur: 50 }),
    estimateFn: heuristicEstimate,
    focusSite: "pfj",
    you: { easyPace: 5.3, surface: "road", kmWeek: "similar", hard14: 1 },
    prefSpm: 170,
  });
  assert.ok(tips.length >= 1);
  assert.ok(["downhill", "pace", "cadence"].includes(tips[0].kind), tips.map((t) => t.kind).join(","));
  assert.equal(leverPriority("pfj")[0], "downhill");
  assert.match(siteWhy("pfj", "downhill"), /zbieg|kolana/);
});

test("Achilles uphill prefers flattening climb / pace over downhill tip", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 4.8, gradeDeg: 4, cadSpm: 0, dur: 55 }),
    estimateFn: heuristicEstimate,
    focusSite: "achilles",
    you: { easyPace: 5.4, surface: "road", kmWeek: "similar", hard14: 1 },
    prefSpm: 170,
  });
  const kinds = tips.map((t) => t.kind);
  assert.ok(kinds.includes("uphill") || kinds.includes("pace") || kinds.includes("duration"), kinds.join(","));
  assert.ok(!kinds.includes("downhill"));
});

test("Frandsen jump tip outranks other levers when present", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 5.2, gradeDeg: 0, cadSpm: 2, dur: 40 }),
    estimateFn: heuristicEstimate,
    focusSite: "tibia",
    you: { easyPace: 5.3, surface: "road", kmWeek: "similar", hard14: 1 },
    jump: { pct: 41, distKm: 12, refKm: 8.5, band: "moderate", flag: true },
    prefSpm: 170,
  });
  assert.equal(tips[0].kind, "jump");
  assert.match(tips[0].text, /10%/);
  assert.ok(tips[0].citeIds?.includes("frandsen2025"));
});

test("every tip carries concrete citeIds", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 4.6, gradeDeg: -2, cadSpm: -4, dur: 70 }),
    estimateFn: heuristicEstimate,
    focusSite: "pfj",
    you: { easyPace: 5.5, surface: "road", kmWeek: "up_20_40", hard14: 3 },
    prefSpm: 168,
  });
  assert.ok(tips.length >= 1);
  for (const t of tips) {
    assert.ok(Array.isArray(t.citeIds) && t.citeIds.length > 0, t.kind);
  }
});

test("deep PubMed: volume before cadence for distance-class sites", () => {
  for (const site of ["pfj", "itb", "glute_med", "patellar", "tibia"]) {
    const p = leverPriority(site);
    assert.ok(p.indexOf("volume") < p.indexOf("cadence"), `${site}: ${p.join(",")}`);
  }
  assert.ok(!leverPriority("femoral_neck").includes("cadence"));
  assert.match(siteWhy("pfj", "cadence"), /dźwignia|profilaktyka/i);
  assert.match(siteWhy("itb", "volume"), /volume|Nielsen|km/i);
});

test("distance-class mild km jump still yields a volume tip", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 5.1, gradeDeg: 0, cadSpm: 2, dur: 40 }),
    estimateFn: heuristicEstimate,
    focusSite: "itb",
    you: { easyPace: 5.3, surface: "road", kmWeek: "up_10_20", hard14: 1 },
    prefSpm: 170,
  });
  assert.ok(tips.some((t) => t.kind === "volume"), tips.map((t) => t.kind).join(","));
});

test("zero rest days surfaces rest tip with Ristolainen cite", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 5.2, gradeDeg: 0, cadSpm: 2, dur: 40 }),
    estimateFn: heuristicEstimate,
    focusSite: "pfj",
    you: {
      easyPace: 5.3,
      surface: "road",
      kmWeek: "similar",
      hard14: 1,
      restDays: 0,
      sleepBand: "7_8",
      strength14: 1,
    },
    prefSpm: 170,
  });
  assert.ok(tips.some((t) => t.kind === "rest"), tips.map((t) => t.kind).join(","));
  const rest = tips.find((t) => t.kind === "rest");
  assert.ok(rest.citeIds?.includes("ristolainen2014_rest"));
});

test("short sleep on easy run surfaces sleep tip", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 5.3, gradeDeg: 0, cadSpm: 2, dur: 40 }),
    estimateFn: heuristicEstimate,
    focusSite: "tibia",
    you: {
      easyPace: 5.3,
      surface: "road",
      kmWeek: "similar",
      hard14: 1,
      restDays: 2,
      sleepBand: "lt6",
      sleepQuality: "mixed",
      strength14: 1,
    },
    prefSpm: 170,
  });
  assert.ok(tips.some((t) => t.kind === "sleep"), tips.map((t) => t.kind).join(","));
  const sleep = tips.find((t) => t.kind === "sleep");
  assert.ok(sleep.citeIds?.includes("johnston2020_sleep"));
});

test("poor sleep quality tip even with 7-8 h sleep", () => {
  const tips = recommendTips({
    current: baseCurrent({ pace: 5.3, gradeDeg: 0, cadSpm: 2, dur: 40 }),
    estimateFn: heuristicEstimate,
    focusSite: "pfj",
    you: {
      easyPace: 5.3,
      surface: "road",
      kmWeek: "similar",
      hard14: 1,
      restDays: 2,
      sleepBand: "7_8",
      sleepQuality: "poor",
      strength14: 1,
    },
    prefSpm: 170,
  });
  assert.ok(tips.some((t) => t.kind === "sleep"), tips.map((t) => t.kind).join(","));
  assert.match(tips.find((t) => t.kind === "sleep").text, /jakość/i);
  assert.ok(tips.find((t) => t.kind === "sleep").citeIds?.includes("goldberg2025_sleep"));
});
