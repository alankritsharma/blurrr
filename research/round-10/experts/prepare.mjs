import {propose} from './index.mjs';
import fs from 'node:fs';
fs.mkdirSync('.cache',{recursive:true});
const rows=f=>fs.readFileSync(f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const dest={},stats={};
for(const kind of ['password','otp']){
 dest[kind]=fs.openSync('.cache/'+kind+'.bin','w');stats[kind]={positives:0,total:0,width:0};
}
const train=rows('train'),dev=rows('dev'),seen=new Set(dev.map(r=>r.text));
if(new Set(train.map(r=>r.text)).size!==100000||train.some(r=>seen.has(r.text)))throw Error('overlap');
for(const [i,r] of [...train,...dev].entries()){
 if(r.spans.length){
 const s=r.spans[0],arr=i>=train.length?dev:train;
 if(!arr[i%train.length+1].text.includes(r.text.slice(s.start,s.end)))throw Error('pair');
 }
}
for(const batch of [train,...['','-round2','-round3','-round4'].map(s=>rows('../../round7/v3/data/train'+s))]){
 for(const r of batch){
  if(seen.has(r.text))continue;
  for(const p of propose(r.text)){
   const exact=r.spans.some(s=>s.start===p.start&&s.end===p.end);
   const privateOverlap=r.spans.some(s=>s.start<p.end&&s.end>p.start);
   const w=exact?4:privateOverlap?2:p.rule?4:1;
   const data=new Float32Array([+exact,w,...p.f]);
   fs.writeSync(dest[p.kind],data);const s=stats[p.kind];s.positives+=+exact;s.total++;s.width=data.length;
  }
 }
 console.log(batch.length,stats);
}
fs.writeFileSync('.cache/shape.json',JSON.stringify(stats));
