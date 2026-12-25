// Score text detectors on public benchmarks that this project did not write or train on.
//   node shared/benchmarks/outside.mjs [detector ...] [--only newmean|piimb] [--out file.json]
// OUTSIDE.md has the download commands. The files stay under .cache, because their licenses are non-commercial.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import assert from "node:assert/strict";
import { detect as v1 } from "../../tiny.mjs";
import { detect as v2 } from "../../tiny-v2.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));

const SOURCES = {
  newmean: {
    path: ".cache/benchmarks/newmean/test.jsonl",
    sha256: "adf5315b3415f1fb4f636c585a090fb2b2eb510757cc4cf9164b6a0db667e975",
    row: r => ({ text: r.text, lang: r.lang, spans: r.spans }),
  },
  piimb: {
    path: ".cache/benchmarks/piimb/test_sentences.jsonl",
    sha256: "5ff46f3a80316318794f94596fa374060d70f2f32a85909f958cbabc70bae41f",
    row: r => ({ text: r.text, lang: r.language, spans: r.entities, task: r.task_name }),
  },
};

// The round 6 research models are not on main. ROUND6 can point to a checkout of their folder.
// Adapted from Vinayak Joshi’s pinned PR #8 benchmark. Preserve source hashes and scoring.
import {makeDetector} from './models.mjs';
import {create as selected} from './selected.mjs';
import {makeAligned} from '../round4/align.mjs';
import {make as makeRecall} from '../round6/infer.mjs';
const varied=()=>read("next/vinayak/varied/model.json");
const DETECTORS = {
  v1: () => { const model = read("models/blurrr-tiny.json"); return text => v1(text, model); },
  v2: () => { const model = read("models/blurrr-tiny-v2.json"); return text => v2(text, model); },
  wide: () => makeAligned(varied(),read("next/round3/gate.json"),"wide"),
  "r6-selective": () => makeRecall(varied(),read("next/round6/plus.json"),false),
  "r6-recall": () => makeDetector("recall6"),
  "r7-selected": selected,
  "r7-refit": () => makeDetector("refit7"),
  "mini-span": () => makeDetector("mini-span"),
};
// Newmean labels employers, schools and public profile pages. Our rules leave those visible, so "our rules" skips them.
const publicForUs = span => span.label === "ORG" || (span.label === "URL" && span.level === 2);
const TASKS = ["ai4privacy-en", "ai4privacy-multi", "nemotron-pii", "gretel", "privy", "mapa-eur-lex"];
const GROUPS = {
  newmean: {
    "all 54 languages": { belongs: () => true },
    English: { belongs: row => row.lang === "en" },
    German: { belongs: row => row.lang === "de" },
    "English and German, our rules": { belongs: row => row.lang === "en" || row.lang === "de", ignored: publicForUs },
  },
  piimb: {
    ...Object.fromEntries(TASKS.map(task => [task, { belongs: row => row.task === task }])),
    "ai4privacy-multi, German": { belongs: row => row.task === "ai4privacy-multi" && row.lang === "de" },
  },
};

function parse(source, line) {
  const row = SOURCES[source].row(JSON.parse(line));
  // The files count characters. JavaScript counts UTF-16 units, which differ after an emoji.
  const offsets = [0];
  for (const char of row.text) offsets.push(offsets.at(-1) + char.length);
  row.spans = row.spans.map(span => ({ ...span, start: offsets[span.start], end: offsets[span.end] }));
  assert(row.spans.every(({ start, end }) => start < end), source + " has a bad span");
  return row;
}

const tally = () => ({ characters: 0, private: 0, masked: 0, hit: 0, values: 0, hidden: 0, rows: 0, rowsHidden: 0, clean: 0, flagged: 0, labels: {} });

function count(sum, { text, spans }, output, ignored = () => false) {
  const gold = new Uint8Array(text.length), mask = new Uint8Array(text.length);
  for (const span of spans) gold.fill(1, span.start, span.end);
  for (const span of spans) if (ignored(span)) gold.fill(2, span.start, span.end);
  for (const { start, end } of output) mask.fill(1, start, end);
  let touched = false;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (gold[i] === 2 || (unit >= 0xdc00 && unit < 0xe000)) continue;
    sum.characters++;
    sum.private += gold[i];
    sum.masked += mask[i];
    sum.hit += gold[i] & mask[i];
    touched ||= mask[i] === 1;
  }
  const wanted = spans.filter(span => !ignored(span));
  if (!wanted.length) {
    sum.clean++;
    sum.flagged += touched;
    return;
  }
  let complete = true;
  for (const { start, end, label, subtype } of wanted) {
    const hidden = !mask.subarray(start, end).includes(0);
    const entry = sum.labels[label === "SECRET" ? "SECRET " + subtype : label] ??= [0, 0];
    entry[0] += hidden;
    entry[1]++;
    sum.values++;
    sum.hidden += hidden;
    complete &&= hidden;
  }
  sum.rows++;
  sum.rowsHidden += complete;
}

function add(sum, part) {
  for (const [key, value] of Object.entries(part)) if (key !== "labels") sum[key] += value;
  for (const [label, [hidden, total]] of Object.entries(part.labels)) {
    const entry = sum.labels[label] ??= [0, 0];
    entry[0] += hidden;
    entry[1] += total;
  }
}

function finish(sum) {
  const precision = sum.masked ? sum.hit / sum.masked : 0, recall = sum.hit / sum.private;
  const f = beta => sum.hit ? (1 + beta ** 2) * precision * recall / (beta ** 2 * precision + recall) : 0;
  const labels = Object.fromEntries(Object.entries(sum.labels).sort(([a], [b]) => a < b ? -1 : 1));
  return { ...sum, labels, precision, recall, f1: f(1), f2: f(2), miss: 1 - recall, over: (sum.masked - sum.hit) / (sum.characters - sum.private) };
}

async function work({ source, detector, lines }, loaded) {
  const detect = await (loaded[detector] ??= DETECTORS[detector]());
  const groups = Object.entries(GROUPS[source]);
  const sums = Object.fromEntries(groups.map(([name]) => [name, tally()]));
  for (const line of lines) {
    const row = parse(source, line), output = detect(row.text);
    for (const [name, { belongs, ignored }] of groups) if (belongs(row)) count(sums[name], row, output, ignored);
  }
  return sums;
}

function print(results, chosen) {
  const percent = value => (100 * value).toFixed(1).padStart(5);
  for (const source of Object.keys(results)) for (const group of Object.keys(GROUPS[source])) {
    console.log(`\n${source} | ${group}\n${"".padEnd(14)} miss%  over%  F1     F2     values hidden   clean rows flagged`);
    for (const name of chosen) {
      const r = results[source][name][group];
      console.log(name.padEnd(14), percent(r.miss), percent(r.over) + " ", r.f1.toFixed(3), " " + r.f2.toFixed(3),
        ` ${r.hidden}/${r.values}`.padEnd(16), `${r.flagged}/${r.clean}`);
    }
  }
  console.log("");
  for (const name of chosen) {
    if (results.newmean) {
      const secrets = Object.entries(results.newmean[name]["all 54 languages"].labels).filter(([label]) => label.startsWith("SECRET"));
      const [hidden, total] = [0, 1].map(i => secrets.reduce((n, [, entry]) => n + entry[i], 0));
      console.log(name.padEnd(14), `newmean secrets fully hidden: ${hidden}/${total}`);
    }
    if (results.piimb) {
      const mean = TASKS.reduce((n, task) => n + results.piimb[name][task].f2, 0) / TASKS.length;
      console.log(name.padEnd(14), `piimb average F2, as on its leaderboard: ${mean.toFixed(3)}`);
    }
  }
}

if (!isMainThread) {
  const loaded = {};
  parentPort.on("message", async job => parentPort.postMessage(await work(job, loaded)));
} else {
  const args = process.argv.slice(2);
  const option = name => args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : undefined;
  const out = option("--out"), only = option("--only");
  assert(!only || SOURCES[only], `Unknown benchmark ${only}. Known: ${Object.keys(SOURCES).join(", ")}`);
  const known = Object.keys(DETECTORS);
  const chosen = args.length ? args : known;
  for (const name of chosen) assert(known.includes(name), `Unknown detector ${name}. Known: ${known.join(", ")}`);

  const jobs = [], results = {};
  for (const source of only ? [only] : Object.keys(SOURCES)) {
    const { path, sha256 } = SOURCES[source];
    assert(existsSync(path), `Missing ${path}. See shared/benchmarks/OUTSIDE.md for the download commands.`);
    const bytes = readFileSync(path);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), sha256, "Unexpected contents in " + path);
    const lines = bytes.toString("utf8").trimEnd().split("\n");
    results[source] = Object.fromEntries(chosen.map(name => [name, Object.fromEntries(Object.keys(GROUPS[source]).map(group => [group, tally()]))]));
    for (const detector of chosen) for (let i = 0; i < lines.length; i += 500) jobs.push({ source, detector, lines: lines.slice(i, i + 500) });
  }

  // Leave some cores free so the machine stays usable.
  const count = Math.min(4, Math.max(1, availableParallelism() - 2), jobs.length);
  await Promise.all(Array.from({ length: count }, () => new Promise((done, failed) => {
    const worker = new Worker(new URL(import.meta.url));
    let job;
    const next = () => { job = jobs.pop(); if (job) worker.postMessage(job); else worker.terminate().then(done, failed); };
    worker.on("error", failed).on("message", sums => {
      for (const [group, sum] of Object.entries(sums)) add(results[job.source][job.detector][group], sum);
      next();
    });
    next();
  })));

  for (const bySource of Object.values(results)) for (const byName of Object.values(bySource)) {
    for (const group of Object.keys(byName)) byName[group] = finish(byName[group]);
  }
  print(results, chosen);
  if (out) writeFileSync(out, JSON.stringify({ sources: Object.fromEntries(Object.keys(results).map(name => [name, SOURCES[name].sha256])), results }, null, 1) + "\n");
}
