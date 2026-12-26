import { candidates as words, probability } from '../../tiny.mjs';
import { merge, structured } from './parser.mjs';
export { structured };

// Nearby label and counterevidence features augment the original v1 shapes.
// No domain IDs, generator family IDs, value vocabulary or raw text in weights.
const roles = [
  /address|street|postal|zip|city|county|country|place|road|lane|straße|strasse|weg|adresse|anschrift|wohnort/i,
  /customer|client|name|recipient|holder|patient|employee|resident|contact|welcome|sender|agent|kunde|empfänger|inhaber|absender/i,
  /password|passwort|kennwort|passphrase|pin\b|key|token|access|cookie|secret|geheimnis|auth|otp|verification|code|tan\b|schlüssel/i,
  /build|project|public|release|branch|tag\b|revision|color|version|status|component|service|commit|region|projekt|farbe|zweig|öffentlich|dienst/i,
  /account|finance|bank|card|swift|routing|cvv|iban|karte|konto/i,
  /company|employment|business|diagnosis|insurance|occupation|department|gender|nationality|language|hospital/i,
  /birth|dob\b|born|age\b|date|geburt|alter\b/i,
  /passport|number|record|license|invoice|policy|identification|id\b|nummer/i,
  /^(?:copy|edit|show|view|hide|settings|change|kopieren|ändern|details|update|log|login|manage)$/i,
  /^(?:the|in|to|is|it|a|an|are|and|as|on|for|or|of|by|at|was|with|von|und|die|der|das|ist|im|de|dem|am|zu|den|mit|für)$/i,
];
const title = value => +/^\p{Lu}\p{Ll}/u.test(value);
const digit = value => +/\d/.test(value);
const cues = value => roles.map(re => +re.test(value));

export function candidates(text) {
  const mandatory = structured(text);
  // Exclude word fragments that would extend an already parsed field,
  // e.g. a database host fused with its userinfo by an email tokenizer.
  let j = 0;
  const parts = words(text).filter(({start,end}) => {
    while (j < mandatory.length && mandatory[j].end <= start) j++;
    return j === mandatory.length || mandatory[j].start >= end;
  });
  const items = parts.map(p => text.slice(p.start,p.end));
  const types = items.map(cues);
  const none = cues('');
  for (const [i,{start,end,features}] of parts.entries()) {
    const value = items[i];
    const left = text.slice(Math.max(0,start-80),start);
    const right = text.slice(end,end+64);
    const before = left.split(/[|\n;·•]/).at(-1);
    const after = right.split(/[|\n;·•]/,1)[0];
    const diversity = new Set(value).size;
    features.push(
      ...cues(before), ...cues(after),
      ...(types[i-1] ?? none), ...types[i], ...(types[i+1] ?? none),
      diversity, Math.floor(10*diversity/value.length),
      title(items[i-2] ?? ''), title(items[i+2] ?? ''),
      digit(items[i-2] ?? ''), digit(items[i+2] ?? ''),
      +/[:=([{→➜“"']\s*$/.test(left), +/^\s*[)}\]”"']/.test(right),
      +/^\s*[:=→➜]/.test(right), +/^\s*[a-z_]+[:=]/i.test(right),
      +/^\s*[|\n]/.test(right), +/[|\n]\s*$/.test(left),
      +/^\s*$/.test(before), +/^\s*$/.test(after),
      +/\d{2,}/.test(before), +/\d{2,}/.test(after),
      +/^[\da-f]{6,}$/i.test(value), +/^(?:\d{1,4}[-/]){2}\d{1,4}$/.test(value),
      +/[@$!%+^?&*#]/.test(text.slice(Math.max(0,start-1),end+1)),
      +/^(?:null|true|false|unset|undefined|disabled|none|deaktiviert|get\w+|leer|not|nicht|gesetzt|set)$/i.test(value),
      Math.min(20,i),Math.min(20,parts.length-i-1),Math.min(255,text.length)
    );
  }
  return {parts,mandatory};
}

export function assemble(text, mandatory, parts, scores, threshold) {
  const out = [];
  for (let i=0; i<parts.length; i++) {
    if (scores[i] < threshold) continue;
    let {start,end} = parts[i];
    while (start && /[$@%^!&*+~?#]/.test(text[start-1])) start--;
    while (end < text.length && /[$@%^!&*+~?#]/.test(text[end])) {
      if (/^(?:&[\w-]+=|@[\w.-]+\.)/.test(text.slice(end))) break;
      end++;
    }
    const last = out.at(-1);
    if (last && /^[ \t,.&/-]{0,3}$/.test(text.slice(last.end,start))) last.end = end;
    else out.push({start,end});
  }
  return merge([...mandatory,...out]);
}

export function detect(text, model) {
  if (model.version !== 3 || !(model.threshold>0 && model.threshold<=1)) throw new TypeError('Expected Tiny v3 weights');
  const {parts,mandatory} = candidates(text);
  const scores = parts.map(p => probability(model,p.features));
  return assemble(text,mandatory,parts,scores,model.threshold);
}
