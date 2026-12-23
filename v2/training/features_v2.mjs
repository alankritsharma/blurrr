import { openSync, closeSync, writeFileSync, writeSync, readFileSync } from "node:fs";
import { candidates } from "../tiny-v2.mjs";
import { probability } from "../../v1/tiny.mjs";
import { load } from "../../shared/benchmarks/metrics.mjs";
import assert from "node:assert/strict";

const v1 = JSON.parse(readFileSync("v1/models/blurrr-tiny.json"));
const summary = {};
for (const split of ["train", "dev", "documents-train", "documents-dev"]) {
  const rows = load("v2/" + split);
  const fd = openSync(".cache/" + split + ".bin", "w");
  const width = candidates("test").parts[0].features.length + 2;
  const buffer = new Uint16Array(2048 * width);
  const mining = split.endsWith("train");
  const counts = { width, total: 0, subset: 0, hardNegative: 0, missedPositive: 0 };
  let used = 0;
  function flush() {
    writeSync(fd, buffer.subarray(0, used));
    used = 0;
  }
  for (const [index, { text, spans }] of rows.entries()) {
    for (const { start, end, features } of candidates(text).parts) {
      const positive = spans.some(s => s.start < end && s.end > start);
      // The first 71 features are exactly the v1 features. Mine with frozen v1 only.
      const wrong = mining && (probability(v1, features) >= v1.threshold) !== positive;
      if (wrong) counts[positive ? "missedPositive" : "hardNegative"]++;
      assert(features.length + 2 === width && features.every(v => Number.isInteger(v) && v >= 0 && v <= 65535));
      buffer[used++] = +positive;
      buffer[used++] = wrong ? 2 : 1;
      buffer.set(features, used);
      used += features.length;
      if (used === buffer.length) flush();
      counts.total++;
      if (index < 10000) counts.subset++;
    }
  }
  flush();
  closeSync(fd);
  summary[split] = counts;
  console.log(split, counts);
}
writeFileSync(".cache/v2-features.json", JSON.stringify(summary));
