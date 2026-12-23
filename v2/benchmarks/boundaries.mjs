import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { structured, detect } from "../tiny-v2.mjs";

// The expected protected region is delimited by « and ».
const fixtures = [
  "Password: «Blue!Valley$42?»",
  "🔑 Passwort = '«Sonn€! & Mond?»' | Build: 547221",
  'DB_PASSWORD="«demo\\"alpha!%»" PORT=3000',
  '{"client_secret":"«test++^@#»","region":"eu"}',
  "Authorization: Bearer «fake.abc_1.2==»",
  "Cookie: «session=demo478; theme=dark»\nStatus: 200",
  "Set-Cookie: «auth=syn_test; Path=/; HttpOnly; Secure»",
  "https://example.test/?access_token=«test%20x+%23»&lang=en",
  "postgres://demo:«fiction!$»@db.example.test/app",
  "API key: «demo_812#!» | Project: Atlas",
  "Email: «demo+bill@example.test»",
  "PIN: «125489»",
  "password=«A%$#!» token=«demo.only+»",
  "password: «abc&def#ghi!»",
  "Password: «***???»",
  "Project: BlueMountain47",
  "Password: disabled",
  "const password = getPassword()",
  "API key: null",
  "Build: 451023",
  "Status: 200",
];
const model = process.argv[2] && JSON.parse(readFileSync(process.argv[2]));
for (const example of fixtures) {
  let text = "";
  const expected = [];
  for (const char of example) {
    if (char === "«") expected.push({ start: text.length });
    else if (char === "»") expected.at(-1).end = text.length;
    else text += char;
  }
  assert.deepEqual(structured(text), expected, example);
  if (model) {
    const actual = detect(text, model);
    for (const span of expected) {
      assert(actual.some(s => s.start <= span.start && s.end >= span.end), example);
    }
    if (!expected.length) assert.deepEqual(actual, [], example);
  }
}
console.log(fixtures.length, "boundary checks passed");
