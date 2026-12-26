// Exploratory policy after reviewing Round 10 errors. No screen IDs or test values.
import {makeDetector} from './models.mjs';
import {merge} from '../tree/parser.mjs';
const role=/pass(?:word|wort|phrase|code|key)|kennwort|losung|secret|geheim|watchword|safeword|codeword|parole|pass.?phrase|rettungsphrase|recovery|restore|seed phrase|schlüssel|zugang|einlass|zutritt|freig[aä]|entr(y|ance)|gain access|open (?:your|the)|entschlüss|decrypt|unlock|entsperr|öffne|öffnen|sign[ -]?(?:in|on)|log[ -]?(?:in|on)|authentic|authentifi|verif|bestätig|validation|approve|anmeld|einlogg|meld\p{L}* (?:du |sie )?dich|access|admission|identity|sicherheits|einmal|do not share|never share|niemandem|nicht weitergeben|second factor|one.time|two.factor|\b(?:otp|pin|2fa|mfa|tan|totp|api[ _-]?key|token|key|code)\b/iu;
const benign=/\b(?:sample|example|documentation|public|beispiel|öffentliche\p{L}*|hilfe|placeholder|invoice|order|support|postal|booking|ticket|release|version|preis|product|produkt|rechnun\w*|build|tracking|error|fehler|hint|richtlinie|policy|template|example|checksum|serial|seriennummer|sku|promo|zip|reference|referenz|coupon|file name|dateiname|slogan|excerpt|title|titel|catalog|katalog|model|modell)\b/iu;
const prose=/\b(?:the|der|das|die|dem|den|mit|use|gib|type|enter|asked|this|that|your|for|and|und|now|bitte|ist|are|has|is|it|als|zum|von|du|dein|deine|im|if|to|on|ein|einmal|oben|öffnen|words|when|please|use|valid|you|bei|nicht|zum|an|in|am|zum|für|nach|so|wörter)\b/iu;
export function broaden(t){
 if(!role.test(t)||benign.test(t))return [];
 const out=[];
 function add(m){
  const [start,end]=m.indices[1],v=t.slice(start,end);
  if(!v.trim()||v.length>150||role.test(v)&&/\s/.test(v))return;
  out.push({start,end});
 }
 for(const m of t.matchAll(/(?<![\p{L}\p{N}_])((?:[A-Z]{2,5}[-‐‑– ]?)?\p{Nd}(?:[\p{Zs}\t\u200b·.‐‑–-]?\p{Nd}){3,9})(?![\p{L}\p{N}_])/dgu)){
  if(/(?:seconds?|minutes?|sekunden?|minuten?|ms)\b/i.test(t.slice(m.indices[1][1]).trim().split(/\s/)[0])||/(?:room|raum|version|item|order|case|ref|ticket|locker|fach|id|year)[:# ]*$/i.test(t.slice(0,m.index)))continue;
  add(m);
 }
 for(const m of t.matchAll(/["„“«‘']([^"”“»’'\n]{3,110})["”“»’']/dgu))add(m);
 for(const m of t.matchAll(/(?<![\w/])([a-zA-Z0-9+_/=-]{10,})(?!\w)/dg))if(/\d/.test(m[1])&&/[a-zA-Z]/.test(m[1]))add(m);
 for(const m of t.matchAll(/(?:^|[\n\r|:→=]|\b(?:say|speak|reply with|respond with|type|enter|paste|use|provide|repeat|send|quote|whisper|sag|sage|lautet|nenne|nenn|antworte mit|verwende|gib|tippe|nutze|is|ist|are|sind)\b)[ \t]*([\p{L}\p{M}][\p{L}\p{M}\d_-]*(?:[ \t]+[\p{L}\p{M}][\p{L}\p{M}\d_-]*){1,15}?)(?=[ \t]*(?:$|[\r\n;,.!?|]|\b(?:to|before|for|at|as|when|is|zum|ein|ist|eingeben|als|damit|für|um|bei|zur)\b))/dgiu)){
  if(!prose.test(m[1]))add(m);
 }
 return merge(out);
}
export async function broadDetector(){
 const base=await makeDetector('adaptive');
 return t=>merge([...base(t),...broaden(t)]);
}
