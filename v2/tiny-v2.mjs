// Tiny v2. All indices are half-open UTF-16 offsets into the original string.
import { candidates as wordCandidates, probability } from "../v1/tiny.mjs";

const fields = /\b(?:[\w.-]+_)?(?:pass(?:word|wort|phrase|wd)|kennwort|geheimnis|api[ _-]?(?:key|schlüssel)|secret|access[ _-]?token|zugriffstoken|token|session(?:id)?|pin|otp|tan|einmalcode|bestätigungscode|verification code|one-time code|security code|2fa)\b["']?(?:\*{2})?[ \t]*(?:[:=](?:\*{2}(?=\s))?[ \t]*|(?:is|ist)\s+|→\s*|⇢\s*|»\s*|\s+)/giu;
const emptyValue = /^(?:disabled|deaktiviert|null|none|undefined|true|false|not set|get\w+\(\)|required|reset|expired|field|policy|manager|change|value|was|for|to|and|in|of|the|with|on|should|has|must|can|will|or|your|from|when|please|are|is|not|does|at|as|be|by|that|validation)$/i;

function merge(spans, text) {
  const result = [];
  for (const { start, end } of spans.sort((a, b) => a.start - b.start)) {
    const prev = result.at(-1);
    const bridge = prev && text !== undefined && /^[\s,.-]{0,3}$/.test(text.slice(prev.end, start));
    if (prev && (start <= prev.end || bridge)) prev.end = Math.max(prev.end, end);
    else result.push({ start, end });
  }
  return result;
}

function readValue(text, start) {
  const quote = text[start];
  if (quote === "[") {
    const close = text.indexOf("]", start + 1);
    if (close > start && !text.slice(start, close).includes("\n")) {
      return { start: start + 1, end: close };
    }
  }
  if (quote === '"' || quote === "'" || quote === "\u0060") {
    let end = start + 1;
    while (end < text.length && text[end] !== quote && text[end] !== "\n") {
      if (text[end] === "\\" && end + 1 < text.length) end++;
      end++;
    }
    return { start: start + 1, end };
  }
  const value = /^[^\s|,;]+/.exec(text.slice(start))?.[0] ?? "";
  return { start, end: start + value.replace(/[.,]$/, "").length };
}

export function structured(text) {
  const spans = [];
  function capture(regex) {
    for (const match of text.matchAll(regex)) {
      const [start, end] = match.indices[1];
      spans.push({ start, end });
    }
  }
  capture(/([\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,})/gdu);
  capture(/\bBearer[ \t]+([a-z0-9._~+\/=-]+)/gdi);
  capture(/[?&](?:access_token|token|code|api_key|secret|password)=([^&#\s"']+)/gdi);
  capture(/:\/\/[^:/@\s]*:([^\s@/]+)@/gd);
  // Cookie attributes can contain whitespace, including the comma in an expiry date.
  capture(/\b((?:[\w-]*(?:session|cookie|sid|csrf)[\w-]*|_g[a-z]+|auth_token)=[^;\s|,]+(?:;[ \t]*(?:secure|httponly|expires=[^;\n|]*?GMT|[\w-]+=[^;,\s|]+))*)/gdi);
  capture(/\bcookies?\s*(?:such as|value|of|is|, such as)?\s+([\w-]+=[^;\s|,]+(?:;\s*(?:secure|httponly|(?:path|samesite|domain|max-age)=[^;,\s|]+))*)/gdi);
  capture(/\bcookies?\s*=\s*\{\s*(["'][\w-]+["']\s*:\s*["'][^"'\n]+["'])/gdi);
  capture(/\b(?:http[ _-]?)?(?:set-)?cookie(?: value)?\b(?:\*{2})?[ \t]*[:=](?:\*{2}(?=\s))?[ \t]*([^|\r\n]*?\S)(?=[ \t]*(?:\||\r?\n|$))/gdi);
  for (const match of text.matchAll(fields)) {
    if (/[?&]/.test(text[match.index - 1] ?? "")) continue;
    const start = match.index + match[0].length;
    const span = readValue(text, start);
    const value = text.slice(span.start, span.end);
    if (!value || /^[·|—→⇢»]+$/.test(value) || emptyValue.test(value) || /^not set\b/i.test(text.slice(start, start + 8))) continue;
    const explicit = /[:=→⇢»]/.test(match[0]);
    if (!explicit && (!/[\p{L}\d]/u.test(value) || (!/\d|[^\p{L}]/u.test(value) && value.length < 12))) continue;
    spans.push(span);
  }
  return merge(spans);
}

const context = [
  /(?:birth|dob|born|date|geburt|age|alter)\b/i,
  /(?:customer|employee|account|client|transaction|patient|medical|user|record|license|invoice|passport|policy|identification|id|number|nummer)\b/i,
  /(?:address|street|city|county|state|zip|postal|country|located|resides|living|lives|location|straße|anschrift|adresse|wohnort)\b/i,
  /(?:key|code|pass|cookie|secret|token|pin|auth|bearer|kennwort|passwort|session)/i,
  /(?:name|holder|recipient|owner|patient|welcome|contact|kunde|sender|agent|dr|mr|mrs|frau|herr)\b/i,
  /(?:project|release|build|status|branch|region|commit|color|version|component|projekt|farbe|dienst|bereich|service|komponente)\b/i,
  /(?:bank|payment|card|credit|debit|iban|swift|routing|cvv|kontonummer|karte)/i,
  /(?:profile|employment|occupation|health|language|nationality|gender|company|insurance|business|diagnosis)/i,
];
const stop = /^(?:a|an|and|or|of|to|the|is|this|as|for|in|on|his|her|by|at|from|was|with|your|our|de|der|die|das|und|von|im|mit|für|ist)$/i;
const digits = s => Number(/\d/.test(s));
const title = s => Number(/^\p{Lu}\p{Ll}/u.test(s));

export function candidates(text) {
  const parts = wordCandidates(text);
  const items = parts.map(p => text.slice(p.start, p.end));
  const mandatory = structured(text);
  let region = 0;
  for (const [i, part] of parts.entries()) {
    const { start, end, features } = part;
    while (region < mandatory.length && mandatory[region].end <= start) region++;
    const overlaps = region < mandatory.length && mandatory[region].start < end;
    const value = items[i];
    const left = text.slice(Math.max(start - 75, 0), start);
    const right = text.slice(end, end + 64);
    const field = left.split(/[|\n;·]/).at(-1);
    const after = right.split(/[|\n;·]/)[0];
    const prev = items[i-1] ?? "";
    const next = items[i+1] ?? "";
    const diversity = new Set(value).size;
    features.push(
      ...context.map(re => +re.test(field)), ...context.map(re => +re.test(after)),
      ...context.map(re => +re.test(prev)), ...context.map(re => +re.test(value)),
      +overlaps, diversity, Math.floor(10 * diversity / value.length),
      +stop.test(prev), +stop.test(value), +stop.test(next),
      title(items[i-2] ?? ""), title(items[i+2] ?? ""),
      digits(items[i-2] ?? ""), digits(items[i+2] ?? ""),
      +/[=:"'(\[]\s*$/.test(left), +/^\s*["'),;\]]/.test(right),
      +/\n\s*$/.test(left), +/^\s*\n/.test(right), +/^\s*\|/.test(right),
      +/^\s*[a-z_]+[:=]/i.test(right), +/^\s*[:=]/.test(right),
      +/\d{2,}/.test(field), +/\d{2,}/.test(after),
      +/^(?:\d{1,4}[-/]){2}\d{1,4}$/.test(value), +emptyValue.test(value),
      +/^(?:copy|edit|details|view|manage|kopieren|login|select|show|update|user|profile|settings|übersicht)$/i.test(value),
      +/^[\da-f]{6,}$/i.test(value), +/^[@#]/.test(text[start-1] ?? ""),
      +/[@$!%+^?&*#]/.test(text.slice(Math.max(0, start-1), end+1)),
      +/^\s*$/.test(left), +/^\s*$/.test(right),
      Math.min(20, i), Math.min(20, parts.length-i-1), Math.min(255, text.length),
    );
  }
  return { parts, mandatory };
}

export function assemble(text, mandatory, parts, scores, threshold) {
  const chosen = parts.filter((part, i) => scores[i] >= threshold);
  // Extend a positive token over attached password symbols that the word scanner skips.
  const expanded = chosen.map(({ start, end }) => {
    while (start && /[$@%^!&*+~?#]/.test(text[start - 1])) start--;
    while (end < text.length && /[$@%^!&*+~?#]/.test(text[end])) {
      if (text[end] === "&" && /^&[\w-]+=/.test(text.slice(end))) break;
      if (text[end] === "@" && /^[\w.-]+\./.test(text.slice(end + 1))) break;
      end++;
    }
    return { start, end };
  });
  return merge([...mandatory, ...expanded], text);
}

export function detect(text, model) {
  if (model.version !== 2) throw new Error("Expected Tiny v2 weights");
  const { parts, mandatory } = candidates(text);
  const scores = parts.map(part => probability(model, part.features));
  return assemble(text, mandatory, parts, scores, model.threshold);
}
