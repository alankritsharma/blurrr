// Sensitive ranges are half-open UTF-16 offsets into the original string.
// Classify the slot first. Never normalize or decode its value in place.
const role = String.raw`(?:pass(?:word|wort|phrase|wd|code|codewort)s?|kennwort|pwd|geheimnis|anmeldeschlüssel|(?:api|access|private|secret|signing|auth|ssh|license)[ _-]?(?:key|schlüssel)s?|secret|(?:access|refresh|reset|auth|csrf|id|bearer|session|api|personal[ _-]?access)[ _-]?token|zugriffstoken|token|session(?:[ _-]?id)?|sid|jwt|pin|otp|tan|einmal(?:code|passwort)|bestätigungscode|anmeldecode|sicherheitscode|verifizierungscode|prüfcode|(?:verification|one[ -]?time|security|login|recovery|backup|reset|2fa|mfa|auth)[ _-]?code|2fa|mfa|cvv|cvc)`;
const field = String.raw`(?:[\w.-]{1,48}[_.-])?${role}`;
const cookie = String.raw`(?:http[ _-]?)?(?:set-)?cookies?`;
const finance = String.raw`(?:iban|card(?: number)?|account number|kartennummer|kontonummer)`;
const all = String.raw`(?:(?:new |neues |your |dein )?${field}|${cookie}|${finance})`;
const key = new RegExp(String.raw`\b${all}\b(?:["']|\*\*)?(?:[ _-](?:value|wert|id))?`, 'giu');
const onlyKey = new RegExp(String.raw`^${all}$`, 'iu');
const numericField = new RegExp(finance, 'iu');
const reversed = new RegExp(String.raw`[ \t]+(?:[·/|—←⟵»]|->|\()[ \t]*(${all})\b\)?(?=[ \t]*(?:$|[\n|·/]))`, 'gdiu');
const assignment = /^[ \t]*(?:(?:is|ist|lautet)[ \t]*)?(?:=>|->|::?|=|>|\||\/(?!\S)|[»\u2190-\u21ff\u2794-\u27bf]|\n)(?:\*\*(?=\s))?[ \t]*(?:\n[ \t]*)?/i;
const prose = /^(?:,?\s+(?:(?:which )?is|ist|lautet|was|could be|like|such as|e\.g\.|including)\s+|,?\s+)/i;
const absent = /^(?:null|true|false|none|undefined|disabled|deaktiviert|unset|leer|<leer>|<empty>|••+|—|not set|nicht gesetzt|n\/a|<redacted>|\[redacted\]|\$\{[\w.]+\}|(?:get|read|load)\w+\(\)|process\.env\.\w+|os\.getenv\(.+\))$/i;
const proseStop = /^(?:and|or|not|failed|is|must|verification|required|minimum|policy|manager|reset|change|validation|expired|field|your|for|to|be|with|has|was|on|the|of|used|in|type|provided|authentication|should|can|are|which|a|an|must|und|oder|ist|wird|das|der|die|von|für|ändern|ein|muss)$/iu;
const pairs = { '"':'"', "'":"'", "`":"`", '“':'”', '„':'“', '‘':'’', '[':']', '(':')', '«':'»' };
const code = /(?:code|pin|tan|otp|cvv|cvc|2fa|mfa)\b/i;

export function merge(spans) {
  const merged = [];
  for (const {start,end} of spans.sort((a,b) => a.start-b.start)) {
    const last = merged.at(-1);
    if (last && last.end >= start) last.end = Math.max(last.end, end);
    else if (end > start) merged.push({start,end});
  }
  return merged;
}

function readValue(text, start, label, explicit) {
  const close = pairs[text[start]];
  if (close) {
    let end = start+1;
    while (end < text.length && text[end] !== close && text[end] !== '\n') {
      if (text[end] === '\\' && end+1 < text.length) end++;
      end++;
    }
    // A delimiter may itself be part of a symbol-rich unquoted secret.
    if (end < text.length && text[end] === close && (!text[end+1] || /[\s\]})|,;:]/.test(text[end+1]))) {
      return {start:start+1, end, quoted:true};
    }
    if (end === text.length || text[end] === '\n') return {start, end, quoted:true};
  }
  const tail = text.slice(start);
  if (/cookie/i.test(label)) {
    const body = tail.split(/\r?\n|[ \t]+[|·/•;][ \t]+|[ \t]+(?:copy|kopieren|edit|ändern)\b|[ \t]+\|(?=$|\n)/i,1)[0].trimEnd();
    return {start,end:start+body.length,quoted:false};
  }
  if (numericField.test(label)) {
    const digits = /^[A-Z]{0,2}\d(?:[ -]?[A-Z0-9]){9,31}\b/.exec(tail);
    if (digits) return {start,end:start+digits[0].length,quoted:false};
  }
  const groups = code.test(label) && /^\d{2,4}(?:[ -]\d{2,4}){1,3}(?!\d)/.exec(tail);
  if (explicit && !groups && !code.test(label)) {
    // A space within a passphrase is ordinary data. Stop only at another
    // assignment, an isolated UI separator, an action or a line boundary.
    const body = tail.split(/\r?\n|[ \t]+[|·/•;][ \t]+|[ \t]+(?:copy|kopieren|edit|ändern|show|hide|⋯)\s*(?=$|\n|[·|/])|[ \t]+\|(?=$|\n)|[ \t;,|&]+(?=["']?[\w.-]+["']?[:=])/i,1)[0].trimEnd();
    return {start,end:start+body.length,quoted:false};
  }
  const raw = groups ? groups[0] : /^[^\s]+/.exec(tail)?.[0] ?? '';
  const token = raw.split(/(?:[;,]|&|\|)(?=["']?[\w.-]+["']?[:=])/)[0];
  return {start,end:start+token.length, quoted:false};
}

function luhn(value) {
  const digits = value.replace(/\D/g,'');
  if (digits.length < 13 || digits.length > 19 || /^(.)\1+$/.test(digits)) return false;
  let sum = 0;
  for (let i=0; i<digits.length; i++) {
    const n = Number(digits[digits.length-i-1])*(i%2+1);
    sum += n > 9 ? n-9 : n;
  }
  return sum%10 === 0;
}

function tableFields(text, emit) {
  if (!text.includes('\n')) return;
  let columns = [], width = 0, delimiter;
  for (const m of text.matchAll(/[^\n]+/g)) {
    const line = m[0];
    const sep = line.includes('|') ? '|' : line.includes('\t') ? '\t' : null;
    if (!sep) { columns = []; continue; }
    const cells = line.split(sep);
    if (columns.length && width === cells.length && delimiter === sep) {
      let i = m.index;
      cells.forEach((cell,j) => {
        const word = cell.trim();
        if (columns.includes(j) && word && !/^:?-+:?$/.test(word) && !absent.test(word)) {
          const start = i+cell.indexOf(word);
          emit(start,start+word.length);
        }
        i += cell.length+1;
      });
    } else {
      columns = [];
      cells.forEach((cell,j) => {
        if (onlyKey.test(cell.trim()) || /^(?:http )?cookie(?: name)?$/i.test(cell.trim())) columns.push(j);
      });
      width = cells.length;
      delimiter = sep;
    }
  }
}

export function structured(text) {
  const spans = [];
  function emit(start,end) { if (start<end) spans.push({start,end}); }
  function capture(re, ok = null) {
    for (const m of text.matchAll(re)) {
      if (!ok || ok(m[1])) emit(...m.indices[1]);
    }
  }

  capture(/(?<![\p{L}\p{M}\d._%+-])([\p{L}\p{M}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,})/gdu);
  capture(/((?:\+\d(?:[ ().-]*\d){8,14}|\(\d{3}\)\s?\d{3}-\d{4})(?:[ \t]*(?:x|ext\.?)[ \t]*\d+)?)/gdi);
  capture(/\b(\d(?:[ -]?\d){12,18})\b/gd, luhn);
  capture(/\b(?:bearer|basic)\s+([a-z0-9._~+\/=-]+)/gdi);
  capture(/\b(?:proxy-)?authorization["']?\s*(?:::?|=)\s*["']?(?:(?:bearer|basic|token|digest|apikey|private)\s+)?([^\s"']+)/gdi);
  capture(/\b((?:gh[pousr]_|github_pat_|sk[-_](?:live_|test_)?|api_(?:prod|staging|dev)_|xox[baprs]-|AKIA|eyJ)[a-z0-9._~+\/=-]{12,})/gdi);
  capture(/[?&#](?:[\w.-]*?(?:token|signature|secret|password)|pass|pwd|session(?:id)?|sid|code|api[_-]?key|sig|auth|key)=([^&#\s"'<>]+)/gdi);
  capture(/:\/\/[^:\s/@]*:([^\s/?#]+)@/gd);
  capture(/(-----BEGIN (?:\w+ )?PRIVATE KEY-----[\s\S]*?)(?=-----END (?:\w+ )?PRIVATE KEY-----|$)/gd);

  // Cookie headers protect the complete field, including attributes and expiry dates.
  capture(/\b((?:[\w-]*(?:session|cookie|sid|csrf)[\w-]*|_g[a-z]+|auth_token)=[^;\s|,]+(?:;[ \t]*(?:secure|httponly|expires=[^;\n|]*?GMT|[\w-]+=[^;,\s|]+))*)/gdi);
  capture(/\b(?:http[ _-]?)?cookies?\b,?(?: (?:is|like|such as|value|of))?\s+([\w-]+=[^;\s|,]+(?:;[ \t]*(?:secure|httponly|expires=[^;\n|]*?GMT|[\w-]+=[^;,\s|]+))*;?)/gdi);

  // Value-first UI rows can contain spaces. Limit backward search to the same cell.
  const suffixLabels = new Set();
  for (const m of text.matchAll(reversed)) {
    const raw = text.slice(0,m.index).split(/\n|[ \t]+[|·/•][ \t]+/).at(-1).trimStart();
    if (!raw) continue;
    suffixLabels.add(m.indices[1][0]);
    if (!absent.test(raw) && !/^(?:copy|show|view|edit|hide)$/i.test(raw)) emit(m.index-raw.length,m.index);
  }
  for (const m of text.matchAll(key)) {
    if (suffixLabels.has(m.index) || /[?&#]/.test(text[m.index-1] ?? '')) continue;
    const tail = text.slice(m.index+m[0].length);
    const explicit = assignment.exec(tail);
    const gap = explicit ?? prose.exec(tail);
    if (!gap || /^(?:not set|nicht gesetzt)\b/i.test(tail.slice(gap[0].length))) continue;
    const start = m.index+m[0].length+gap[0].length;
    const s = readValue(text,start,m[0],explicit);
    const value = text.slice(s.start,s.end);
    if (!value || /^[·|—→⇢»/•]+$/.test(value) || absent.test(value)) continue;
    if (!explicit && !s.quoted && (proseStop.test(value) || !/\d|[^\p{L}]/u.test(value) && value.length < 12)) continue;
    if (/cookie/i.test(m[0]) && !explicit && !s.quoted && !/^[\w-]+=/.test(value)) continue;
    if (numericField.test(m[0]) && !/\d/.test(value)) continue;
    emit(s.start,s.end);
  }
  tableFields(text,emit);
  return merge(spans);
}
