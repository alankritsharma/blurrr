import {lock,models} from './freeze.mjs';
const additive=process.argv.includes('--additive');
const {create}=await import(additive?'./additive/model.mjs':'./unpacked/model.mjs');
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round9/',detector=await create(),load=f=>JSON.parse(gunzipSync(readFileSync(f)));
const run=load(p+'results/'+(additive?'noVerifier':'hybrid1m')+'.gz'),fixed=load(p+'results/fixed.gz'),old=load('next/round8/results/fixed.json.gz');
assert.equal(run.lock,lock);
for(const [k,f] of Object.entries({main:'../round7/blind/test',target:'../round7/v3/data/test-round4',blind:'blind/test'})){
 const rows=readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
 for(const [i,r] of rows.entries()){
  assert.deepEqual(detector(r.text),run[k][i].output,k+' '+i);
  if(k!=='blind')assert.deepEqual(fixed[k][i].output,(k==='main'?old:old.sourceTest).records[i].output);
 }
 console.log(k,rows.length,'packed detector parity');
}
