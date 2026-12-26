import {merge} from '../tree/parser.mjs';
import {decode} from './mini/infer.mjs';
// No screen IDs, app-specific labels or known target positions.
const pass=/(?:pass(?:word|wort|phrase|code|code|satz)|kennwort|zugangs(?:code|wort)|geheim(?:wort|zahl)|\bpwd\b|\bpin\b|\botp\b|einmalcode|verification code|one.time code|login code|sicherheitscode|unlock code|door code)/iu;
const recovery=/(?:seed|recovery|backup|restore|mnemonic|wallet|sicherungs|wiederherstell|wiederherst|wörter zur wieder|geheimphrase|rettungsphrase)/iu;
const neutral=/(?:example|placeholder|redacted|masked|invalid|disabled|policy|minimum|at least|not set|must contain|passwordless|beispiel|richtlinie|mindestens|ausgeblendet|ungültig|kein passwort|nicht gesetzt|zurücksetzen|password reset|reset password)/iu;
const role=/(?:password|passwort|kennwort|secret|credential|private key|api.?key|\btoken\b|\bcode\b|\botp\b|\bpin\b|phrase|passcode|zugang|einmal|authent|bearer|cookie|secret|geheim|recovery|key\b|\/\/\S+@)/iu;
const signal=t=>pass.test(t)||recovery.test(t)||role.test(t);
export function anchors(text){
 const a=[];
 function add(i,v){
  if(v.trim()&&!/^[*•●…\s_-]+$/.test(v))a.push({start:i+v.length-v.trimStart().length,end:i+v.trimEnd().length})
 }
 const cells=[...text.matchAll(/[^\n\r|│•]+/gu)];
 const words=/(?:\b\d{1,2}[.):]\s*)?\p{L}{2,}/gu;
 if(recovery.test(text)&&!neutral.test(text)){
  const numbered=[...text.matchAll(/(?:^|\s)(\d{1,2})[.):]\s*\p{L}+/gu)];
  if(numbered.length>=6)add(numbered[0].index,text.slice(numbered[0].index,numbered.at(-1).index+numbered.at(-1)[0].length));
  for(const m of cells)if([...m[0].matchAll(words)].length>=10)add(m.index,m[0]);
 }
 for(const [i,m] of cells.entries()){
  const t=m[0],k=t.search(pass);if(k<0||neutral.test(t))continue;
  const left=t.slice(0,k),after=t.slice(k).replace(pass,'');
  const clause=/^(.*?)(?:\s+(?:is|ist|are|wäre|als|as|heißt|works as|gilt als|dient als|brauch\p{L}*)\b|\s+[([—→←:])/iu.exec(left.trim());
  if(clause?.[1]){
    let v=clause[1].split(/(?:[.!?]\s+|,\s+|\s{2,})/).at(-1).trim();
    if(v&&v.length>=3&&!/^(?:what|where|there|this|that|here|how|was|wo|das|hier|please|your|dein|mein|my)\b/i.test(v))
     add(m.index+left.lastIndexOf(v),v)
  }
  if(!after.trim()||/^\s+(?:for|to|of|für|zum|der|am|des|in|on|vom|from|im)\b/iu.test(after)){
    const prev=cells[i-1];
    if(prev&&!left.trim().includes(':')&&prev[0].trim().length>=4&&!neutral.test(prev[0])&&!pass.test(prev[0])&&!/\b(?:version|release|date|invoice|time|order|price|room|build)\b/i.test(prev[0]))add(prev.index,prev[0]);
  }
 }
 return merge(a);
}
export function fusion(text,base,tokens,policy){
 if(policy==='rules')return anchors(text);
 const spans=[...base,...anchors(text)];
 if(tokens){
   const evidence=signal(text)&&!neutral.test(text);
   for(const hit of decode(tokens,evidence?-2.5:1,true)){
    const touches=spans.some(s=>s.start<hit.end&&s.end>hit.start);
    if(policy==='wide'||touches||evidence)spans.push(hit);
   }
 }
 return merge(spans);
}
