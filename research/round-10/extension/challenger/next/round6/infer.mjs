import {resolve} from '../round4/align.mjs';
import {privateBodies} from '../vinayak/varied/infer.mjs';
import {merge} from '../tree/parser.mjs';
import {rank,makeProposals} from '../round3/gate.mjs';

// Keep hard syntax independent of classifier confidence. Use original UTF-16 offsets.
const cue=/(?:[\p{L}]*pass(?:word|wort|phrase|satz|wd|code|key)s?|kennwort|kenncode|geheim(?:wort|zahl|nis)|zugangs(?:wort|schlüssel)|sicherheits(?:wort|schlüssel)|(?:wifi|wi-fi|wlan|network|wireless|security|guest|host|master|access|recovery)[ _-]?(?:key|schlüssel|phrase)|(?:recovery|seed|backup|secret) phrase|\bpwd\b|[\p{L}-]*(?:code|pin)|\b(?:totp|otp|tan|2fa|mfa)\b|einmal(?:nummer|kennwort)|login number|safeword|one.time|authenticator|nicht weitergeben|never share|verification number|bestätigungsnummer)(?!\p{L})/iu;
const publicCode=/(?:zip|postal|post|promo|coupon|discount|tour|route|airport|country|region|project|product|color|error|status|reference|example|sample|demo|tracking|build|voucher|source|rabatt|gutschein|artikel|fehler|farb|buchungs|projekt|produkt|versand|beispiel|ticket|order|public|area|dress|barcode|qr|unicode)[_ -]*(?:code|pin)\b/iu;
const placeholder=/(?:\b(?:nicht (?:gesetzt|festgelegt|vergeben|vorhanden|erforderlich)|kein passwort|not (?:set|required|configured)|no password|disabled|hidden|ausgeblendet|deaktiviert|redacted|masked|unset|unavailable|verborgen|none|empty|leer|abgelaufen|expired|invalid|ungültig|forgot|forgotten|vergessen|how to|hilfe|policy|richtlinie|must (?:be|contain)|benötigt|requires?|strength|requirements|mindestens|passwortlänge|änderung im feld|field lost focus|blockierte wörter)\b|[●•*·_—]{3,}|[—–]\s+[—–✓]|[«“„"]—[”»"“])/iu;
const pub=/\b(?:public|öffentlich|theme|design|firmware|albumtitel|album title|title|titel|beschreibung|name of|backup name|sicherungsname|beschriftung|label|model|modell|release|freigabe|version|branch|build|commit|reference|referenz|projekt(?:name)?|project|serial|seriennr|invoice|rechnung|ticket|order|auftrag|artikel|sku|farbe|color|product|produkt|preis|tracking|room|raum|revision|device|gerät|page|seite|ref|job|case|fall|step|schritt|batch|quelle|source|unit|station|support|status|request|policy|regel|seconds?|sekunden|minutes?|minuten|ttl|until|valid|gültig|expires?|help|hilfe|archive|archivnummer|published|charge|gutschein|artikelnummer|release|serial|hilfethema|voucher|postal|coupon|fingerprint|hash|timestamp|preise|date|datum|duration|dauer)\b/iu;
const tech=/(?:api[ _-]?(?:key|schlüssel)|service[ _-]?key|dienstschlüssel|access[ _-]?key|auth[ _-]?key|secret|token|bearer|cookie|private key|session[ _-]?id|zugriffsschlüssel|schlüsselwert|authenti[cf]|credentials?|:\/\/[^\s]+@|[?&](?:t|sig|key|auth|code)=)/iu;
const person=/(?:contact person|kontaktperson|full name|vollständiger name|name|recipient|empfänger|phone|mobile|telefon|rufnummer|shipping address|postal address|delivery address|address|anschrift|adresse|street|straße|card number|konto(?:nummer)?|iban|bank account|account number|kartennummer|geburtsdatum|date of birth|cardholder|inhaber|kunde|customer|member|patient|vorname|nachname|billing)/iu;
const ui=/^(?:copy|show|hide|back|save|cancel|done|reprint|kopier(?:t|en)|bearbeiten|anzeigen|speichern|weiter|zurück|show password|help|here|hier|das|the|your|dein|eingeben|enter|settings|anmelden|information|confirm|continue|nicht|change|forgot|reset|generate|done|close|disabled|true|false|null|none|n\/a)(?:[.!?])?$/iu;
const stop=/\s{2,}|\t|\s+[|│∣┃·•;»/—–]\s+|\s+(?=(?:copy|edit|hide|show|kopieren|anzeigen|gültig|valid|expires?|ttl|do not share|nicht teilen|never share|expires in|\[copy\])\b)/iu;
const strong=v=>/[_=.|;\d!?%&@#$+]|[a-z][A-Z]|^[A-Z-]{4,}|^\p{L}{9,}$|^(?:\p{L}{2,16}[ -]){1,5}\p{L}{2,16}[.!]?$/u.test(v);
const active=t=>cue.test(t)&&!publicCode.test(t)&&(!placeholder.test(t)||/[:=]\s*\S*[\d!?%&@#$+]\S*/.test(t));
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
export function refine(text,proposals,wide=false){
 const lines=[...text.matchAll(/[^\n\r]+/g)].map(m=>({t:m[0],start:m.index,end:m.index+m[0].length,active:active(m[0])}));
 const has=lines.some(l=>l.active),technical=tech.test(text);
 const syntax=privateBodies(text),anchors=[];
 function add(out,l,v,from=0){
  if(!v||!v.trim()||ui.test(v.trim())||/^[\s●•*·_—–-]+$/.test(v))return;
  const i=l.t.indexOf(v,from);if(i<0)throw Error('missing offset');
  out.push({start:l.start+i,end:l.start+i+v.length});
 }
 for(const [k,l] of lines.entries()){
   const t=l.t,n=lines[k+1],p=lines[k-1];
   for(const re of [/\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:([^\s@/?#]+)@/gdi,/[?&](?:t|auth|sig|invite|key|code|access_token|token|password)=([^&#\s"']+)/gdi,/(?:^|\s)bearer\s+([^\s"',;]+)/gdi,/(?:set-)?cookie\s*[:=→]\s*(.+)/gdi]){
    for(const m of t.matchAll(re))add(syntax,l,m[1],m.indices[1][0]);
   }
   for(const m of t.matchAll(/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/gu))if(!/:\/\/\S*$/.test(t.slice(0,m.index)))add(syntax,l,m[0],m.index);
   for(const re of [/(?:token|secret|key|schlüssel|nonce|api[_-]?key|pwd|password|passwort|kennwort|credential|bearer)\s*["']?\s*(?:[:=]+|\s)\s*["'\x60]?([a-z0-9+_%#.~!$@^*\/-]{8,}={0,2})/gdiu,/(?:hardcoded|login as|sign in as|credentials for)\s+\S+?\s+(?:\/\s+)?([\w#$.+&!%*-]{5,})/gdiu]){
    for(const a of t.matchAll(re))if(!placeholder.test(a[1])&&/\d|[!%$#]|[a-z][A-Z]/.test(a[1]))add(syntax,l,a[1],a.indices[1][0]);
   }
   const fld=/(?:service[ -]?key|dienstschlüssel|api[ _-]?(?:key|schlüssel)|auth[ -]?key|access[ -]?key|geheimschlüssel|token|secret|kontaktperson|contact person|full name|vollständiger name|empfänger|recipient|kontoinhaber|client name|cardholder|patient|anschrift|wohnadresse|shipping address|home address|adresse|street address|bank account|kontonummer|iban|account number|card number|kartennummer|billing address|customer name|wohnort|telefon|rufnummer|phone|mobile|geburtsdatum|date of birth)\s*[:=→⇒|│»–—]\s*(.*)/idu.exec(t);
   if(fld&&!/:\/\//.test(t)){
     const src=fld[1]?l:n,v=(fld[1]||n?.t||'').trim().split(stop)[0];
     if(v&&!placeholder.test(v)&&!pub.test(v))add(syntax,src,v,fld[1]?fld.indices[1][0]:0);
   }
   if(!l.active)continue;
   const m=cue.exec(t),right=t.slice(m.index+m[0].length);
   for(const a of t.matchAll(/(?<![\p{L}\d:/])(?:\p{Nd}[\p{Zs}.·\u200b‐‑–-]?){3,9}\p{Nd}(?:#|…|\.\.\.)?(?![\p{L}\d:/])/gu)){
     const left=t.slice(0,a.index).split(/[|•·]/).at(-1);
     if((pub.test(left)&&!active(left))||/[#\[(]\s*$/.test(left)||/^\s*(?:seconds?|minutes?|sekunden|minuten)\b/i.test(t.slice(a.index+a[0].length)))continue;
     add(anchors,l,a[0],a.index);
   }
   const separated=/^\s*(?:[·│∣┃|→⇒»]|->|=>|[:=]\s+)\s*(\S.*)$/du.exec(right);
   if(separated){
     const v=separated[1].split(stop)[0];
     if(strong(v)&&!placeholder.test(v)&&!pub.test(v))add(anchors,l,v,m.index+m[0].length+separated.indices[1][0]);
   }
   const phrase=/^(?:\s+(?:for|für|zum|vom|of|der|des)\s+.{1,55}?)?\s+(?:is|ist|lautet|heißt|equals|wurde auf|was reset to)\s+(.+)/idu.exec(right);
   if(phrase)add(anchors,l,phrase[1].split(stop)[0],m.index+m[0].length+phrase.indices[1][0]);
   const down=/[:↓↴=→?]\s*$/.test(t)||!right.trim()||/\b(?:below|ready|kopiert|copied|hier|folgt|unten|is|lautet|ist|weiter unten|sent|use|anzeigen|eingeben)\b\s*[.!]?$/iu.test(right);
   const up=/^(?:das|dies|es|this|that|it|hier)\s+(?:ist|is|was|war)\b|^[↑⇧⬆]/iu.test(t.trim())||!n&&!right.replace(/[.:!?]/g,'').trim();
   for(const adj of [down?n:null,up?p:null]){
     if(!adj)continue;
     const v=adj.t.trim().split(stop)[0];
     if(placeholder.test(v)||!strong(v)||pub.test(v)||tech.test(v)||adj.active)continue;
     const reply=/^(?:(?:yes|ja|yep|sure|klar|okay|ok)[,!. ]+)?(?:.*?[:→]\s+|(?:here it is|hier ist er|it is|er ist|use|nimm|enter)\s+)(.+)$/idu.exec(v);
     if(reply)add(anchors,adj,reply[1],reply.indices[1][0]);else add(anchors,adj,v);
   }
 }
 const exact=merge([...syntax,...anchors]);
 const output=[...resolve(text,proposals,'aligned'),...(wide?resolve(text,proposals,'wide'):[])].filter(s=>{
   if(exact.some(a=>a.start<=s.start&&a.end>=s.end))return false;
   const v=text.slice(s.start,s.end).trim(),l=lines.find(a=>overlap(a,s));
   if(!l||!v||ui.test(v))return false;
   if(technical&&(tech.test(l.t)||/;\s*(?:path|secure|expires|httponly)/i.test(v)))return true;
   if(l.active){
     if(!wide&&/^[\d]{3,5}$/.test(v)&&/[:#[(]\s*$/.test(l.t.slice(0,s.start-l.start))&&s.end-l.start<l.t.search(cue))return false;
     return true;
   }
   if(placeholder.test(l.t)||publicCode.test(l.t))return false;
   if(!has&&!technical&&!person.test(l.t)&&!/(?:sign.in|anmeld|log.in|verif|bestätig|authenticate|einloggen|unlock|nicht teilen)/i.test(text))return false;
   if(pub.test(l.t)&&!person.test(l.t)&&!technical&&!exact.some(a=>overlap(a,s)))return false;
   if(!wide&&has&&!technical&&!person.test(l.t)&&!exact.some(a=>overlap(a,s))&&/^(?:\D{1,36}\s+#?\d{3,5}|\d{1,2}:\d{2})\s*$/u.test(l.t)&&!/^\d/.test(l.t)&&!v.includes(' '))return false;
   return true;
 });
 for(const s of proposals){
   const l=lines.find(a=>overlap(a,s)),v=text.slice(s.start,s.end).trim();
   if(!l||!v||ui.test(v)||placeholder.test(v)||v.includes('\n'))continue;
   if(!l.active&&!tech.test(l.t)&&pub.test(l.t))continue;
   if(s.score>=(wide?.64:.91)&&(person.test(l.t)||tech.test(l.t)||l.active||!cue.test(text)&&!pub.test(text)&&!placeholder.test(text)&&strong(v)))output.push(s);
 }
 return merge([...exact,...output]);
}
export async function make(tree,gate,wide){
 const gen=await makeProposals(tree);
 return text=>refine(text,rank(gen(text),gate),wide);
}
