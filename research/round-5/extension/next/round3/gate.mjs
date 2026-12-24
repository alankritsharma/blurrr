import {varied} from '../vinayak/varied/infer.mjs';
import {loadScores,decode} from '../vinayak/both/infer.mjs';
import {probability} from '../../tiny.mjs';
import {merge} from '../tree/parser.mjs';

export const password=/pass(?:word|wort|wd|phrase|satz|code)|kennwort|kenncode|\bpwd\b|\bpin\b|geheim(?:wort|zahl|nis)|zugangs(?:wort|schlüssel)|sicherheits(?:wort|schlüssel)|network key|(?:wifi|wi-fi|wlan|netzwerk)[ -]?(?:key|schlüssel)|recovery phrase|seed phrase|generated just now|combination|tresorcode/iu;
export const otp=/\botp\b|\btotp\b|\b[2m]fa\b|\btan\b|einmal|verif(?:y|ica|iz)|bestätig|authentica|valid for|gültig für|login|sign[ -]?in|(?:security|access|recovery|backup|one.time|join|unlock|entry|door|anmelde|abhol|zugangs|sicherheits|tür|freigabe|prüf|anmelde|sms|pairing|auth)[ -]?(?:code|pin)|\bcode\b/iu;
export const other=/api[ _-]?(?:key|schlüssel)|cookie|token|secret|bearer|basic |authorization|session|csrf|private key|(?:key|sig|code|auth)=|:\/\/[^\s]+@|jwt|credentials?|zugriffsschlüssel/iu;
export const publicRole=/\b(?:build|version|project|projekt|branch|commit|release|reference|public|öffentlich|ticket|zip|postal|invoice|rechnung|order|bestellung|price|preis|subtotal|artikel|issue|job|tracking|sku|region|status|timestamp|datum|date|color|farbe|error|fehler|sample|example|beispiel|device|tour|route|room|zimmer|revision|seite|page|ref|count|hash|fingerprint|host|timeout|request[ _-]?id|support id|case|vorgang|produkt|product|serial|seriennummer|booking|buchung|coupon|promo|discount|rabatt|gutschein|batch)\b/iu;
export const personal=/\b(?:customer|kunde|kundin|recipient|name|user|username|benutzer|empfänger|inhaber|holder|owner|kontakt|mail|phone|mobile|telefon|address|adresse|straße|street|ship|delivery|billing|rechnung an|geburt|born|birth|license|kennzeichen|ausweis|card|iban|bank|konto|karte|account|ip|person|passenger|guest|kontaktperson|mitarbeiter|employee|anschrift|client)\b/iu;
const placeholder=/\b(?:hidden|unset|disabled|placeholder|deaktiviert|change|reset|expired|pending|invalid|required|passwordless|strength|weak|policy|manager|minimum|length|settings|richtlinie|vergessen|never|anzeigen|ändern|zurücksetzen|abgelaufen|not set|masked|incorrect|wrong|ungültig|expires|expiry|gültig|updated|rotated|validation|encrypted|example|documentation|validity)\b/iu;
const cues=[password,otp,other,publicRole,personal,placeholder];
const bools=x=>cues.map(re=>+re.test(x));
const count=(s,re)=>s.match(re)?.length??0;
const cap=n=>Math.min(255,n);
function features(text,s,source,otherSpans,byteStats){
 const {start:a,end:b}=s,v=text.slice(a,b);
 const prefix=text.slice(Math.max(0,a-80),a),suffix=text.slice(b,b+60);
 const left=prefix.split(/[\n|·•]/).at(-1),right=suffix.split(/[\n|·•]/)[0];
 const overlap=otherSpans.reduce((n,r)=>n+Math.max(0,Math.min(r.end,b)-Math.max(a,r.start)),0);
 const logits=byteStats.slice(a,b);
 const shape=re=>+re.test(v);
 return [
   source,cap(v.length),cap(text.length),cap(a),cap(text.length-b),cap(left.length),cap(right.length),
   cap(count(v,/\d/g)),cap(count(v,/\p{Lu}/gu)),cap(count(v,/\p{Ll}/gu)),cap(count(v,/\s/g)),
   cap(count(v,/[^\p{L}\d\s]/gu)),cap(new Set(v).size),cap(overlap),Math.round(100*overlap/v.length),
   shape(/^\d+$/),shape(/\d{4,}/),shape(/^[\d\s.-]+$/),shape(/^\p{Lu}\p{Ll}+/u),shape(/@/),
   shape(/[:/=]/),shape(/\n/),shape(/^\s|\s$/),shape(/^[a-f\d-]{8,}$/i),shape(/^v?\d+\.\d+\.\d+/i),
   shape(/(?:19|20)\d\d/),shape(/^\d{1,2}:\d\d/),shape(/[!@$%#*?&^]/),shape(/\d.*[a-z]|[a-z].*\d/i),
   +/[:=»→>\]}]\s*$/u.test(left),+/(?:^|\n)\s*$/.test(prefix),+/^\s*(?:$|\n)/.test(suffix),
   +/\s{2}$/.test(left),+/(?:[:=]|\s)\s*["'“„«]$/.test(left),+/^\s*[=:]/.test(right),
   Math.round(Math.max(...logits)),Math.round(Math.min(...logits)),Math.round(logits.reduce((a,b)=>a+b,0)/logits.length),
   ...bools(v),...bools(left),...bools(right),...bools(prefix),...bools(suffix),...bools(text)
 ];
}
export async function makeProposals(model){
 const byte=await loadScores('int8');
 return text=>{
   const scores=byte(text),stats=[];
   let index=0;
   for(const c of text){
     const n=c.codePointAt(0),w=n<128?1:n<2048?2:n<65536?3:4;
     const val=Math.max(...scores.subarray(index,index+w));
     stats.push(val);if(c.length===2)stats.push(val);index+=w;
   }
   const tree=varied(text,model),cnn=decode(text,scores,-3,4);
   return [tree,cnn].flatMap((set,id)=>set.map(s=>({...s,source:id,features:features(text,s,id,id?tree:cnn,stats)})));
 };
}
export function rank(proposals,gate){
 return proposals.map(({start,end,source,features})=>({start,end,source,score:probability(gate,features)}));
}
