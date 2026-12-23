import { readFileSync } from "node:fs";
import { candidates, probability } from "../tiny.mjs";

const split = process.argv[2];
if (!["train", "dev"].includes(split)) throw new Error("Expected train or dev");
const rows = readFileSync("v1/data/" + split + ".jsonl", "utf8").trim().split("\n").map(JSON.parse);
const model = process.argv[3] && JSON.parse(readFileSync(process.argv[3], "utf8"));
for (const { text, spans } of rows) {
  const values = candidates(text).map(({ start, end, features }) => {
    if (model) return probability(model, features);
    const target = spans.some(s => start < s.end && end > s.start);
    return [Number(target), ...features];
  });
  console.log(JSON.stringify(values));
}
