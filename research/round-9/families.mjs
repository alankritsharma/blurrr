import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {rows} from '../round7/fits/data.mjs';
import {lock} from './freeze.mjs';
import assert from 'node:assert/strict';
const p='next/round9/',lines=file=>readFileSync(p+file,'utf8').trim().split('\n').map(JSON.parse);
const test=lines('blind/test.jsonl'),known=new Set([...rows('train'),...rows('dev'),...lines('spans/.cache/train-pairs.jsonl'),...JSON.parse(readFileSync(p+'verifier/.cache/pairs-train.json'))].map(r=>r.text));
console.log('Exact text collisions with v3 train/dev and new training pairs',test.filter(r=>known.has(r.text)).length);
const table={};
for(const id of ['fixed','hybrid1m','noVerifier','tiny','legacy48','medium','span']){
 const run=JSON.parse(gunzipSync(readFileSync(p+'results/'+id+'.gz')));assert.equal(run.lock,lock);
 for(const [i,r] of test.entries()){
  const family=table[r.app]??={label:'',private:0,public:0};
  const s=family[id]??={miss:0,alarms:0},out=run.blind[i].output;
  if(r.spans.length){
   if(id==='fixed'){family.private++;family.label=r.spans[0].label}
   if(!r.spans.every(g=>out.some(o=>o.start<=g.start&&o.end>=g.end)))s.miss++;
  }else{
   if(id==='fixed')family.public++;
   if(out.length)s.alarms++;
  }
 }
}
writeFileSync(p+'results/families.json',JSON.stringify(table,null,2));
for(const [k,v] of Object.entries(table))if(v.fixed.miss||v.hybrid1m.miss||v.fixed.alarms!==v.hybrid1m.alarms)console.log(k,v.label,v.fixed,v.hybrid1m);
