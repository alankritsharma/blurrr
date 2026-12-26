const secret=/(?:\b(?:otp|pin|pwd|tan|2fa|2nd factor|code|totp|mfa)\b|password|passwort|kennwort|secret|geheim|passcode|passphrase|verification|verifiz|bestätigung|signin|sign.in|login|anmeld|session|bearer|cookie|token|key|schlüssel|credential|wiederherstell|authent|recovery|mnemonic|seed)/iu;
const publicCue=/\b(?:public|öffentlich|order|bestellung|ticket|booking|room|zimmer|building|preis|price|version|release|revision|build|error|fehler|issue|event|reference|referenz|serial|request|request.id|tracking|invoice|rechnung|project|projekt|zip|postal|discount|coupon|promo|route|time|date|datum|duration|days?|seconds?|minutes?|stunden|tage|valid|batch|product|produkt|amount|ref|support|status|sample|demo|example|beispiel|policy|policy|reset|minimum|manager|placeholder|message|timer|settings|please|click|remove|copy|cancel|change|update|forgot|help|dokumentation|documentation|expires?|disabled|tariff|details?|description|title|addressed|control|page|field|focus|form|value|hidden|redacted|masked|invalid|service|branch|report|reporting|label|last used|updated|adjust|button|failed)\b/iu;
const publicCode=/(?:order|tracking|post|zip|postal|discount|promo|coupon|public|error|status|reference|barcode|area|tariff|product|project|projekt|artikel|rabatt|fehler|liefer|bestell|buchungs|rechnungs|tracking)[ -]?(?:code|number|id|nummer)\b/iu;
const hint=/^(?:the|for|that|with|in|by|of|your|shared|at|from|on|to|is|was|this|it|sent|auf|der|das|des|dem|den|dies|für|zur|zum|vom|am|im|ist|bei|und|auch|bitte)\b/iu;
const strong=/(?:private[ _-]?key|bearer |cookie[:=]|session(?:id)?[:=]|(?:api[ _-]?key|password|passwort|kennwort|secret|token|pin|code|otp|key|passphrase)\s*[:=→]\s*$)/iu;
const digits=/\d/u;
const patterns=[secret,publicCue,publicCode,hint,strong,digits,/[!@#$%^&*_+=/\\]/u,/\s/u,/[A-ZÄÖÜ]/u,/[a-zäöü]/u,/[.:;,!?]$/u];
const tokens=s=>s.trim().split(/\s+/u).length;
export function describe(text,{start,end},n){
 const raw=text.slice(start,end),v=raw.trim(),before=text.slice(Math.max(0,start-96),start),after=text.slice(end,end+96);
 const left=before.split(/[\r\n|│]/u).at(-1).trim(),right=after.split(/[\r\n|│]/u)[0].trim();
 const line=left+' '+v+' '+right;
 const wordCount=tokens(v);
 const f=[v.length,text.length,start,text.length-end,left.length,right.length,wordCount,n,(v.match(/\d/g)||[]).length,(v.match(/\p{Lu}/gu)||[]).length,(v.match(/[^\s\p{L}\d]/gu)||[]).length,new Set(v).size,
 +/^\d+$/u.test(v),+/^[\d:. -]+$/u.test(v),+/^[a-zäöüß ]+$/u.test(v),+/^[\p{L} ]+$/u.test(v),+/[a-z][A-Z]/u.test(v),+/[\r\n]/u.test(v),+/[:=→]\s*$/u.test(left),+/^\s*[:=→]/u.test(right),+/\d{4}/u.test(v),+/^[vV]?\d+\.\d+\./u.test(v)];
 for(const block of [v,left,right,before,after,text])for(const re of patterns)f.push(+re.test(block));
 // Only explicitly public-looking or UI/prose candidates are eligible for removal.
 const eligible=publicCue.test(line)||publicCode.test(line)||hint.test(v)||(/[a-zäöü]{3}/u.test(v)&&wordCount>=2&&!digits.test(v));
 const locked=!eligible||/[@=+!#$%&*^_\\/\r\n]/u.test(v)||strong.test(before)||/-----BEGIN |\b(?:recovery|seed|mnemonic|wiederherstell)/iu.test(text)||/\d{4}/u.test(v)&&!publicCode.test(line)||secret.test(right)||/\p{Ll}\p{Lu}/u.test(v);
 return {f,locked};
}
