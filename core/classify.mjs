const modelTypes = new Set([
  'password', 'otp', 'key', 'link', 'person', 'contact', 'address', 'number', 'birthdate',
]);

const recognizedValues = [
  ['contact', /^[\p{L}\p{M}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}$/u],
  ['contact', /^(?:\+\d(?:[ ().-]*\d){8,14}|\(\d{3}\)\s?\d{3}-\d{4})(?:[ \t]*(?:x|ext\.?)\s*\d+)?$/i],
  ['key', /^(?:-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk[-_](?:live_|test_|proj_)|xox[baprs]-|AKIA|api_(?:prod|staging|dev)_|eyJ)[a-z0-9._~+\/=-]{12,}$)/i],
  ['link', /^https?:\/\/[^\s]+$/i],
];

const explicitFields = [
  ['password', /(?:password|passwort|passphrase|kennwort|pwd|recovery phrase|seed phrase|geheimwort)$/iu],
  ['otp', /(?:\b(?:otp|totp|pin|tan|2fa|mfa|cvv|cvc)\b|(?:verification|one[ -]time|auth|login|security|recovery|backup|reset)[ -]?code|(?:anmelde|sicherheits|freigabe|bestätigungs|prüf|einmal)code)$/iu],
  ['key', /(?:\b(?:key|schlüssel|token|secret|cookie|authorization|bearer|basic|jwt|session[ _-]?id))$/iu],
  ['link', /(?:\b(?:url|link))$/iu],
  ['person', /(?:\b(?:name|first name|last name|full name|vorname|nachname|empfänger))$/iu],
  ['contact', /(?:\b(?:e[ -]?mail|phone|mobile|telephone|telefon|handy))$/iu],
  ['address', /(?:\b(?:address|adresse|anschrift))$/iu],
  ['number', /(?:\b(?:iban|card number|account number|kartennummer|kontonummer))$/iu],
  ['birthdate', /(?:\b(?:date of birth|birthdate|birthday|geburtsdatum))$/iu],
];

export function classify(text, start, end, label) {
  const value = text.slice(start, end).trim();
  for (const [type, pattern] of recognizedValues) {
    if (pattern.test(value)) return type;
  }
  if (modelTypes.has(label)) return label;

  const prefix = text.slice(Math.max(0, start - 80), start);
  const field = /([^\r\n]+?)(?:\s*[:=→]\s*|\s+(?:is|ist|lautet)\s+)["'`“‘„]?$/iu.exec(prefix)?.[1];
  if (field) {
    for (const [type, pattern] of explicitFields) {
      if (pattern.test(field.trim())) return type;
    }
  }
  return 'sensitive';
}
