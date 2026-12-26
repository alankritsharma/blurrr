import {merge} from '../../tree/parser.mjs';
import {probability} from '../../../tiny.mjs';
const password=/pass(?:word|wort|phrase|satz)|kennwort|zugangswort|geheim(?:wort|phrase)|(?:secret|recovery|backup|seed|access|unlock|restore|security|safe) (?:words?|phrases?)|geheime\w* wort|sicherungswörter|wiederherstellungs(?:wörter|phrase)|safeword|codewort/iu;
const unlock=/unlock|opens? (?:the |your )?(?:file|vault|archive|document)|(?:file|vault|archive) opens|entsperr|öffne\p{L}* (?:du )?(?:die |den )?(?:datei|tresor)|(?:datei|tresor) öffnet|öffnen (?:der|des)|zugang diese|words to get access/iu;
const auth=/\b(?:otp|pin|tan|2fa|2nd factor|second[ -]factor|two[ -]factor|one[ -]time|verification|passcode|sign[ -]?in|login|log[ -]?in|authenticate|authorize|unlock|approve|never share|do not share|don't share|verify|pair(?:ing)? (?:this |your |the )?(?:device|phone)|confirm (?:your |this |the )?(?:transfer|payment|device|identity|account|login|phone)|security code|login code|access code|entry code|device confirmation|tür|door|zweit\p{L}* faktor|einmal\p{L}*|gerät\s+(?:bestätig|koppel|verifiz)\p{L}*|freigabe\p{L}*|bestätig\p{L}*|zugangs\p{L}*|verifiz\p{L}*|anmeld\p{L}*|sicherheitscode|schließfach|ent[sz]perr\p{L}*|aufsperr\p{L}*|authentifi\p{L}*|nie teilen|nicht teilen|geheim halten)\b/iu;
const api=/api[ _-]?(?:key|schlüssel)|secret key|access token|private token/iu;
const publicCue=/reference|tracking|invoice|order|password hint|kennwort.hinweis|tipp|hilfe|hinweis|postal|postleitzahl|beispiel|öffentliche|public|example|sample|demo|placeholder|documentation|dokumentation|update|ticket|error|fehler|produkt|product|auftrag|bestellung|preis|rechnung|package|coupon|version|reference|serial|serien|gutschein|support|archivnummer|projekt|project|zugangsseite|titel|title|headline|song|lyrics|begins|beginnt|name|policy|manager|passwordless|change|forgot|reset|invalid|incorrect|required|disabled|status|minimum|length|masked|expired|ursache|public|code review|build|release|status|unavailable|sendung|rate limit|timeout|zeitlimit|abgelaufen|erstellen|ungültig|richtlinie|geräte(?:nummer|-id)|display|search|suche/iu;
const role=/words?|wörter|wortfolge|phrase/iu;
const begin=/\b(?:enter|type|use|paste|mit|bitte|nimm|als|verwende|nutze|with|for|gib|nun|is|ist|are|lautet|zum entsperren|verwenden|eingeben|to unlock|use this|zum öffnen|to sign in)\s*$/iu;
const finish=/^(?:to (?:unlock|open|confirm|approve|sign|log|verify|authorize)|mit |before |as |als |zur |zum |is |ist |wenn |when |eingeben|verwenden|entsperren|aufsperren|öffnen|um |gilt )/iu;
const digit=/\p{Nd}/u;
const disallowed=/\b(?:the|to|is|your|you|my|as|please|this|that|enter|type|use|with|when|words|unlock|secret|and|for|not|of|are|in|am|der|das|die|dein|deine|wir|mit|als|den|von|zum|zur|dem|wörter|und|ist|im|bitte|nutze|gib|nicht|eingeben|entsperren|verwenden|öffnen|diese|diesen)\b/iu;
const features=(s)=>[password,unlock,auth,api,publicCue,role,begin,finish,/[:=→]\s*$/u,/^[.!?;|]/u,digit,/\b(?:valid|expires|gültig|minute|sekunde|timer)\p{L}*/iu].map(x=>+x.test(s));
const number=/(?<![\p{L}\p{N}_.-])(?:[\p{Lu}]{2,5}[ \t.\u200b·‐‑–-]?\p{Nd}{3,6}|\p{Nd}(?:[ \t\u200b·‐‑–-]?\p{Nd}){3,9})(?![\p{L}\p{N}_-])/gu;
export function propose(text){
 const cells=[...text.matchAll(/[^\n\r|│•]+/gu)],out=[];
 for(const [i,row] of cells.entries()){
  const t=row[0],prev=(cells[i-1]?.[0]||'').trim().slice(-110),next=(cells[i+1]?.[0]||'').trim().slice(0,110);
  const local=[prev,t,next],has=re=>local.some(x=>re.test(x));
  const hasPwd=has(password)||has(unlock)||has(api),hasOTP=has(auth);
  if(!hasPwd&&!hasOTP)continue;
  const seen=new Set(),a=features(prev),b=features(next);
  function add(j,k,kind,rule=false){
   const key=kind+' '+j+' '+k;if(seen.has(key))return;seen.add(key);
   const v=t.slice(j,k),l=t.slice(0,j).trim().replace(/["'“«„]+$/u,'').trim(),r=t.slice(k).trim().replace(/^["'”»]+/u,'').trim();
   const f=[v.length,v.split(/\s+/u).length,+!l,+!r,+!prev,+!next,+disallowed.test(v),+digit.test(v),+/\p{Lu}/u.test(v),+/\p{Ll}/u.test(v),+/[^\p{L}\p{N}\s]/u.test(v),+password.test(v),+auth.test(v),+publicCue.test(v),+unlock.test(v),+(/^\p{Lu}/u.test(v)&&digit.test(v)),+rule,...features(l),...features(r),...a,...b];
   out.push({start:row.index+j,end:row.index+k,f,kind,rule});
  }
  if(hasOTP)for(const m of t.matchAll(number)){
   const j=m.index,k=j+m[0].length,l=t.slice(0,j),r=t.slice(k);
   if(/^(?:19|20)\d\d[- ]\d\d[- ]\d\d$/u.test(m[0])||/^\s*(?:ms|seconds?|sekunden?|minutes?|minuten?|days?|tage|€)\b/iu.test(r))continue;
   const strong=(!publicCue.test(t)&&((auth.test(l)&&/^\s*[:=→\s“«"]*$/u.test(l.slice(l.search(auth)).replace(auth,'')))||(/^(?:\s*["“«]?\s*)$/u.test(l)&&auth.test(prev)&&!publicCue.test(prev)&&!digit.test(prev))||(begin.test(l)&&finish.test(r.trimStart())&&auth.test(r))));
   add(j,k,'otp',strong);
  }
  if(!hasPwd||t.length>400)continue;
  if(has(api))for(const m of t.matchAll(/(?<![\p{L}\p{N}])[a-zA-Z0-9_=-]{12,140}(?![\p{L}\p{N}])/gu)){
   const strong=local.some(s=>api.test(s)&&!publicCue.test(s))&&!publicCue.test(t)&&/[A-Z]/.test(m[0])&&/[a-z]/.test(m[0])&&t.trim()===m[0];
   if(strong)add(m.index,m.index+m[0].length,'password',true);
  }
  if(!has(password)&&!has(unlock))continue;
  const words=[...t.matchAll(/[\p{L}\p{M}][\p{L}\p{M}\p{N}_-]*/gu)];
  for(let j=0;j<words.length;j++){
   const l=words[j].index,before=t.slice(0,l).trim().replace(/[“"«„]$/,'').trim();
   if(before&&!begin.test(before)&&!/(?:[:=→,]|phrase|wort|word)$/iu.test(before))continue;
   for(let h=j+1;h<Math.min(j+24,words.length);h++){
    if(!/^\s+$/u.test(t.slice(words[h-1].index+words[h-1][0].length,words[h].index)))break;
    const k=words[h].index+words[h][0].length,after=t.slice(k).trim().replace(/^["”»]/,'').trim(),value=t.slice(l,k);
    if(after&&!finish.test(after)&&!/^[.!?;,]/u.test(after))continue;
    const strong=!publicCue.test(t)&&!disallowed.test(value)&&((!before&&!after&&[prev,next].some(s=>unlock.test(s)&&role.test(s)&&!publicCue.test(s)))||(password.test(before)&&begin.test(before)&&finish.test(after)));
    add(l,k,'password',strong);
   }
  }
 }
 return out;
}

// Strong, explicit assignments. Keep offsets on original text, including
// punctuation and numbering internal to a recovery list.
function explicit(text,mode){
 const out=[];
 function add(m){if(m?.indices?.[1]){const [start,end]=m.indices[1];out.push({start,end})}}
 if(mode!=='password'){
  for(const re of [
   /(?:[Ee]nter|[Tt]ype|[Pp]aste|[Uu]se|[Gg]ib|[Bb]itte)\s+["“«]?([\p{Lu}\p{Nd}][\p{Lu}\p{Nd}-]{3,10})["”»]?\s+(?:as (?:the |your )?(?:second factor|one.time code|OTP|PIN)|als (?:zweiten Faktor|Einmalcode|PIN))/gdu,
   /(?:^|\n)\s*((?:\p{Nd}[ \t\u200b·‐‑–-]?){3,9}\p{Nd})\s*\n\s*(?:zur (?:konto|geräte|login|zahlungs)?bestätigung|zur authentifizierung|use (?:this )?for (?:account |device )?verification|confirm (?:your )?device)/gdiu
  ])for(const m of text.matchAll(re))add(m);
 }
 if(mode!=='otp'){
  if(/(?:seed phrase|recovery|(?:vault|wallet|tresor)(?![ \t]+v?[0-9])|coins back|wiederherstell|sicherungswörter|geheime wörter)/iu.test(text)&&!/example|beispiel|demonstration|training|practice|sample|public|öffentlich/iu.test(text)){
   for(const hit of text.matchAll(/(?:^|\n|[,;]\s*(?:but|aber)\s+)((?:\p{L}{2,}[ \t]+){7,23}\p{L}{2,})(?=\s*(?:\n|$|(?:got|restored|unlocked) (?:my|our|the) (?:coins|wallet|vault)))/gdiu)){
    if(!disallowed.test(hit[1]))add(hit);
   }
   const numbered=[...text.matchAll(/(?:^|\s)(\d{1,2})[.):]\s*\p{L}+/gdu)];
   if(numbered.length>=8&&numbered.every((m,i)=>Number(m[1])===i+1))out.push({start:numbered[0].indices[1][0],end:numbered.at(-1).indices[0][1]});
   for(const hit of text.matchAll(/(?:^|\s)((?:\p{L}{2,},\s*){7,23}\p{L}{2,})\b/gdu))add(hit);
  }
  for(const re of [
   /(?:^|\s)(?:try|probiere|versuch[et]? (?:es )?mit|versuche)\s+([^.,;\n]{4,95})\.\s*(?:if (?:the |your )?password fails|(?:falls|wenn) das (?:Passwort|Kennwort))/gdiu,
   /(?:^|\n)((?:[\p{L}\p{N}]+[ \t]+){1,7}[\p{L}\p{N}]+[!?]*)[ \t]+(?:opens|unlocks|öffnet|entsperrt)\b[^\n]{0,80}(?:password|passwort|kennwort|passphrase)/gdiu,
   /(?:^|\n)((?:\p{L}+\s+){1,7}\p{L}+[!\d]*)\s+(?:remains|is still) (?:the |your )?(?:password|passphrase)/gdiu,
   /(?:^|\n)((?:\p{L}+\s+){1,7}\p{L}+(?: \d+)?),[^.\n]{1,60}(?:is indeed|is still) (?:the |your )?(?:password|passphrase)/gdiu,
   /\bmit[ \t]+((?:[\p{L}\p{N}]+[ \t]+){1,7}[\p{L}\p{N}]+[!?]*)[ \t]+entsperren\s*\(Kennwort/gdiu,
   /(?:^|\n)(\S{5,64})[ \t]{2,}[\p{L}-]+[ ]+(?:password|passphrase|kennwort|passwort)\b/gdiu
  ])for(const m of text.matchAll(re))add(m);
 }
 return out;
}
export async function create(load='both'){
 const nets={};
 for(const k of ['otp','password']){
  if(load!=='both'&&load!==k)continue;
  const u=new URL(k+'.json',import.meta.url);
  nets[k]=u.protocol==='file:'?JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8')):await (await fetch(u)).json();
 }
 return (text,baseSpans,mode=load)=>{
  const picks=propose(text).filter(p=>mode==='both'||mode==='rules'||p.kind===mode).map(p=>({...p,score:mode==='rules'?+p.rule:probability(nets[p.kind],p.f)})).filter(p=>p.score>=.75&&!(p.kind==='password'&&p.f[1]===2&&p.score<.99&&!p.rule&&p.f[2]&&p.f[3])).sort((a,b)=>b.score-a.score);
  const added=explicit(text,mode);
  for(const p of picks)if(!added.some(q=>q.start<p.end&&q.end>p.start))added.push({start:p.start,end:p.end});
  return merge([...baseSpans.map(({start,end})=>({start,end})),...added]);
 };
}
