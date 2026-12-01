import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../web/tissue-load");
const app = readFileSync(join(root, "app.js"), "utf8");
const html = readFileSync(join(root, "index.html"), "utf8");

test("atlas intro prefers likelihood framing over calling rare BSI typical", () => {
  assert.match(app, /function atlasLikelihoodIntro/);
  assert.match(app, /atlasLikelihoodIntro\(list\)/);
  assert.match(app, /Najpierw częstsze/);
  assert.doesNotMatch(app, /typowych bólów w tej okolicy/);
  assert.doesNotMatch(app, /typowe bóle w tej strefie/);
});

test("body region aria uses Część ciała, not Strefa", () => {
  assert.doesNotMatch(html, /Strefa ciała/);
  assert.match(html, /Część ciała/);
});

test("tip lead no longer says układają trening powyżej", () => {
  assert.doesNotMatch(app, /układają trening powyżej/);
  assert.match(app, /ułożyliśmy trening poniżej/);
});
