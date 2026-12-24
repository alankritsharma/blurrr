import {privateBodies} from '../vinayak/varied/infer.mjs';
import {merge} from '../tree/parser.mjs';
import {resolve} from '../round4/align.mjs';
import {makeProposals,rank,other,personal,publicRole} from '../round3/gate.mjs';

// A value is more likely to live inside the labeled row or its neighboring
// control than in the general page chrome. Apply the same rule to both languages.
const credential=/(?:[\p{L}]*pass(?:word|wort|phrase|satz|wd|code|key)s?|pwd|kennwort|kenncode|geheim(?:wort|zahl|nis)|zugangs(?:wort|schlüssel)|sicherheits(?:wort|schlüssel)|(?:network|wireless|wifi|wi-fi|wlan|netzwerk|guest|host|security|master)[ -]?(?:key|schlüssel)|(?:recovery|seed|backup|secret) phrase|[\p{L}-]*(?:code|pin)|totp|otp|tan|2fa|mfa|einmalkennwort|login number|safeword|pass number|one[- ]time|anmelde(?:nummer|schlüssel)|bestätigungsnummer|verification number|einmalnummer|login[- ]?nummer|security number|zugangsdaten|pass number)(?![\p{L}])/iu;
const verify=/(?:access|einloggen|anmeld|log[ -]?in|sign[ -]?in|entsperren|authenticat|verif(?:y|ication)|nicht weitergeben|gültig für|never share|bestätig|do not share|zweiter faktor|two.factor|einmalig|identity|authentifiz)/iu;
const bad=/\b(?:policy|requirements?|requires?|must (?:be|contain)|should (?:be|contain)|at least|minimum|maximum|length|strength|disabled|passwordless|no password|not (?:set|required)|richtlinie|benötigt|mindestens|zeichen lang|muss|erforderlich|nicht gesetzt|vergessen|zurücksetzen|kennwortrichtlinie|passwortlänge|how to (?:change|reset|create|set)|forgot(?:ten)?|änderung im feld|field lost focus|blocked words|blockierte wörter|ausgeblendet|ungültig|invalid|expired|abgelaufen|not yet generated|no value|redacted|unavailable|hidden|regeln|anleitung|deaktiviert|no longer valid)\b/iu;
const absent=/^(?:[\s—\-_–*●•·]+|disabled|hidden|empty|none|null|unset|false|not set|not required|masked|ausgeblendet|verborgen|deaktiviert|nicht gesetzt|leer|n\/a|<[^>]+>|\$\{[^}]+\})$/iu;
const publicField=/(?:\b(?:reference|referenz|project|model|modell|release|freigabe|version|branch|build|commit|projekt(?:name)?|serial|seriennr|invoice|rechnung|ticket|order|auftrag|artikel|sku|farbe|color|public|öffentlich|product|produkt|preis|tracking|room|raum|revision|device|gerät|page|seite|ref|job|case|fall|step|schritt|batch|quelle|source|unit|station|support|status|request|policy|regel|seconds?|sekunden|minutes?|minuten|ttl|until|valid|gültig|expires?|help|hilfe|archive|archivnummer|published|title|titel|charge|gutschein|nummer|artikelnummer|release|serial|vorwahl|locker|guide|manual|buildnummer|hilfeseite|label|reference|catalog|katalog|artikelname)\b|\b(?:zip|postal|post|promo|coupon|discount|tour|route|airport|country|region|project|product|color|error|status|reference|example|sample|demo|tracking|build|voucher|source|rabatt|gutschein|artikel|fehler|farb|buchungs|projekt|produkt|versand|beispiel|ticket|order|public|area|dress|barcode|qr)[_ -]*(?:code|pin)\b)/iu;
const publicCode=/(?:zip|postal|post|promo|coupon|discount|tour|route|airport|country|region|project|product|color|error|status|reference|example|sample|demo|tracking|build|voucher|source|rabatt|gutschein|artikel|fehler|farb|buchungs|projekt|produkt|versand|beispiel|ticket|order|public|area|dress|barcode|qr)[_ -]*(?:code|pin)\b/iu;
const privateField=/(?:service[ -]?key|dienstschlüssel|api[ _-]?(?:key|schlüssel)|auth[ -]?key|access[ -]?key|geheimschlüssel|token|secret|kontaktperson|contact person|full name|vollständiger name|kundennam[ae]|vor- und nachname|empfänger|recipient|kontoinhaber|client name|cardholder|patient|anschrift|wohnadresse|shipping address|home address|adresse|street address|kontaktname|bank account|kontonummer|iban|account number|card number|kartennummer|billing address|customer name|wohnort|telefon|rufnummer|phone|mobile|geburtsdatum|date of birth)\s*[:=→⇒|│»–—]\s*(.*)/idu;
const control=/^(?:action|aktion|copy|show|hide|reveal|copied|cancel|done|back|close|help|edit|reset|generate|save|saved|update|change|reprint|retry|weiter|anzeigen|kopier(?:t|en)|bearbeiten|abbrechen|hilfe|zurück|gespeichert|schließen|nachdruck|erneut|löschen|einblenden|refresh|drucken|confirm|continue|new|dismiss|ok|next|valid|gültig|expires?|ttl|remaining|resend|regenerate|enter|sent|versendet|anfordern|eingeben|sent to|ready to use|einsatzbereit|below|above|settings|manager|history|field|hint|code|status|strength|updated|requested|generated|enabled|expired|invalid|incorrect|not|failed|is|was|will|wurde|abgefragt|wird|ist|hier|ready|expires in|here|wert kopieren|copy value|in|your|i saved|language settings|next step|done)(?:[\s.!?]|$)/iu;
const stop=/\s{2,}|\t|\s+[|│∣┃·•;»/—–]\s+|\s+(?=(?:copy|edit|hide|show|kopieren|anzeigen|gültig|valid|expires?|ttl|do not share|nicht teilen|never share|expires in|\[copy\])\b)/iu;
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
function actionable(t){
 if(!credential.test(t)||publicCode.test(t))return false;
 const explicit=/(?:[:=→]+\s*["'“„«]?[\p{L}\p{N}!@#$%&._+-]{3}|["'“„«][^"“”'»]{3,}["'”»])/u.test(t)&&!/(?:disabled|nicht gesetzt|not set|hidden|deaktiviert|none|empty|unset)\b/iu.test(t);
 if(bad.test(t)&&!explicit)return false;
 return !/(?:[—–_●•*]{2,}|(?:^|\s)[—–]\s*(?:[—–✓]|\[|📋|$)|^\s*—\s+—)/u.test(t)||explicit;
}
function usable(v){
 return v&&!absent.test(v)&&!control.test(v)&&!bad.test(v)&&!publicField.test(v)&&/[\p{L}\p{N}]/u.test(v);
}
export function contextual(text,proposals){
 const lines=[...text.matchAll(/[^\r\n]+/g)].map(m=>({start:m.index,end:m.index+m[0].length,t:m[0],active:actionable(m[0])}));
 for(const [i,l] of lines.entries()){
   if(!l.active)continue;
   const next=lines[i+1]?.t.trim().split(stop)[0];
   if(/[«“„"](?:—|[•●*]+)[»”"“]/.test(l.t)||next&&(absent.test(next)||bad.test(next))&&!/[=:]\s*\S{3}|\d{4}/.test(l.t))l.active=false;
 }
 const has=lines.some(l=>l.active),dormant=!has&&lines.some(l=>credential.test(l.t));
 const broad=!dormant&&(has||verify.test(text)&&!publicField.test(text));
 const out=[];
 function add(line,v,offset=0){
   if(!v||absent.test(v))return;
   const at=line.t.indexOf(v,offset);if(at<0)throw Error('Missing source offset');
   out.push({start:line.start+at,end:line.start+at+v.length});
 }
 for(const [k,l] of lines.entries()){
   const t=l.t,n=lines[k+1],prev=lines[k-1],field=privateField.exec(t);
   for(const m of t.matchAll(/\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:([^\s@/?#]+)@/gdi))add(l,m[1],m.indices[1][0]);
   if(field&&!/:\/\//.test(t)&&!/[?&]/.test(t.slice(0,field.index))){
     const src=field[1]?l:n,v=(field[1]||n?.t||'').trim().split(stop)[0];
     if(src&&usable(v))add(src,v,field[1]?field.indices[1][0]:0);
   }
   if(!l.active)continue;
   const m=credential.exec(t),right=t.slice(m.index+m[0].length);
   // A leading deictic (Here is your…, Hier ist dein…) is not the value.
   // Multiline prompts and subject lines can end with arbitrary qualifiers.
   const down=/[:↓↴=→]\s*$/.test(t)||!right.trim()||/\b(?:below|ready|kopiert|copied|hier|folgt|unten|is|lautet|ist|weiter unten|sent|use|anzeigen|eingeben)\b\s*[.!]?$/iu.test(right);
   if(n&&down){
     const v=n.t.trim().split(stop)[0];
     if(usable(v)&&!credential.test(v)&&!privateField.test(v)&&!/^\w+\s*[:=]\s+/u.test(v))add(n,v);
   }
   if(prev&&(/^[\s↑⇧▲⬆←]+/u.test(t)&&!t.trimStart().startsWith(m[0])||!t.slice(0,m.index).trim()&&!right.trim()&&!n)){
     const v=prev.t.trim().split(stop)[0];
     if(usable(v)&&!credential.test(v)&&!privateField.test(v))add(prev,v);
   }
   for(const q of t.matchAll(/["“„«‘'`\[]([^"”“»’'`\]\n]+)["”“»’'`\]]/gdu)){
     if(usable(q[1])&&!credential.test(q[1])&&!/^\d{1,4}$/.test(q[1]))add(l,q[1],q.indices[1][0]);
   }
 }
 const exact=merge(out),prior=resolve(text,proposals,'aligned');
 const strong=v=>/@[\w.-]+\.[a-z]{2,}|^(?:ghp_|sk-|eyJ|\+\d{5})|\n[A-Za-z0-9+/]{16,}/i.test(v);
 const isMetadata=(line,v,start)=>{
   if(!line)return false;
   if(line.active)return false;
   const before=line.t.slice(0,start-line.start);
   return (publicField.test(line.t)||publicRole.test(line.t)||bad.test(line.t)||/^(?:[\p{L} .-]+ )?#?\d{3,5}\b/u.test(line.t.trim())&&/^[\d\s#]+$/.test(v)&&!/^\s*\d/.test(line.t))
      &&!privateField.test(line.t)&&!other.test(line.t)&&!credential.test(before);
 };
 const filtered=prior.filter(s=>{
   const l=lines.find(a=>overlap(s,a)),v=text.slice(s.start,s.end).trim();
   if(l&&(/:\/\/|[?&](?:t|auth|token|key)=/i.test(l.t)||/;\s*(?:path|secure|expires|httponly)/i.test(l.t)))return true;
   if(strong(v)&&!v.includes('\n'))return true;
   if(l&&!l.active&&has&&!other.test(l.t)&&!privateField.test(l.t)&&!personal.test(l.t)&&!strong(v)){
     if(/\d{1,2}:\d{2}|^\D+\s+#?\d{3,5}(?:\s{2,}.*)?$/u.test(l.t)&&!/^\s*\d/.test(l.t)&&!exact.some(a=>overlap(a,s))&&!(l.t.trim()===v&&/^(?:\p{L}+ ){2,}\d+$/u.test(v)))return false;
   }
   if(!l||absent.test(v)||/^here$|^hier$|^copy value$|^nicht$|^not set$/iu.test(v))return false;
   if(exact.some(a=>a.start<=s.start&&a.end>=s.end))return false;
   if(!l.active&&!other.test(l.t)&&!privateField.test(l.t)&&!personal.test(l.t)){
     if(credential.test(l.t)||isMetadata(l,v,s.start))return false;
     if(!broad&&(dormant||publicField.test(text))&&!other.test(text))return false;
   }
   if(!has&&dormant&&!other.test(text)&&!privateField.test(l.t))return false;
   if(exact.length&&exact.some(a=>overlap(s,a))&&v.includes('\n'))return false;
   if(has&&!l.active&&control.test(v)&&!privateField.test(l.t))return false;
   return true;
 });
 // Use high-recall proposals for code-like fragments in an active field.
 // Strong context can extend to an adjacent line but never into a public ID.
 if(broad)for(const s of proposals){
   const l=lines.find(a=>overlap(a,s)),v=text.slice(s.start,s.end).trim();
   if(!l||!usable(v)||v.includes('\n')||isMetadata(l,v,s.start)||publicCode.test(l.t))continue;
   if(!/[\d!?%&@#$+]|[a-z][A-Z]|^[A-Z-]{4,}/.test(v))continue;
   if(!l.active&&/^[^\d]+\s+#?\d{3,5}/u.test(l.t)&&!exact.some(a=>overlap(a,s)))continue;
   if(!l.active&&!/^\s*$/.test(text.slice(l.start,s.start))&&!verify.test(l.t))continue;
   if(!l.active&&/^\d{3,5}$/.test(v)&&l.t.trim()!==v)continue;
   if(exact.some(a=>a.start<=s.start&&a.end>=s.end))continue;
   const hit=[...exact,...filtered].find(a=>overlap(a,s));
   if(hit){
     const ext=text.slice(s.start,hit.start)+text.slice(hit.end,s.end);
     if(/\s|[:=]/.test(ext))continue;
   }
   if(l.active||s.score>=.4||/^[\d .-]{4,12}$/.test(v))filtered.push(s);
 }
 return merge([...privateBodies(text),...exact,...filtered]);
}
export async function makeContextual(tree,gate){
 const propose=await makeProposals(tree);
 return text=>contextual(text,rank(propose(text),gate));
}
