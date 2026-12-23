// Synthetic text-only smoke test. See the project plan for the pinned SDK and weights.
import { cpus } from "node:os";
import { loadNano, rules } from "../../shared/benchmarks/baselines.mjs";

// Brackets indicate the exact private value. All credentials are fictional.
const fixtures = {
  secret: [
    "API key: [demo_only_4721]",
    "DB_PASSWORD=[BlueMountain47]",
    "Authorization: Bearer [FAKE_xyz.abc.demo]",
    "Passwort: [SonneMond!72]",
    "Token = '[demo-token-49]'",
    "Reset link https://example.test/reset?token=[abc-test-912]",
    "postgres://demo:[fake-pass-37]@db.example.test/app",
    "Your one-time code is [451023]",
    "Bestätigungscode [573921]",
    "Cookie: session=[demo-28-tmp]",
    '{"client_secret":"[demo-value-900]"}',
    "Sign in with [BlueMountain47] before the demo.",
  ],
  contact: [
    "Owner: [mira@example.test]",
    "To: [alex+work@example.test]",
    "E-Mail-Adresse [hallo@example.test]",
    "Contact [support@example.test] for help.",
    "Call [+1 202 555 0142]",
    "Telefon [+49 30 23125 000]",
    "Account holder: [Mira Keller]",
    "Kunde: [Jonas Sommer]",
    "Shipping address: [18 Example Street, Sampletown]",
    "Rechnung an [Musterstraße 7, 10115 Berlin]",
    "Private mobile: [(202) 555-0184]",
    "👋 Welcome back, [Mira Keller]!",
  ],
  clean: [
    "Build 451023 finished",
    "Project: BlueMountain47",
    "Version 2.4.11",
    "Region eu-central-1",
    "API key: disabled",
    "Token = null",
    "HTTP 401 Unauthorized",
    "const password = getPassword()",
    "Aktualisiert vor 15 Minuten",
    "Color #573921",
    "Order by created_at DESC",
    "SHA commit b4d12f19",
  ],
};

const cases = Object.entries(fixtures).flatMap(([group, rows]) =>
  rows.map((row, index) => {
    const start = row.indexOf("[");
    const end = row.indexOf("]") - 1;
    return { id: group + (index + 1), group, text: row.replace("[", "").replace("]", ""), start, end };
  })
);

function summarize(results) {
  const counts = { secret: 0, contact: 0, cleanFlagged: 0, missed: [], falseAlarms: [] };
  for (const { id, group, text, start, end, spans } of results) {
    const mask = new Uint8Array(text.length);
    for (const span of spans) mask.fill(1, span.start, span.end);
    if (group === "clean") {
      if (mask.includes(1)) {
        counts.cleanFlagged++;
        counts.falseAlarms.push(id);
      }
    } else if (mask.slice(start, end).every(Boolean)) {
      counts[group]++;
    } else {
      counts.missed.push(id);
    }
  }
  return counts;
}

const nano = await loadNano(process.argv[2] ?? ".");
console.log(cpus()[0]?.model, process.version, nano.info);

const detectors = {
  rules,
  nano: text => nano.detect(text),
  combined: async text => [...rules(text), ...await nano.detect(text)],
};
for (const [name, detect] of Object.entries(detectors)) {
  const results = [];
  for (const item of cases) results.push({ ...item, spans: await detect(item.text) });
  const timings = [];
  for (let pass = 0; pass < 20; pass++) {
    for (const { text } of cases) {
      const start = performance.now();
      await detect(text);
      timings.push(performance.now() - start);
    }
  }
  timings.sort((a, b) => a - b);
  const percentile = p => timings[Math.ceil(p * timings.length) - 1].toFixed(4);
  console.log(name, summarize(results), { p50_ms: percentile(0.5), p95_ms: percentile(0.95) });
}
nano.dispose();
