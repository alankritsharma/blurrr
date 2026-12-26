import {lock} from './freeze.mjs';
import {create} from './extension/unpacked/model.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round10/',rows=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:rows('../round7/blind/test'),target:rows('../round7/v3/data/test-round4'),previous:rows('../round9/blind/test'),blind:rows('blind/test')};
const load=f=>JSON.parse(gunzipSync(readFileSync(f)));
const adaptive=load(p+'results/adaptive.gz'),base=load(p+'results/baseline.gz'),prev=load('next/round9/results/noVerifier.gz'),detect=await create(),audit={};
assert.equal(adaptive.lock,lock);
for(const [k,a] of Object.entries(sets)){
 const s=audit[k]={rows:a.length,suggestions:0,wouldExpose:0,cleanRestored:0};
 for(const [i,r] of a.entries()){
  const out=detect.explain(r.text),old=base[k][i].output;
  assert.deepEqual(out.map(({start,end})=>({start,end})),adaptive[k][i].output,k+' '+i);
  if(k!=='blind')assert.deepEqual(old,prev[k==='previous'?'blind':k][i].output);
  for(const g of old)assert(out.some(m=>m.start<=g.start&&m.end>=g.end));
  for(const m of out)if(m.level==='review'){
   s.suggestions++;
   if(r.spans.some(g=>g.start<m.end&&m.start<g.end))s.wouldExpose++;
  }
  if(!r.spans.length&&out.length&&out.every(m=>m.level==='review'))s.cleanRestored++;
 }
 console.log(k,s);
}
const used=new Set([...rows('experts/train'),...rows('experts/dev'),...rows('../round9/spans/.cache/train-pairs'),...['train','dev'].flatMap(k=>['','-round2','-round3','-round4'].flatMap(s=>rows('../round7/v3/data/'+k+s)))].map(r=>r.text));
audit.exactOverlap=sets.blind.filter(r=>used.has(r.text)).length;
writeFileSync(p+'results/shadow.json',JSON.stringify(audit,null,2));
