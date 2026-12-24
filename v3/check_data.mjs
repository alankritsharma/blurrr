// Verify the v3 rows independently of the Python generator, then record how varied they are.
// No weights are loaded. Run from the repository root: node v3/check_data.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { candidates, assemble } from "../v2/tiny-v2.mjs";

const splits = ["train", "dev", "test"];
const read = path => readFileSync(path, "utf8").trim().split("\n").map(JSON.parse);
const rounds = { splits: "", round2: "-round2", round3: "-round3", round4: "-round4" };
const data = Object.fromEntries(splits.map(split => [split, read(`v3/data/${split}.jsonl`)]));
const extra = Object.fromEntries(splits.map(split => [split, read(`v3/data/${split}-round2.jsonl`)]));
const sourced = Object.fromEntries(splits.map(split => [split, read(`v3/data/${split}-round3.jsonl`)]));
const fourth = Object.fromEntries(splits.map(split => [split, read(`v3/data/${split}-round4.jsonl`)]));
const byRound = { splits: data, round2: extra, round3: sourced, round4: fourth };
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
  gov_id: /^[A-Z\d][A-Z\d /-]{7,}$/,
  password: /^\S(?:[^]*\S)?$/u,
  private_key: /^[\w+/]{64}(?:\n|\\n)(?:[\w+/]{64}(?:\n|\\n))*[\w+/]{20,}={0,2}$/,
  ip: /^(?:192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$|^2001:db8:[\da-f:]+$/,
  customer_id: /^[A-Z\d][A-Z\d-]{7,}$/,
  license_plate: /^[A-Z\d]{1,7}[ -][A-Z\d]{1,4}(?: \d{1,4})?$|^\d[A-Z]{3}\d{3}$/,
};
const reserved = /@(?:[\w-]+\.)*(?:example\.(?:com|org|net)|example|test)$/i;
const luhn = value => [...value].reverse().reduce((sum, digit, i) => {
  const n = digit * (1 + i % 2);
  return sum + n - 9 * (n > 9);
}, 0) % 10 === 0;
const iban = value => [...(value.slice(4) + value.slice(0, 4))].map(c => parseInt(c, 36)).join("")
  .match(/\d{1,7}/g).reduce((rest, part) => Number(BigInt(rest + part) % 97n).toString(), "") === "1";

// Real vendor formats would trip secret scanners, and could be someone's key.
const vendorKey = /\b(?:gh[pousr]_\w{20}|github_pat_|glpat-|sk_(?:live|test)_|AKIA\w{12}|ASIA\w{12}|AIza\w|xox[abprs]-|sk-(?:ant|proj)|SG\.\w{10}|dop_v1_|npm_\w{20}|hooks\.slack)/;
const publicIp = /(?<![\d.])(?!0\.0\.0\.0|10\.|127\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/;

const report = { splits: {}, round2: {}, round3: {}, round4: {} };
const failures = [];
const labelOf = new Map();
const owner = { app: new Map(), screen: new Map(), text: new Map(), value: new Map() };
function claim(kind, key, split) {
  const before = owner[kind].get(key);
  assert(before === undefined || before === split, `${kind} shared by ${before} and ${split}: ${key}`);
  owner[kind].set(key, split);
}

for (const [round, suffix] of Object.entries(rounds)) for (const split of splits) {
  const rows = byRound[round][split];
  const labels = {}, langs = {}, lengths = [], uncovered = {}, kinds = {};
  for (const { id, lang, app, screen, text, spans, part, noise, origin } of rows) try {
    if (part) kinds[noise ?? part] = (kinds[noise ?? part] ?? 0) + 1;
    // One value may be shortened here, so it alone need not match its full shape.
    let shortened = noise === "cut-off" || noise === "typing" ? 1 : 0;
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
      assert.equal(value, value.trim(), id + " labels loose whitespace");
      const complete = (shapes[label] ?? assert.fail(label)).test(value) && (label !== "email" || reserved.test(value));
      assert(complete || shortened-- > 0, `${id} ${label}: ${value}`);
      const digits = value.replace(/[ -]/g, "");
      if (label === "finance" && /^\d{15,16}$/.test(digits)) assert(!luhn(digits), id + " passes the card checksum");
      if (label === "finance" && /^[A-Z]{2}\d{2}/.test(digits)) assert(!iban(digits), id + " passes the IBAN checksum");
      // A shortened value such as `eyJhbGciOi…` is a common prefix, so only whole values are compared.
      if (value.length > 8 && complete && !/^(?:…|\.{3})/.test(text.slice(end))) {
        claim("value", value.toLowerCase(), split);
        labelOf.set(value.toLowerCase(), label);
      }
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
    assert.doesNotMatch(text, vendorKey, id + " contains a real vendor key format");
    if (round === "round3") {
      assert(origin, id + " does not name its source");
      assert.doesNotMatch(visible, publicIp, id + " leaves an IP address unlabeled");
      assert.doesNotMatch(visible, part === "interface" ? /@@|%\{/ : /@@/, id + " has a leftover placeholder");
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
  report[round][split] = {
    sha256: createHash("sha256").update(readFileSync(`v3/data/${split}${suffix}.jsonl`)).digest("hex"),
    ...(suffix && { kinds }),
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

// Each lookalike pair shows one value twice: labeled in the first row and unlabeled in the second.
for (const split of splits) {
  const pairs = Map.groupBy(extra[split].filter(row => row.pair), row => row.pair);
  for (const [id, [secret, harmless, ...others]] of pairs) {
    assert(!others.length && secret.spans.length === 1 && !harmless.spans.length, id);
    const { start, end } = secret.spans[0];
    assert(harmless.text.includes(secret.text.slice(start, end)), id + " does not share its value");
  }
  report.round2[split].pairs = pairs.size;
}

// Round four: one value in two roles, everyday rows without anything private, and no phrasing shared between splits.
const cue = /pass(?:word|wort|phrase)|kennwort|\bpw\b/i;
const phrasing = {};
for (const split of splits) {
  const rows = fourth[split], pairs = Map.groupBy(rows.filter(row => row.pair), row => row.pair);
  const values = new Map();
  for (const [id, [secret, harmless, ...others]] of pairs) {
    assert(!others.length && secret.spans.length === 1 && !harmless.spans.length, id);
    const value = secret.text.slice(secret.spans[0].start, secret.spans[0].end);
    assert(harmless.text.includes(value), id + " does not share its value");
    values.set(harmless.id, value);
  }
  let after = 0;
  const layouts = new Set();
  phrasing[split] = new Set();
  for (const { id, part, screen, text, spans } of rows) {
    assert.equal(spans.length, part === "everyday" || values.has(id) ? 0 : 1, id);
    const [{ label, start, end } = {}] = spans;
    const value = spans.length ? text.slice(start, end) : values.get(id);
    if (label === "password" && !cue.test(text.slice(0, start)) && cue.test(text.slice(end))) { after++; layouts.add(screen); }
    for (const line of (value ? text.replaceAll(value, "<value>") : text).split("\n")) {
      const plain = line.trim().toLowerCase().replace(/\d[\d.,:]*/g, "N");
      if ((plain.replace("<value>", "").match(/\p{L}+/gu) ?? []).length > 3) phrasing[split].add(plain);
    }
  }
  Object.assign(report.round4[split], { pairs: pairs.size, passwordsBeforeTheirLabel: after, layoutsWithPasswordFirst: layouts.size });
}
for (const [a, b] of [["train", "dev"], ["train", "test"], ["dev", "test"]]) {
  const shared = [...phrasing[a]].filter(line => phrasing[b].has(line));
  assert(!shared.length, `${a} and ${b} share round four text: ${shared.slice(0, 3).join(" / ")}`);
}

// GitLab wording of three words or more belongs to one split. Short labels such as Status may repeat.
const wording = Object.fromEntries(splits.map(split => [split, new Set(sourced[split].filter(row => row.part === "interface").flatMap(row => {
  let last = 0, outside = "";
  for (const { start, end } of row.spans) { outside += row.text.slice(last, start) + "<value>"; last = end; }
  return (outside + row.text.slice(last)).split(/\n|\t| {2,}| \| | · |: /).map(line => line.trim().toLowerCase());
}).filter(line => !/\d/.test(line) && (line.replace(/<[\w-]+>/g, "").match(/\p{L}+/gu) ?? []).length > 3))]));
for (const split of ["dev", "test"]) {
  const shared = [...wording[split]].filter(line => wording.train.has(line));
  assert(!shared.length, `${split} repeats training text: ${shared.slice(0, 3).join(" / ")}`);
}

// The evaluation files must stay independent of this training data.
const held = ["v1/data/test", "v2/data/test", "v2/data/dev", "v2/data/nemotron-fresh", "v2/data/documents-dev",
              "shared/data/nemotron", "shared/data/screenleak"].flatMap(name => read(name + ".jsonl"));
const heldText = held.map(row => (row.text ?? row.window).toLowerCase());
const known = new Set(heldText);
const blob = heldText.join("\n");
report.overlapWithEvaluation = {
  identicalRows: [...data.train, ...extra.train, ...sourced.train, ...fourth.train].filter(r => known.has(r.text.toLowerCase())).length,
  sharedPrivateValues: [...owner.value].filter(([value, split]) => split === "train" && blob.includes(value)).map(([v]) => v),
};
assert.equal(report.overlapWithEvaluation.identicalRows, 0);
// Reserved phone numbers are scarce, birth dates repeat by chance, and a lone surname can match a company.
// No secret, email, address or full name may recur.
assert(report.overlapWithEvaluation.sharedPrivateValues.every(value =>
  ["phone", "birthdate"].includes(labelOf.get(value)) || labelOf.get(value) === "person" && !value.includes(" ")));

// Screens written for different splits should not be paraphrases of each other.
const files = ["", "round2/", "round4/"].flatMap(folder => readdirSync("v3/data/screens/" + folder)
  .filter(name => name.endsWith(".txt")).map(name => folder + name));
const screens = files.flatMap(file => {
  const body = readFileSync("v3/data/screens/" + file, "utf8");
  return body.split(/^=== (?=\S+ \| (?:en|de) \| )/m).slice(1).map(part => {
    const [head, ...lines] = part.split("\n");
    const words = lines.join(" ").replace(/\{\{.*?\}\}/g, " ").toLowerCase().match(/\p{L}{3,}/gu) ?? [];
    return { split: file.match(/(train|dev|test)[^/]*$/)[1], head, words: new Set(words) };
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
report.variety = { v2First10000: variety(read("v2/data/train.jsonl").slice(0, 10000)), v3: variety(data.train), v3WithRound2: variety([...data.train, ...extra.train]),
  v3WithRound3: variety([...data.train, ...extra.train, ...sourced.train]),
  v3WithRound4: variety([...data.train, ...extra.train, ...sourced.train, ...fourth.train]) };
writeFileSync("v3/data/stats.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 1));
console.log("All checks passed");
