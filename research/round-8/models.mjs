import {makeDetector as previous} from '../round7/models.mjs';
import {fusion} from '../round7/protect.mjs';
import {merge} from '../tree/parser.mjs';
export function wrapped(text){
 const lines=[...text.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/gu)],out=[];
 for(const [i,m] of lines.entries()){
  if(!/\b(?:recovery|seed|mnemonic|backup|restore)\s+(?:words?|phrases?|list|codes?)\b|wiederherstellungs(?:wörter|phrase)|sicherungswörter/iu.test(m[0])||/example|sample|demo|placeholder|beispiel|policy|training|practice|übun|not a|keine/iu.test(m[0]))continue;
  for(const d of [-1,1]){
   let count=0,start=Infinity,end=0,n=0;
   for(let j=i+d;lines[j]&&n<8;j+=d){
    const row=lines[j][0],v=row.trim();
    if(!/^\p{L}+(?:[ \t·]+\p{L}+){0,11}$/u.test(v)||/\b(?:example|demo|sample|beispiel|recovery|phrase|wallet|words|wörter)\b/iu.test(v))break;
    const pos=lines[j].index+row.indexOf(v);
    start=Math.min(start,pos);end=Math.max(end,pos+v.length);
    count+=v.split(/[ \t·]+/).length;n++;
    if(n>=2&&count>=12)out.push({start,end});
    if(count>=24)break;
   }
  }
 }
 return out;
}
export async function makeDetector(id){
 if(id==='original')return previous('refit-anchors7');
 if(id==='fixed'){
  const base=await previous('refit-anchors7');
  return t=>merge([...base(t),...wrapped(t)]);
 }
 const raw=await previous('refit7');
 const model=await (await import('./mini/infer.mjs')).scorer(id);
 return t=>fusion(t,[...raw(t),...wrapped(t)],model(t),'context');
}
