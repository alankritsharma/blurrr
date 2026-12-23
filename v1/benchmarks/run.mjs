import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { cpus } from "node:os";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { detect } from "../tiny.mjs";
import { loadNano, rules } from "../../shared/benchmarks/baselines.mjs";
import { load, score } from "../../shared/benchmarks/metrics.mjs";

const modelBytes = readFileSync("v1/models/blurrr-tiny.json");
const model = JSON.parse(modelBytes);
const nano = await loadNano(".cache/nano");
assert.equal(nano.info.verified, true);
const detectors = {
  rules,
  tiny: text => detect(text, model),
  nano: text => nano.detect(text),
};

const report = {
  cpu: cpus()[0]?.model, node: process.version, nano: nano.info,
  modelBytes: modelBytes.length, modelHash: createHash("sha256").update(modelBytes).digest("hex"),
  datasets: {},
};
const dev = load("dev");
for (const [name, detectText] of Object.entries(detectors)) {
  for (const row of dev.slice(0, 100)) await detectText(row.text);
  for (const corpus of ["test", "screenleak", "nemotron"]) {
    const rows = load(corpus);
    for (const row of rows) {
      const begin = performance.now();
      row.output = await detectText(row.text);
      row.ms = performance.now() - begin;
    }
    const slices = { [corpus]: rows };
    if (corpus === "test") {
      for (const lang of ["en", "de"]) slices[lang] = rows.filter(r => r.lang === lang);
    }
    for (const [slice, subset] of Object.entries(slices)) {
      const result = score(subset);
      const bucket = report.datasets[slice] ??= {};
      bucket[name] = result;
      console.log(slice, name, result.covered, "/", result.total, result.f1.toFixed(3),
                  result.benignMasked.toFixed(3), result.p50.toFixed(4), result.p95.toFixed(4));
    }
  }
}
nano.dispose();
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/benchmark-v1.tmp", JSON.stringify(report, null, 2) + "\n");
renameSync(".cache/benchmark-v1.tmp", ".cache/benchmark-v1.json");
