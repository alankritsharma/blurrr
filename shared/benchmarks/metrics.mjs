import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

export function dataPath(name) {
  if (name.startsWith("v2/")) return "v2/data/" + name.slice(3) + ".jsonl";
  const family = ["nemotron", "screenleak"].includes(name) ? "shared" : "v1";
  return family + "/data/" + name + ".jsonl";
}

export function load(name) {
  const lines = readFileSync(dataPath(name), "utf8").trim().split("\n");
  const rows = lines.map(JSON.parse);
  if (name !== "screenleak") return rows;
  return rows.map(({ id, window: text, pii }) => ({
    id, text,
    spans: pii.map(({ text: value, label }) => {
      const start = text.indexOf(value);
      assert(start >= 0 && start === text.lastIndexOf(value));
      return { label, start, end: start + value.length };
    }),
  }));
}

function mark(text, spans) {
  const mask = new Uint8Array(text.length);
  for (const { start, end } of spans) {
    assert(Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= text.length && start < end);
    mask.fill(1, start, end);
  }
  return mask;
}

export function score(rows) {
  const labels = {};
  let truePositive = 0, predicted = 0, positive = 0, length = 0;
  let clean = 0, falseAlarms = 0, positiveRowsCovered = 0;
  const times = [];
  for (const { text, spans, output, ms } of rows) {
    const gold = mark(text, spans);
    const mask = mark(text, output);
    times.push(ms);
    length += text.length;
    for (let i = 0; i < text.length; i++) {
      positive += gold[i];
      predicted += mask[i];
      truePositive += gold[i] * mask[i];
    }
    if (!spans.length) {
      clean++;
      if (mask.includes(1)) falseAlarms++;
      continue;
    }
    let intact = true;
    for (const { start, end, label } of spans) {
      const entry = labels[label] ??= { covered: 0, total: 0 };
      entry.total++;
      if (mask.subarray(start, end).includes(0)) intact = false;
      else entry.covered++;
    }
    if (intact) positiveRowsCovered++;
  }
  times.sort((a, b) => a - b);
  const latency = p => times[Math.ceil(p * times.length) - 1];
  const sum = key => Object.values(labels).reduce((n, item) => n + item[key], 0);
  return {
    rows: rows.length, positiveRows: rows.length - clean, positiveRowsCovered, clean, falseAlarms,
    covered: sum("covered"), total: sum("total"),
    precision: predicted ? truePositive / predicted : null, recall: truePositive / positive,
    f1: 2 * truePositive / (predicted + positive),
    benignMasked: (predicted - truePositive) / (length - positive),
    p50: latency(0.5), p95: latency(0.95), labels,
  };
}
