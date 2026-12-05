import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../web/tissue-load");

function loadJson(name) {
  return JSON.parse(readFileSync(join(root, name), "utf8"));
}

test("surrogate JSON files expose model_version labels", () => {
  for (const name of [
    "tissue_surrogate_ridge.json",
    "muscle_proxy_surrogate_ridge.json",
    "extended_injury_heuristic.json",
  ]) {
    const j = loadJson(name);
    assert.ok(j.model_version, `${name} missing model_version`);
    assert.match(String(j.model_version), /^\d+\.\d+\.\d+/);
    assert.ok(j.model_label, `${name} missing model_label`);
  }
});
