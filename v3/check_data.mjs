// Verify the v3 rows independently of the Python generator, then record how varied they are.
// No weights are loaded. Run from the repository root: node v3/check_data.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { candidates, assemble } from "../v2/tiny-v2.mjs";

const splits = ["train", "dev", "test"];
const read = path => readFileSync(path, "utf8").trim().split("\n").map(JSON.parse);
const data = Object.fromEntries(splits.map(split => [split, read(`v3/data/${split}.jsonl`)]));
const critical = new Set(["password", "api_key", "otp", "cookie", "link", "bearer", "connection"]);

// Each labeled slice must look like its label. A shifted offset breaks these quickly.
const shapes = {
  email: /^[\w.+-]+@[\w.-]+\.(?:com|org|net|example|test)$/i,
  phone: /^[+(\d][\d ()+/.-]{7,}\d$/,
  person: /^\p{L}[\p{L}\p{M} .,'-]*$/u,
  username: /^[a-z][a-z0-9._-]+$/,
  address: /^(?:\d|Flat |Am |\p{Lu}).*[\p{L}\d.]$/u,
  finance: /^[\dA-Z][\dA-Z -]*\d$/,
  otp: /^[\dA-Za-z][\dA-Za-z -]*#?$/,
  cookie: /^[^\s;"']+(?:; ?[^;"']+)*$/,
  bearer: /^[\w.+/=-]{12,}$/,
  api_key: /^[\w+/][\w.+/= -]{14,}$/,
  link: /^[\w%-]{16,}$/,
  connection: /^[^\s@:/]{6,}$/,
  birthdate: /\d{4}/,
  gov_id: /^[A-Z\d][A-Z\d -]{7,}$/,
  password: /^\S(?:.*\S)?$/u,
};
const reserved = /@(?:[\w-]+\.)*(?:example\.(?:com|org|net)|example|test)$/i;
const luhn = value => [...value].reverse().reduce((sum, digit, i) => {
  const n = digit * (1 + i % 2);
  return sum + n - 9 * (n > 9);
}, 0) % 10 === 0;
const iban = value => [...(value.slice(4) + value.slice(0, 4))].map(c => parseInt(c, 36)).join("")
  .match(/\d{1,7}/g).reduce((rest, part) => Number(BigInt(rest + part) % 97n).toString(), "") === "1";

const report = { splits: {} };
const failures = [];
const owner = { app: new Map(), screen: new Map(), text: new Map(), value: new Map() };
function claim(kind, key, split) {
  const before = owner[kind].get(key);
  assert(before === undefined || before === split, `${kind} shared by ${before} and ${split}: ${key}`);
  owner[kind].set(key, split);
}

for (const split of splits) {
  const labels = {}, langs = {}, lengths = [], uncovered = {};
  for (const { id, lang, app, screen, text, spans } of data[split]) try {
    assert(!text.includes("{{"), id + " has an unfilled slot");
    assert.equal(text, text.trim(), id);
    assert(!owner.text.has(text.toLowerCase()), id + " duplicates another row");
    claim("app", app, split);
    claim("screen", screen, split);
    claim("text", text.toLowerCase(), split);
    let last = 0, visible = "";
    for (const { label, start, end } of spans) {
      const value = text.slice(start, end);
      assert(start >= last && end > start && end <= text.length, id + " has bad offsets");
      assert.match(value, shapes[label] ?? assert.fail(label), id + " " + label);
      if (label === "email") assert.match(value, reserved, id);
      const digits = value.replace(/[ -]/g, "");
      if (label === "finance" && /^\d{15,16}$/.test(digits)) assert(!luhn(digits), id + " passes the card checksum");
      if (label === "finance" && /^[A-Z]{2}\d{2}/.test(digits)) assert(!iban(digits), id + " passes the IBAN checksum");
      if (value.length > 8) claim("value", value.toLowerCase(), split);
      visible += text.slice(last, start) + "\u0000";
      last = end;
      labels[label] = (labels[label] ?? 0) + 1;
    }
    visible += text.slice(last);
    // Nothing recognizable as private may be left outside the labels.
    assert.doesNotMatch(visible, /[\w.+-]+@(?:[\w-]+\.)+[a-z]{2,}/i, id + " leaves an email unlabeled");
    assert.doesNotMatch(visible, /555-01\d\d|\beyJ\w{8}/, id + " leaves a phone or token unlabeled");
    for (const { start, end } of spans) {
      const value = text.slice(start, end);
      if (value.length > 3) assert(!visible.toLowerCase().includes(value.toLowerCase()), id + " also shows a private value unlabeled");
    }
    // Could v2's tokenizer and parser hide each value completely if every decision were right?
    const { parts, mandatory } = candidates(text);
    const ideal = parts.map(p => Number(spans.some(s => s.start < p.end && s.end > p.start)));
    const output = assemble(text, mandatory, parts, ideal, 0.5);
    for (const { label, start, end } of spans) {
      let at = start;
      for (const region of output) if (region.start <= at && region.end > at) at = region.end;
      if (at < end) uncovered[label] = (uncovered[label] ?? 0) + 1;
    }
    langs[lang] = (langs[lang] ?? 0) + 1;
    lengths.push(text.length);
  } catch (error) {
    failures.push(error.message.split("\n")[0] + " · " + JSON.stringify(error.actual ?? "").slice(0, 160));
  }
  lengths.sort((a, b) => a - b);
  const rows = data[split];
  report.splits[split] = {
    sha256: createHash("sha256").update(readFileSync(`v3/data/${split}.jsonl`)).digest("hex"),
    rows: rows.length, clean: rows.filter(r => !r.spans.length).length, langs,
    apps: new Set(rows.map(r => r.app)).size, screens: new Set(rows.map(r => r.screen)).size,
    medianLength: lengths[lengths.length >> 1], p95Length: lengths[Math.floor(lengths.length * 0.95)],
    labels: Object.fromEntries(Object.entries(labels).sort((a, b) => b[1] - a[1])),
    credentialSpans: Object.entries(labels).reduce((n, [k, v]) => n + (critical.has(k) ? v : 0), 0),
    v2CandidateMisses: uncovered,
  };
}

if (failures.length) {
  console.error(failures.slice(0, 40).join("\n"));
  assert.fail(failures.length + " rows failed");
}

// The evaluation files must stay independent of this training data.
const held = ["v1/data/test", "v2/data/test", "v2/data/dev", "v2/data/nemotron-fresh", "v2/data/documents-dev",
              "shared/data/nemotron", "shared/data/screenleak"].flatMap(name => read(name + ".jsonl"));
const heldText = held.map(row => (row.text ?? row.window).toLowerCase());
const known = new Set(heldText);
const blob = heldText.join("\n");
report.overlapWithEvaluation = {
  identicalRows: data.train.filter(r => known.has(r.text.toLowerCase())).length,
  sharedPrivateValues: [...owner.value].filter(([value, split]) => split === "train" && blob.includes(value)).map(([v]) => v),
};
assert.equal(report.overlapWithEvaluation.identicalRows, 0);
// Reserved phone numbers are scarce and a lone surname can match a company. No secret, email or full name may recur.
assert(report.overlapWithEvaluation.sharedPrivateValues.every(value => shapes.phone.test(value) || /^\p{L}+$/u.test(value)));

// Screens written for different splits should not be paraphrases of each other.
const screens = readdirSync("v3/data/screens").flatMap(file => {
  const body = readFileSync("v3/data/screens/" + file, "utf8");
  return body.split(/^=== (?=\S+ \| (?:en|de) \| )/m).slice(1).map(part => {
    const [head, ...lines] = part.split("\n");
    const words = lines.join(" ").replace(/\{\{.*?\}\}/g, " ").toLowerCase().match(/\p{L}{3,}/gu) ?? [];
    return { split: file.match(/^[a-z]+/)[0], head, words: new Set(words) };
  });
});
const pairs = [];
for (const [i, a] of screens.entries()) {
  for (const b of screens.slice(i + 1)) {
    const shared = [...a.words].filter(w => b.words.has(w)).length;
    pairs.push({ score: shared / (a.words.size + b.words.size - shared), cross: a.split !== b.split,
                 pair: [a, b].map(s => `${s.split}: ${s.head} [${[...s.words].slice(0, 4).join(" ")}]`) });
  }
}
pairs.sort((a, b) => b.score - a.score);
const closest = cross => pairs.find(p => p.cross === cross);
report.screens = { total: screens.length, closestAcrossSplits: closest(true), closestWithinSplit: closest(false) };
assert(closest(true).score < 0.5, "Two screens in different splits are too similar");

// The same measurements for v2, so the gain in variety is visible.
function variety(rows) {
  const skeletons = new Set(), words = new Map(), names = new Set();
  let phrases = 0, multiline = 0;
  for (const { text, spans } of rows) {
    let last = 0, outside = "";
    for (const { label, start, end } of spans) {
      outside += text.slice(last, start) + `<${label}>`;
      if (label === "password" && /\S\s\S/.test(text.slice(start, end))) phrases++;
      if (label === "person") names.add(text.slice(start, end));
      last = end;
    }
    outside += text.slice(last);
    skeletons.add(outside.replace(/[\da-f]*\d[\w.,-]*/g, "N"));
    for (const word of new Set(outside.toLowerCase().match(/\p{L}{2,}/gu))) words.set(word, (words.get(word) ?? 0) + 1);
    if (text.includes("\n")) multiline++;
  }
  return { rows: rows.length, distinctLayoutsPer1000: Math.round(1000 * skeletons.size / rows.length),
           contextWordsSeen10Times: [...words.values()].filter(n => n >= 10).length,
           distinctNames: names.size, multiwordPasswords: phrases, multilineRows: multiline };
}
report.variety = { v2First10000: variety(read("v2/data/train.jsonl").slice(0, 10000)), v3: variety(data.train) };
writeFileSync("v3/data/stats.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 1));
console.log("All checks passed");
