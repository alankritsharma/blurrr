import { readFileSync, writeFileSync, renameSync, statSync } from "node:fs";
import { cpus } from "node:os";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { detect as v1 } from "../../v1/tiny.mjs";
import { loadNano, rules } from "../../shared/benchmarks/baselines.mjs";
import { dataPath, load, score } from "../../shared/benchmarks/metrics.mjs";

const hash = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const read = path => JSON.parse(readFileSync(path));
const old = read("v1/models/blurrr-tiny.json");
assert.equal(hash("v1/models/blurrr-tiny.json"), "4c945fd827719fa8e6a38ddaefdc50b11dbeb2106f2e11206b97e8805922cb42");
assert.equal(hash("v1/tiny.mjs"), "f36038f40ad2fad84323f77335b1163eafb8086ab38938c9ed405903b00242d9");
assert.equal(hash("v1/results/benchmark.json"), "210163338a414d99ecd242d70b3e17347d8ba05fa7263bd1f0afc3371c5491ed");
const corpora = ["v2/test", "v2/nemotron-fresh", "test", "nemotron", "screenleak"];
const files = Object.fromEntries(corpora.map(key => [key, hash(dataPath(key))]));
const warm = load("v2/dev").slice(0, 100);
const machine = { cpu: cpus()[0]?.model, node: process.version, files };
const cache = ".cache/v2-baselines.json";
const baselineOnly = process.argv.includes("--baselines");
const report = baselineOnly ? { machine, datasets: {} } : read(cache);
assert.deepEqual(report.machine, machine);

async function measure(name, detector) {
  for (const row of warm) await detector(row.text);
  for (const corpus of corpora) {
    const rows = load(corpus);
    for (const row of rows) {
      const start = performance.now();
      row.output = await detector(row.text);
      row.ms = performance.now() - start;
    }
    const group = report.datasets[corpus] ??= {};
    group[name] = score(rows);
    if (corpus === "v2/test") {
      for (const lang of ["en", "de"]) {
        const part = report.datasets[lang] ??= {};
        part[name] = score(rows.filter(row => row.lang === lang));
      }
    }
    const { covered, total, f1, benignMasked, p50 } = group[name];
    console.log(corpus, name, covered, total, f1.toFixed(4), benignMasked.toFixed(4), p50.toFixed(4));
  }
}

if (baselineOnly) {
  await measure("rules", rules);
  await measure("v1", text => v1(text, old));
  const nano = await loadNano(".cache/nano");
  assert(nano.info.verified);
  report.nano = nano.info;
  await measure("nano", text => nano.detect(text));
  nano.dispose();
} else {
  const { detect, structured } = await import("../tiny-v2.mjs");
  const path = "v2/models/blurrr-tiny-v2.json";
  const model = read(path);
  report.v2 = { hash: hash(path), bytes: statSync(path).size, threshold: model.threshold };
  await measure("parser", structured);
  await measure("v2", text => detect(text, model));
}
const destination = baselineOnly ? cache : ".cache/benchmark-v2.json";
writeFileSync(destination + ".tmp", JSON.stringify(report, null, 2) + "\n");
renameSync(destination + ".tmp", destination);
