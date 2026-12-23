import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { createRedactor } from "@newmean-ai/pii";

// Deliberately small baseline. Each pattern captures the value in its first group.
const patterns = [
  /([\w.+-]+@[\w.-]+\.[a-z]{2,})/gid,
  /(?:password|passwort|api[ _-]?key|token|secret|session)["']?\s*[:=]\s*["']?([^\s"';,}&]+)/gid,
  /\bbearer\s+([^\s,;]+)/gid,
  /\b(?:code|bestätigungscode)\s+(?:is\s+)?(\d{6})\b/gid,
  /:\/\/[^\s/:@]+:([^\s@]+)@/gd,
];

export function rules(text) {
  const spans = [];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const [start, end] = match.indices[1];
      spans.push({ start, end });
    }
  }
  return spans;
}

export function loadNano(modelFolder) {
  return createRedactor({
    size: "nano",
    variant: "q4",
    engine: "builtin",
    fetch: async url => new Response(await readFile(join(modelFolder, basename(new URL(url).pathname)))),
  });
}
