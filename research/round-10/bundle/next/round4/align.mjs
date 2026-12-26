import {merge} from '../tree/parser.mjs';
import {evidence,combine} from '../round3/infer.mjs';
import {makeProposals,rank,other,publicRole,personal} from '../round3/gate.mjs';

// Resolve a credential cue to its value before deciding whether to accept
// nearby model proposals. Indices always refer to the unmodified source.
const cue=/(?:(?:2fa|mfa)[- _]?(?:code|pin)|[\p{L}]*pass(?:word|wort|wörter|phrase|satz|wd|code|key)s?|kennwort|kenncode|pwd|geheim(?:wort|zahl|nis)|zugangs(?:wort|schlüssel)|sicherheits(?:wort|schlüssel)|(?:network|wireless|wifi|wi-fi|wlan|netzwerk|guest|host|security|master)[ -]?(?:key|schlüssel)|(?:recovery|seed|backup|secret) phrase|[\p{L}-]*(?:code|pin)|totp|otp|tan|2fa|mfa|one.time (?:password|number)|einmalkennwort|login number|einmalnummer|sicherheitsnummer|bestätigungsnummer|auth number|zugangsnummer|zugangspin|wlan[ -]?kennwort|wiederherstellungsphrase|safeword|tresorzugang|losung|combination|pass number)(?![\p{L}])/giu;
const publicCode=/(?:zip|postal|post|promo|coupon|discount|tour|route|airport|country|region|project|product|color|error|status|reference|example|sample|demo|tracking|build|voucher|source|rabatt|gutschein|artikel|fehler|farb|buchungs|projekt|produkt|versand|beispiel|ticket|order|public|delivery|tracking|return|currency|area|dress|barcode|qr)[_ -]*(?:code|pin)\b|\b(?:encode|decode|unicode|barcode|postcode|spin|hairpin)\b/iu;
const policy=/(?:\b(?:policy|requirements?|requires?|must (?:be|contain)|should (?:be|contain)|at least|minimum|maximum|length|strength|disabled|passwordless|no password|not (?:set|required)|richtlinie|benötigt|mindestens|zeichen lang|muss|erforderlich|nicht gesetzt|vergessen|zurücksetzen|kennwortrichtlinie|passwortlänge)\b|\d+[- ](?:characters?|digits?|zeichen|stellen)\b)/iu;
const empty=/^(?:[●•*·—_\s]+|disabled|hidden|off|empty|none|true|false|null|undefined|not set|not required|unset|redacted|masked|ausgeblendet|verborgen|deaktiviert|nicht gesetzt|leer|n\/a|<[^>]+>|\$\{[^}]+\}|process\.env\..+|\$[A-Z_]+|(?:get|read|fetch)\w+\(.*\))$/i;
const ui=/^(?:action|aktion|copy|show|hide|reveal|copied|cancel|done|back|close|help|edit|reset|generate|save|saved|update|change|reprint|retry|weiter|anzeigen|kopier(?:t|en)|bearbeiten|abbrechen|hilfe|zurück|gespeichert|schließen|nachdruck|erneut|löschen|einblenden|refresh|drucken|confirm|continue|new|dismiss|ok|next|valid|gültig|expires?|ttl|remaining|resend|regenerate|enter|sent|versendet|anfordern|eingeben|sent to|ready to use|einsatzbereit|below|above|settings|manager|history|field|hint|code|status|strength|updated|requested|generated|enabled|expired|invalid|incorrect|not|failed|is|was|will|wurde|abgefragt|wird|ist|hier|ready|expires in)(?:\b|$)/iu;
const pub=/\b(?:model|modell|release|freigabe|version|branch|build|commit|reference|projekt(?:name)?|project|serial|seriennr|invoice|rechnung|ticket|order|auftrag|artikel|sku|farbe|color|public|öffentlich|product|produkt|preis|tracking|room|raum|revision|device|gerät|page|seite|ref|job|case|fall|step|schritt|batch|quelle|source|unit|station|support|status|request|request id|policy|regel|seconds?|sekunden|minutes?|minuten|ttl|until|valid|gültig|expires?)\b/iu;
const soft=/\b(?:sign[ -]?in|login|log in|anmeld\w*|verify|verification|identity|authenticator|authenticate|bestätig\w*|nicht weitergeben|never share|unlock|entsperr\w*|do not share|authentication|identität|two.factor|einmalig\w*|pairing|zum verbinden|einloggen|approve|one.time|secret|zugangsdaten|credentials)\b/iu;
const role=/(?:full name|vollständiger name|empfänger(?:in)?|recipient|cardholder|patient|kunde|kundin|postal address|delivery address|shipping address|anschrift|lieferadresse|adresse|street address|home address|bank account|kontonummer|iban|account number|card number|kartennummer|billing address|customer name|wohnort|telefon|phone|mobile|geburtsdatum|date of birth)\s*[:=→⇒|│»–—]\s*(.*)/idu;
const quote=/["“„«‘'`\[]([^"”“»’'`\]\n]+)["”“»’'`\]]/gdu;
const sep=/\t+| {2,}| +[|│∣┃·•;»/—–] +| +(?=(?:copy|edit|hide|show|kopieren|anzeigen|gültig|valid|expires?|ttl|do not share|nicht teilen|never share|expires in|\[copy\])\b)/iu;
const trim=/^(?:(?:is|ist|lautet|equals|heißt|here is|use|eingeben|kopieren|copy|show|anzeigen|to|wurde auf|(?:(?:was|has been) )?(?:changed|set|reset|updated) to|now|jetzt)\b\s*|(?:for|für|at|zum|of|der|des|vom|zur)\s+[^:]{1,30}[:=]\s*|\.{2,}\s+|->\s*|[\s:=›»↦↑↓↳→➜⟶|│∣┃·–—：•⇒>\])\u200b])+?/iu;
const valueShape=v=>/\p{N}|[!#$%&*+_@?=….|;-]|[a-z][A-Z]|^[A-Z-]{4,}$|^(?:\p{Ll}{2,16} ){1,6}\p{Ll}{2,16}$/u.test(v);
const overlaps=(a,b)=>a.start<b.end&&a.end>b.start;
function interval(line,str,off=0){
 const index=line[0].indexOf(str,off);
 if(index<0)throw Error('Value offset is outside its source cell');
 const start=line.index+index;
 return {start,end:start+str.length};
}
function strip(s){
 let prev;
 do{prev=s;s=s.replace(trim,'')}while(prev!==s);
 return s;
}
function cell(line,raw,off=0,mode='inline'){
 let s=raw.trim();
 if(mode==='inline')s=strip(s);
 if(!s)return;
 const q=Array.from(s.matchAll(quote))[0];
 if(q?.index===0&&!empty.test(q[1]))return interval(line,q[1],off+raw.indexOf(s)+1);
 s=s.split(sep)[0].trim().split(/(?:\s+gesetzt\b|\.(?=\s+\p{Lu})|,\s+(?:all|then|and|please|danach|bitte)\b)/u)[0].trimEnd();
 if(!s||empty.test(s)||ui.test(s)||!/[\p{L}\p{N}]/u.test(s)||/^(?:for|für|from|von|at|as|when|your|als|zum|in|to)\b/iu.test(s))return;
 if(mode!=='inline'&&(pub.test(s)||/^\W*#?\d{1,2}:\d{2}/.test(s)||!valueShape(s)&&!/^[\p{L}]{3,30}$/u.test(s)))return;
 if(mode==='inline'&&pub.test(s)&&/\s/.test(s))return;
 return interval(line,s,off);
}
function getCues(t){
 return Array.from(t.matchAll(cue)).filter(m=>{
   const left=t.slice(0,m.index),end=m.index+m[0].length;
   if(/\p{L}$/u.test(left)||publicCode.test(t.slice(Math.max(0,m.index-22),end)))return false;
   if(/^(?:2fa|mfa)$/i.test(m[0])&&/^[- _]?(?:code|pin)/i.test(t.slice(end)))return false;
   return true;
 });
}
function align(lines,k,m){
 const line=lines[k],t=line[0],left=t.slice(0,m.index),b=m.index+m[0].length;
 const right=t.slice(b),next=lines[k+1],prev=lines[k-1];
 const candidates=[];
 const add=s=>{if(s)candidates.push(s)};
 // Natural language and reverse presentations, including filled forms.
 for(const q of left.matchAll(quote)){
   if(!empty.test(q[1])&&/\b(?:enter|type|use|save|trage|gib|verwende|nutze|nimm|als|eingeben|as|in the|im feld|ist|is)\b/iu.test(left))
     add(interval(line,q[1],q.indices[1][0]));
 }
 const clause=/(?:^|\s)(?:type|enter|use|save|input|nutze|nimm|verwende|gib|trage)\s+(.+?)\s+(?:when|as|for|als|für|zum|in|im|if|to|ein)\b/idu.exec(left)
   ??/^(.+?)\s+(?:eingeben|verwenden|kopieren|eintragen|ist dein|is your)\b/idu.exec(left);
 if(clause)add(cell(line,clause[1],clause.indices[1][0],'reverse'));
 const paren=/^(.+?)\s+(?:\(|\[|←|⇐|⟵|<-|—|\bis\b|\bist\b|\|)\s*[^()]{0,40}$/iu.exec(left);
 if(paren&&!right.replace(/^[\s\])}.,:;]*$/u,''))add(cell(line,paren[1],0,'reverse'));
 if(/^[\s]*[↑⇧▲⬆]/u.test(left)&&prev)add(cell(prev,prev[0],0,'vertical'));
 if(candidates.length)return candidates;
 // Quoted JSON keys can precede a quoted value on the same line.
 const skip=/^["'](?=\s*[:=])/.test(right)?1:0;
 const tail=right.slice(skip);
 const header=/^\s*(?:[|│∣┃]\s*(?:action|aktion|details|options?)|(?:for|für)\s+[^:]+|ready\b.*|einsatzbereit|kopiert.*|copied.*|sent|below|hier|\)?\s*[:=→↓]*)\s*$/iu.test(tail);
 if(!header)add(cell(line,tail,b+skip));
 if(!candidates.length&&next)add(cell(next,next[0],0,'vertical'));
 if(!candidates.length&&prev)add(cell(prev,prev[0],0,'vertical'));
 return candidates;
}
export function resolve(text,proposals=[],mode='aligned'){
 const lines=[...text.matchAll(/[^\r\n]+/g)],base=evidence(text,proposals);
 const anchor=[],invalid=[],good=[],out=[];
 const push=s=>{if(s&&s.start>=0&&s.end>s.start&&s.end<=text.length)out.push(s)};
 for(const [k,line] of lines.entries()){
   const t=line[0],cues=getCues(t);
   const area={start:line.index,end:line.index+t.length};
   const p=role.exec(t);
   if(p){
     const src=p[1]?line:lines[k+1],item=(p[1]||src?.[0]||'').trim().split(sep)[0];
     if(item&&!empty.test(item)&&!ui.test(item))push(interval(src,item,p[1]?p.indices[1][0]:0));
   }
   for(const e of t.matchAll(/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/gu))if(!/:\/\/[^\s]*$/.test(t.slice(0,e.index)))push({start:line.index+e.index,end:line.index+e.index+e[0].length});
   if(!cues.length)continue;
   if(/(?:field lost focus|blockierte wörter|blocked words|war deaktiv)/iu.test(t)||/(?:[:=]\s*(?:[•●*·—_]+|disabled|hidden|deaktiviert|nicht gesetzt|not set|empty|unset|none|masked|redacted)|war deaktiviert)\s*(?:$|[|.,])/iu.test(t)||policy.test(t)&&!/(?:[:=→]+\s*\S{3}|["'“„«].+["'”»])/u.test(t)){invalid.push(area);continue}
   good.push(area);
   for(const cue of cues)for(const s of align(lines,k,cue))anchor.push(s);
 }
 const protectedAreas=merge(anchor);
 protectedAreas.forEach(push);
 const context=good.length>0||!invalid.length&&soft.test(text)&&!/(?:freigabe|branch|build|release|projekt(?:name)?|model|modell|version)\b/i.test(text);
 const publicOnly=!context&&!other.test(text)&&!personal.test(text)&&(pub.test(text)||publicRole.test(text)||publicCode.test(text)||invalid.length);
 const keep=s=>{
   if(invalid.length&&!good.length&&/^(?:[\w-]+\.)+[a-z]{2,}$/i.test(text.slice(s.start,s.end).trim()))return false;
   if(invalid.some(a=>overlaps(a,s))&&!other.test(text.slice(s.start,s.end))&&!text.slice(s.start,s.end).includes('@'))return false;
   if(protectedAreas.some(a=>a.start<=s.start&&a.end>=s.end))return false;
   const val=text.slice(s.start,s.end);
   if(mode!=='wide'&&protectedAreas.length&&!other.test(text)&&!val.includes('@')){
     const overlap=protectedAreas.find(a=>overlaps(a,s));
     if(overlap){
       // A proposal can recover a clipped suffix. Reject extensions across cells.
       const extra=text.slice(s.start,overlap.start)+text.slice(overlap.end,s.end);
       if(/\n|\t| {2,}|\s[|·∣│]|\b(?:when|to|als|try|eingeben|noch|asked|lautet)\b/iu.test(extra))return false;
     }else if(!personal.test(val)&&(/^(?:\W+|\d{1,5}|ein[.!]?|.*\b(?:copy|aktion|reprint|kopiert|ready|einsatzbereit|eingeben|anzeigen|abgefragt|action|reveal|auftrag|job|reprint|type|source|fall|welcome|willkommen)\b.*)$/iu.test(val.trim())||ui.test(val.trim()))){
       if(!getCues(text.slice(Math.max(0,s.start-32),s.start).split('\n').at(-1)).length||!valueShape(val))return false;
     }
   }
   const same=good.some(a=>overlaps(s,a)&&protectedAreas.some(p=>overlaps(p,a)||p.start-a.end>=0&&p.start-a.end<4||a.start-p.end>=0&&a.start-p.end<4));
   if(same&&!other.test(text)&&!personal.test(text)&&!protectedAreas.some(a=>overlaps(a,s))&&
      (ui.test(val.trim())||/^\d{1,5}$/.test(val)&&pub.test(text.slice(Math.max(0,s.start-20),s.start))||pub.test(val)))return false;
   return true;
 };
 for(const s of base.required)if(keep(s))push(s);
 if(mode==='layout')return merge(out);
 for(const s of combine(text,base,.995)){
   if(!keep(s))continue;
   const v=text.slice(s.start,s.end);
   if(mode!=='wide'&&v.includes('\n')&&!other.test(text)&&!personal.test(v))continue;
   if(!context&&!other.test(text)&&/^(?:[\w-]+\.)+[a-z]{2,}$/i.test(v.trim()))continue;
   if(publicOnly&&!/@[\w.-]+\.\w+|:\/\/|\+\d{5}|ghp_|sk-|eyJ/.test(v))continue;
   if(!context&&!other.test(text)&&!/@[\w.-]+\.\w+/.test(v)&&/\b(?:model|modell|freigabe|branch|build|release|projektname|project name|version)\b/i.test(text))continue;
   push(s);
 }
 // Recover unusual values via the learned proposals in authentication context.
 if(context){
   // Find a code written before a label, a wrapped value, or a token
   // delimited by punctuation that the cell parser did not consume.
   for(const [k,line] of lines.entries()){
     const t=line[0],local=getCues(t).length>0;
     if(publicCode.test(t)||policy.test(t)&&!local)continue;
     const near=local||!protectedAreas.length&&[lines[k-1],lines[k+1]].some(n=>n&&getCues(n[0]).length);
     if(!near&&!soft.test(t))continue;
     for(const m of t.matchAll(/(?<![\p{L}\d:/])(?:\p{Nd}(?:[\p{Zs}.·‐‑–\u200b-]?\p{Nd}){3,9}#?|[A-Z0-9]{2,6}(?:[ -][A-Z0-9]{2,6}){1,2}|[A-Z0-9]{5,10})(?:…|\.\.\.)?(?![\p{L}\d:/])/gu)){
       const left=t.slice(0,m.index).split(/[|•·]/).at(-1),right=t.slice(m.index+m[0].length);
       if(!/\d/.test(m[0])||/^(?:[A-Z]{2,} )?\d{4}$/.test(m[0])&&!local&&protectedAreas.length)continue;
       if((pub.test(left)||publicCode.test(left))&&!getCues(left).length||/[#\[(]\s*$/.test(left)||/^\s*(?:seconds?|minutes?|sekunden|minuten|[·•])\b/i.test(right))continue;
       if(!local&&pub.test(t))continue;
       const s={start:line.index+m.index,end:line.index+m.index+m[0].length};
       if(!invalid.some(a=>overlaps(a,s)))push(s);
     }
     // Inverted messages often put the secret first and add an explanatory clause.
     if(local)for(const m of t.matchAll(/(?:^|[\s:])([\p{L}\p{N}#_!$@.+=-]{3,48}(?:[ \u202f-]\d{2,4}){0,3})\s+(?:is|ist|as|als|zum|for|to|für|gilt|eingeben)\s+([^.;]{0,48})/gdiu)){
       if(getCues(m[2]).length&&valueShape(m[1])&&!ui.test(m[1])&&!pub.test(m[1])&&!getCues(m[1]).length)push(interval(line,m[1],m.indices[1][0]));
     }
     if(local)for(const q of t.matchAll(quote)){
       if(!empty.test(q[1])&&valueShape(q[1])&&!getCues(q[1]).length&&!pub.test(q[1])&&!/^\d+$/.test(q[1]))push(interval(line,q[1],q.indices[1][0]));
     }
   }
 }
 if(mode==='wide'&&context){
   // Also consider standalone codes and high-entropy fragments in less
   // explicit login messages. Keep separators within the candidate.
   for(const line of lines){
     for(const m of line[0].matchAll(/(?<![\p{L}\d:/])(?:\p{Nd}(?:[\p{Zs}.·‐‑–-]?\p{Nd}){3,9}#?|[A-Z0-9]{2,6}(?:[ -][A-Z0-9]{2,6}){1,2}|[A-Z0-9]{5,10})(?:…|\.\.\.)?(?![\p{L}\d:/])/gu)){
       const left=line[0].slice(0,m.index).split(/[|•·]/).at(-1);
       if((pub.test(left)||publicCode.test(left))&&!getCues(left).length||/#\s*$/.test(left)||/^\s*(?:seconds?|minutes?|sekunden|minuten)\b/i.test(line[0].slice(m.index+m[0].length)))continue;
       push({start:line.index+m.index,end:line.index+m.index+m[0].length});
     }
   }
 }
 if(context&&(mode==='wide'||!protectedAreas.length)){
   for(const s of proposals){
     const v=text.slice(s.start,s.end).trim();
     if(!keep(s)||!valueShape(v)||ui.test(v)||empty.test(v))continue;
     const prefix=text.slice(Math.max(0,s.start-24),s.start).split(/[\n|]/).at(-1);
     if(pub.test(prefix)&&!getCues(prefix).length||/^\d{1,2}:\d\d/.test(v))continue;
     if(good.length||s.score>=.4||/^\d(?:[ -]?\d){3,7}$/.test(v))push(s);
   }
 }
 return merge(out);
}
export async function makeAligned(tree,gate,mode='aligned'){
 if(mode==='layout')return text=>resolve(text,[],mode);
 const gen=await makeProposals(tree);
 return text=>resolve(text,rank(gen(text),gate),mode);
}
