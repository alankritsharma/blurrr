import {merge} from '../../tree/parser.mjs';
import {probability} from '../../../tiny.mjs';

const pass=/pass(?:word|wort|phrase|satz|code)|kennwort|zugangswort|geheimwort|safeword|codewort|(?:wifi|wi-fi|wlan|network) (?:key|schlüssel)|sicherungswörter|recovery (?:words|phrase)|backup phrase|seed phrase/iu;
const auth=/\b(?:otp|pin|tan|2fa|mfa|totp|sms[ -]?code|one[ -]?time|second[ -]?factor|two[ -]?factor|verify|verification|sign[ -]?in|login|log[ -]?in|authenticate|authentication|passcode|unlock|door code|security code|access code|entry code|confirm your|pairing code|never share|einmal\p{L}*|zweite\p{L}* faktor|zweitfaktor|anmeld\p{L}*|verifiz\p{L}*|authentifi\p{L}*|bestätigungs\p{L}*|zugangscode|sicherheitscode|freigabecode|türcode|entsperr\p{L}*|nicht weitergeben)\b/iu;
const pub=/\b(?:reference|ticket|issue|error|order|invoice|build|release|serial|tracking|postal|zip|coupon|room|phone|hotline|product|customer|request|sample|example|documentation|placeholder|public|dummy|version|demo|policy|template|example|shipping|project|status|duration|update|support|event|beispiel|fehler|produkt|rechnung|auftrag|bestellung|richtlinie|vorlage|archiv|kundennummer|referenz|plz|telefon|preis|artikel|zimmer|öffentlich|sendung)\b/iu;
const intro=/^(?:the |your |my |das |dein |mein )?(?:new |neue[rs]? )?(?:password|passwort|kennwort|code|pin|otp|passphrase)\b/iu;
const link=/^[ ,;:»“”"'\])]*(?:is|are|was|will be|still works|works|ist|sind|war|wird|gilt|als|as|when|für|for|brauch\p{L}*|lautet|gehört|funktioniert|öffnet|dient|benutzen|eingeben|to (?:access|sign|log|enter)|[→←—(])/iu;
const assign=/(?:[:=→]|\b(?:is|ist|lautet|use|enter|paste|type|nutze|verwende|eingeben|prüfe))\s*["“'«]?$/iu;
const hasRole=t=>pass.test(t)||auth.test(t);
const count=(v,r)=>v.match(r)?.length??0;
const lines=t=>[...t.matchAll(/[^\n\r|│•]+/gu)];
const overlap=(a,b)=>a.start<b.end&&a.end>b.start;
export function candidates(text){
 const out=[],rows=lines(text);
 for(const [i,m] of rows.entries()){
  const t=m[0],prev=rows[i-1]?.[0]??'',next=rows[i+1]?.[0]??'';
  if(pub.test(t))continue;
  const near=auth.test(t)||[prev,next].some(s=>auth.test(s)&&!pub.test(s));
  if(near){
   for(const hit of t.matchAll(/(?<![\p{L}\p{N}._-])\p{Nd}(?:[ \t\u200b·‐‑–-]?\p{Nd}){3,9}(?![\p{L}\p{N}_-])/gu)){
    const v=hit[0],a=hit.index,b=a+v.length;
    if(/^\s*(?:ms|min|minutes?|hours?|seconds?|sekunden?|tage|days?|x|€|%|bytes?)\b/i.test(t.slice(b))||/^(?:19|20)\d\d[- ]\d\d[- ]\d\d$/.test(v))continue;
    if(!auth.test(t)&&!/^\s*(?:[“"'«#(]|(?:code|sms|enter|type|paste)\s*:?\s*)?$/iu.test(t.slice(0,a)))continue;
    out.push({start:m.index+a,end:m.index+b});
   }
  }
  if(!hasRole(t)&&t.trim().length>=4&&[prev,next].some(s=>pass.test(s)&&!pub.test(s)&&s.length<85&&!/\b(?:is|ist|field|wörter:|policy|manager|settings|invalid|reset|expired|example|sample|please change|length|changed|typing|strength|disabled|hidden|protected|forgot|help|updated)\b|[,|]|:\s*\S/iu.test(s))&&/^(?:\p{L}+[ \t]+){1,23}\p{L}+\d*$/u.test(t.trim())){
   if(/\b(?:your|dein|please|bitte|copy|show|note|user|name|email|address|the|you|are|and|save|keep|never|share|not|ein|eine|der|das|die|dem|den|mit|zum|nicht|und|ist|für|an|im|deine|deinen|mein|unsere)\b/iu.test(t))continue;
   const start=m.index+t.indexOf(t.trim());
   out.push({start,end:start+t.trim().length});
  }
 }
 return out;
}

// Enumerate full alternatives within one row. Left and right context remain
// outside the candidate so partial alternatives learn both stopping points.
export function options(text,base=null){
 const out=[],rows=lines(text);
 for(const [i,m] of rows.entries()){
  const t=m[0],prev=rows[i-1]?.[0].slice(-100)??'',next=rows[i+1]?.[0].slice(0,100)??'';
  if(![t,prev,next].some(hasRole)||t.length>400)continue;
  if(base&&!pass.test(t)&&!auth.test(t)&&/[@/]|telefon|phone/iu.test(t))continue;
  const words=[...t.matchAll(/\S+/gu)];
  for(let j=0;j<words.length;j++){
   const a=words[j].index,start=m.index+a,left=t.slice(0,a);
   for(let k=j;k<Math.min(j+8,words.length);k++){
    const b=words[k].index+words[k][0].length,end=m.index+b,right=t.slice(b),v=t.slice(a,b);
    if(v.length<4||v.length>100)continue;
    if(base&&(!base.some(r=>overlap(r,{start,end}))||base.some(r=>r.start<=start&&r.end>=end)))continue;
    const before=left.trim(),after=right.trim();
    const flags=s=>[+pass.test(s),+auth.test(s),+pub.test(s),+intro.test(s),+link.test(s),+assign.test(s)];
    const f=[k-j+1,v.length,+!before,+!after,+!prev,+!next,
      count(v,/\d/g),count(v,/[^\p{L}\d\s]/gu),count(v,/\p{Lu}/gu),count(v,/\p{Ll}/gu),
      +/^[\d\s.-]+$/.test(v),+/\d$/.test(v),+/^[A-Z]/.test(v),+/[,.:;]$/.test(v),
      +/\b(?:is|the|a|an|your|you|my|as|or|use|type|enter|please|will|for|to|be|it|when|works|need|valid|code|ist|die|das|der|für|den|zum|am|als|hier|bitte|nur|dein|deine|gilt|von|und)\b/iu.test(v),
      +/(?:→|←|[:=]|[,;] )/.test(v),+/(?:^|\s)\p{L}{1,2}(?:\s|$)/u.test(v),
      +/[.!?]$/.test(before),...flags(v),...flags(before),...flags(after),...flags(prev),...flags(next)];
    out.push({start,end,f});
   }
  }
 }
 return out;
}
export async function create(){
 const url=new URL('./boundary.json',import.meta.url);
 const model=url.protocol==='file:'?JSON.parse(await (await import('node:fs/promises')).readFile(url,'utf8')):await (await fetch(url)).json();
 return (text,spans,mode='both')=>{
  const base=merge([...spans,...(mode==='boundary'?[]:candidates(text))].map(({start,end})=>({start,end})));
  if(mode==='candidate'||!base.length)return base;
  const ranked=options(text,base).map(r=>({...r,p:probability(model,r.f)})).filter(r=>r.p>=.30).sort((a,b)=>b.p-a.p);
  const added=[];
  for(const r of ranked)if(!added.some(a=>overlap(a,r)))added.push(r);
  return merge([...base,...added]);
 };
}
