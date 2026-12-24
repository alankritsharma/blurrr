// Check screens captured from real apps and show what is still missing.
// Run from the repository root: node v3/check_real.mjs [file.jsonl ...]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { GOAL, LABELS } from "./capture/labels.mjs";

const folder = "v3/data/real/";
const files = process.argv.length > 2 ? process.argv.slice(2)
  : existsSync(folder) ? readdirSync(folder).filter(name => name.endsWith(".jsonl")).map(name => folder + name) : [];
if (!files.length) {
  console.error(`No captures found. Export them from the labelling page and move the file into ${folder}`);
  process.exit(1);
}

const escape = value => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const errors = [], warnings = [], ids = new Set(), texts = new Map(), rows = [];
for (const file of files) for (const [index, line] of readFileSync(file, "utf8").trim().split("\n").entries()) {
  let row;
  try { row = JSON.parse(line); } catch { errors.push(`${file} line ${index + 1}: not valid JSON`); continue; }
  const fail = message => errors.push(`${row.id ?? file + " line " + (index + 1)} (${row.app}): ${message}`);
  if (typeof row.id !== "string" || typeof row.text !== "string" || !row.text || !Array.isArray(row.spans)) {
    fail("id, text or spans is missing");
    continue;
  }
  if (ids.has(row.id)) fail("appears twice. Each export holds every checked screen, so keep only the newest file");
  else if (texts.has(row.text)) fail(`has the same text as ${texts.get(row.text)}`);
  ids.add(row.id);
  texts.set(row.text, row.id);
  if (!row.app) fail("has no app name");
  if (!/^[a-z]{2}$/.test(row.lang)) fail("language must be two letters, such as en");

  let end = 0;
  for (const span of row.spans) {
    const value = row.text.slice(span.start, span.end);
    if (!LABELS.has(span.label)) fail(`unknown label ${span.label}`);
    if (!Number.isInteger(span.start) || !Number.isInteger(span.end) || span.start < end || span.end <= span.start || span.end > row.text.length)
      fail(`label ${span.label} at ${span.start} to ${span.end} overlaps another or is out of range`);
    else if (value !== value.trim()) fail(`label ${span.label} includes loose spaces`);
    end = Math.max(end, span.end);
  }
  rows.push(row);

  // Values are not printed, in case a real one slipped in.
  const warn = message => warnings.push(`${row.id} (${row.app}): ${message}`);
  const covered = (from, to) => row.spans.some(span => span.start < to && span.end > from);
  const loose = pattern => [...row.text.matchAll(pattern)].filter(match => !covered(match.index, match.index + match[0].length));
  const emails = loose(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi).length;
  const tokens = loose(/eyJ[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----\s+[\w+/]{20}/g).length;
  if (emails) warn(`${emails} email address(es) without a label`);
  if (tokens) warn(`${tokens} token(s) or private key(s) without a label`);
  const copies = new Set(row.spans.map(span => row.text.slice(span.start, span.end)).filter(value => value.length > 3
    && loose(new RegExp(`(?<![\\p{L}\\p{N}])${escape(value)}(?![\\p{L}\\p{N}])`, "gu")).length));
  if (copies.size) warn(`${copies.size} labelled value(s) also appear without a label`);
}

const count = values => Object.entries(Object.groupBy(values, value => value)).map(([key, all]) => [key, all.length]).sort((a, b) => b[1] - a[1]);
const labelled = new Map([...LABELS.keys()].map(label => [label, new Set()]));
for (const row of rows) for (const span of row.spans) labelled.get(span.label)?.add(row.app);
const apps = count(rows.map(row => row.app));
console.log(`${rows.length} of ${GOAL.screens} screens, ${apps.length} of ${GOAL.apps} apps, ${rows.filter(row => !row.spans.length).length} with nothing private`);
console.log("Languages:", count(rows.map(row => row.lang)).map(([key, n]) => `${key} ${n}`).join(", "));
console.log("Screens per app:", apps.map(([key, n]) => `${key} ${n}`).join(", "));
const thin = [...labelled].filter(([label, seen]) => label !== "other" && seen.size < 3);
if (thin.length) console.log("Seen in fewer than 3 apps:", thin.map(([label, seen]) => `${label} ${seen.size}`).join(", "));
if (warnings.length) console.log(`\nLook again at these:\n  ${warnings.join("\n  ")}`);
if (errors.length) {
  console.error(`\nFix these:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
console.log("\nAll files are valid");
