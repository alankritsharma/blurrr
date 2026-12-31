import {create} from '../round7/selected.mjs';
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
 if(id!=='fixed')throw Error(id);
 const raw=await create();
 return t=>merge([...raw(t),...wrapped(t)]);
}