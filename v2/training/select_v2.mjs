import { readFileSync, renameSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { load, score } from "../../shared/benchmarks/metrics.mjs";
import { candidates, assemble } from "../tiny-v2.mjs";
import { probability } from "../../v1/tiny.mjs";

const read = name => JSON.parse(readFileSync(".cache/" + name + ".json"));
const fits = read("v2-fits");
const groups = ["dev", "documents-dev"].map(split =>
  load("v2/" + split).map(row => ({ ...row, ...candidates(row.text), ms: 0 })));
const critical = new Set(["api_key", "otp", "pin", "password", "http_cookie", "cookie", "link", "bearer", "connection"]);
function metrics(rows, threshold) {
  for (const row of rows) {
    row.output = assemble(row.text, row.mandatory, row.parts, row.scores, threshold);
  }
  const { labels, covered, total, f1, benignMasked, clean, falseAlarms } = score(rows);
  let hits = 0, count = 0;
  for (const [label, result] of Object.entries(labels)) {
    if (!critical.has(label)) continue;
    hits += result.covered;
    count += result.total;
  }
  return { f1, benignMasked, full: covered / total, critical: hits / count,
           cleanFpr: clean ? falseAlarms / clean : null };
}

for (const [name, fit] of Object.entries(fits)) {
  const model = read(name);
  const bytes = readFileSync(".cache/" + name + ".scores");
  const reference = new Float64Array(bytes.buffer, bytes.byteOffset, bytes.length / 8);
  let index = 0, maxError = 0;
  for (const rows of groups) {
    for (const row of rows) {
      row.scores = row.parts.map(part => {
        const js = probability(model, part.features);
        maxError = Math.max(maxError, Math.abs(reference[index++] - js));
        return js;
      });
    }
  }
  assert.equal(index, reference.length);
  assert(maxError < 1e-12);
  fit.maxError = maxError;
  let best;
  for (let step = 1; step <= 19; step++) {
    const threshold = step / 20;
    const [ui, docs] = groups.map(group => metrics(group, threshold));
    const utility = 0.30 * (ui.f1 + docs.f1) + 0.125 * (ui.critical + docs.critical)
                  + 0.05 * (ui.full + docs.full) + 0.05 * (1 - ui.cleanFpr)
                  - 0.2 * Math.max(0, ui.cleanFpr - 0.03);
    if (!best || utility > best.utility) best = { threshold, utility, ui, docs };
  }
  Object.assign(fit, best);
  console.log(name, best);
}
// Use the smallest full-data model within 0.2 percentage points of the top validation utility.
const eligible = Object.keys(fits).filter(k => k !== "subset" && fits[k].bytes < 900000);
const top = Math.max(...eligible.map(k => fits[k].utility));
const selected = eligible.filter(k => fits[k].utility >= top - 0.002)
                         .sort((a, b) => fits[a].bytes - fits[b].bytes)[0];
const model = read(selected);
model.threshold = fits[selected].threshold;
const path = "v2/models/blurrr-tiny-v2.json";
const serialized = JSON.stringify(model);
assert(Buffer.byteLength(serialized) <= 900000);
writeFileSync(path + ".tmp", serialized);
renameSync(path + ".tmp", path);
const report = { selected, fits, features: read("v2-features") };
writeFileSync("v2/results/training-v2.json", JSON.stringify(report, null, 2) + "\n");
console.log("Selected", selected);
