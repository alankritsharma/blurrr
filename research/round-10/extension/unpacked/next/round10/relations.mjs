const auth=/\b(?:password|passphrase|passwort|kennwort|zugangswort|geheimphrase|secret phrase|unlock|entsperren|zugangscode|pin|otp|passcode|sign.in|verification|2fa|second factor|one.time|authenticator|freigabe|bestätig\p{L}*|einmal\p{L}*)\b/iu;
const pub=/\b(?:public|example|sample|demo|example|beispiel|ticket|tracking|invoice|reference|template|version|receipt|slogan|publicly|postal|name|title|titel|order|auftrag|öffentlich\p{L}*|nummer|artikel|produkt|rechnung|help|hilfe|placeholder|policy|password hint)\b/iu;
export function relations(text,mode='all'){
 const out=[];
 function accept(m){const [start,end]=m.indices[1];if(end>start&&end-start<=180)out.push({start,end})}
 if(mode!=='words'){
  for(const re of [
   /(?:api[ _-]?(?:key|schlüssel)|secret[ _-]?key|bearer(?:[ -]?token)?|access[ _-]?token|client[ _-]?secret|auth[ _-]?token|private[ _-]?key|session[ _-]?(?:key|token))["']?\s*(?:[:=→]|is\b|ist\b|lautet\b|\n)?\s*["'“]?([\w+./~=-]{9,})/dgiu,
   /(?:[?&](?:access_token|reset_token|token|key|auth|secret|sig|code)=)([^&#\s"'<>]+)/dgiu,
   /(?:^|\s)(?:cookie|set-cookie)\s*:\s*([^;\s]+)/dgiu,
   /(?:^|\s)(?:[\w+.-]+):\/\/[^\s/@:]+:([^\s@]+)@/dgiu
  ])for(const m of text.matchAll(re))accept(m);
 }
 if(mode==='tech'||!auth.test(text)||pub.test(text))return out;
 for(const re of [
  /(?:password|passphrase|passwort|kennwort|zugangswort|geheimphrase|secret phrase|unlock|entsperren|pin|otp|passcode|verification code)\s*(?:is|ist|lautet|[:=→]|use|type|enter)?\s*["“„«']([^"”»“'\n]{2,100})["”»“']/dgiu,
  /(?:type|enter|paste|use|eingeben|verwende|nutze|tippe|gib|als geheimphrase bitte)\s+([\p{L}\p{M}\d_-]+(?:[ \t]+[\p{L}\p{M}\d_-]+){1,11}?)(?=\s+(?:to (?:open|unlock|sign|log|access|authenticate)|as (?:the |your )?(?:pass|secret)|eingeben|ein\b|zum (?:öffnen|entsperren)|als (?:dein |das )?(?:pass|kenn)))/dgiu,
  /(?:password|passphrase|passwort|kennwort|geheimphrase|secret phrase|unlock with (?:the |these )?words)\s*(?:is|ist|lautet|:|=|→|\n)\s*([\p{L}\p{M}\d_-]+(?:[ \t]+[\p{L}\p{M}\d_-]+){1,7})(?=[.!?\n]|$)/dgiu
 ])for(const m of text.matchAll(re))accept(m);
 return out;
}
