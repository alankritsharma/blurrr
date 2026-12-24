// Shared by the training feature dump and the dependency-free browser predictor.
// Offsets are half-open UTF-16 indices, as in String.slice and DOM ranges.
const tokens = /[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}|\+\d{1,3}(?:[ .()-]*\d){7,14}|\(\d{3}\)\s*\d{3}-\d{4}|[\p{L}\p{M}\d_#-]+(?:[.!+/-][\p{L}\p{M}\d_-]+)*/gu;
const cues = [
  /password|passwort|kennwort|secret|token|key|cookie|session|bearer|schlüssel|credential|sitzung|anmelde|geheimnis|auth|zugang/i,
  /code|\bpin\b|2fa|otp/i,
  /mail|owner|kontakt|contact|recipient|reply|empfänger/i,
  /call|mobil|phone|telefon|rufnummer|anrufen/i,
  /customer|patient|name|signed|welcome|holder|kunde|willkommen|absender|kontoinhaber/i,
  /street|address|location|straße|anschrift|wohnort|adresse/i,
  /project|projekt|region|build|release|commit|color|branch|version|service|status|component|farbe|dienst|bereich|komponente/i,
];

function shape(value) {
  const lower = (value.match(/\p{Ll}/gu) ?? []).length;
  const upper = (value.match(/\p{Lu}/gu) ?? []).length;
  const digits = (value.match(/\d/g) ?? []).length;
  return [
    value.length, lower, upper, digits, value.length - lower - upper - digits,
    Number(/^\p{Lu}\p{Ll}+$/u.test(value)), Number(/^\d+$/.test(value)),
    Number(/@/.test(value)), Number(/^[+(]/.test(value)), Number(/[-_]/.test(value)),
    Number(/^(?:null|disabled|none|deaktiviert|undefined|get\w+|true|false)$/i.test(value)),
    Number(/(?:straße|street|lane|road|ave|blvd|drive|way|strasse|weg)$/i.test(value)),
    Number(/^#|^v?\d+\.\d+\./i.test(value)),
  ];
}

const empty = shape("");
export function candidates(text) {
  const parts = Array.from(text.matchAll(tokens), match => ({
    start: match.index, end: match.index + match[0].length, shape: shape(match[0]),
  }));
  return parts.map(({ start, end, shape: current }, i) => {
    const before = text.slice(Math.max(0, start - 60), start).split(/[\n|·]/).pop();
    const after = text.slice(end, end + 48).split(/[\n|·]/)[0];
    const left = parts[i - 1];
    const right = parts[i + 1];
    const features = [
      ...current, ...(left?.shape ?? empty), ...(right?.shape ?? empty),
      ...cues.map(re => Number(re.test(before))), ...cues.map(re => Number(re.test(after))),
      ...cues.map(re => Number(re.test(text.slice(start, end)))),
      Math.min(20, before.length), Math.min(20, after.length),
      start - (left?.end ?? 0), (right?.start ?? text.length) - end,
      Number(/[:=]["' ]*$/.test(before)), Number(/^\s*[:=]/.test(after)),
      Number(/,\s*$/.test(before)), Number(/^,/.test(after)),
      Number(/\d/.test(before)), Number(/\d/.test(after)),
      Number(/\b(?:road|street|lane|ave|drive|way)\b|straße|strasse/i.test(before + " " + after)),
    ];
    return { start, end, features };
  });
}

export function probability(model, features) {
  let score = model.bias;
  for (const tree of model.trees) {
    let node = 0;
    while (tree[node].length > 1) {
      const [column, threshold, left, right] = tree[node];
      node = features[column] <= threshold ? left : right;
    }
    score += tree[node][0];
  }
  return 1 / (1 + Math.exp(-score));
}

export function detect(text, model) {
  const spans = [];
  for (const { start, end, features } of candidates(text)) {
    if (probability(model, features) < model.threshold) continue;
    const previous = spans.at(-1);
    if (previous && /^[\s,.-]{0,3}$/.test(text.slice(previous.end, start))) {
      previous.end = end;
    } else {
      spans.push({ start, end });
    }
  }
  return spans;
}
