import {describe} from '../../round9/verifier/features.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const seen=new Set(),rows=[];
for(const group of ['train','pairs-train','dev','pairs-dev']){
 const data=JSON.parse(readFileSync('../round9/verifier/.cache/'+group+'.json'));
 for(const {text,spans,p} of data){
  if(seen.has(text))continue;seen.add(text);
  const candidates=[...p];
  for(const m of text.matchAll(/[^\s|:=]{3,48}/gu)){
   if(candidates.length>=8)break;
   if(!p.some(s=>s.start===m.index&&s.end===m.index+m[0].length))candidates.push({start:m.index,end:m.index+m[0].length});
  }
  const fold=group.endsWith('dev')?-1:createHash('sha256').update(text).digest()[0]%5;
  for(const [j,s] of candidates.entries()){
   const {f,locked}=describe(text,s,p.length);
   const y=spans.some(g=>s.start<g.end&&s.end>g.start);
   rows.push([fold,+y,+locked,+(j<p.length),...f]);
  }
 }
}
writeFileSync('.cache/verifier.json',JSON.stringify(rows));console.log(rows.length);
