import fs from 'node:fs';
import assert from 'node:assert/strict';
import {probability,create} from './index.mjs';
import {describe} from './features.mjs';
const read=p=>JSON.parse(fs.readFileSync(p+'.json'));
const stats={};
for(const kind of ['lr','tree','nn']){
 const verify=await create(kind),m=read(kind);
 let i=0,maxDelta=0;
 const ref=fs.readFileSync('.cache/'+kind+'-ref.bin');
 const out=stats[kind]={cut:m.cut};
 for(const split of ['dev','pairs-dev']){
  const rows=read('.cache/'+split);
  let removed=0,falseBefore=0,falseAfter=0,correctRemoved=0,regions=0,publicRegions=0,charactersRestored=0;
  for(const {text,spans,p} of rows){
   const keep=verify(text,p);
   if(!spans.length&&p.length)falseBefore++;
   if(!spans.length&&keep.length)falseAfter++;
   for(const s of p){
    const y=spans.some(g=>s.start<g.end&&s.end>g.start);
    const {f}=describe(text,s,p.length);
    maxDelta=Math.max(maxDelta,Math.abs(probability(m,f)-ref.readDoubleLE(8*i++)));
    regions++;publicRegions+=+!y;
    if(!keep.includes(s)){
     removed++;correctRemoved+=+y;
     if(!y)charactersRestored+=text.slice(s.start,s.end).replace(/\s/g,'').length;
    }
   }
  }
  assert.equal(correctRemoved,0);
  out[split]={rows:rows.length,regions,publicRegions,removed,correctRemoved,falseBefore,falseAfter,charactersRestored};
 }
 assert.equal(ref.length,8*i);assert.ok(maxDelta<1e-10);
 out.maxAbsError=maxDelta;
}
console.log(stats);fs.writeFileSync('calibration.json',JSON.stringify(stats,null,2)+'\n');
