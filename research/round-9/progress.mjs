import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {score} from '../round6/common.mjs';
import {models} from './freeze.mjs';
const p='next/round9/',data=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:data('../round7/blind/test'),target:data('../round7/v3/data/test-round4'),blind:data('blind/test')};
for(const id of Object.keys(models)){
 const f=p+'results/'+id+'.gz';if(!existsSync(f))continue;
 const r=JSON.parse(gunzipSync(readFileSync(f)));
 console.log(id,...Object.entries(sets).map(([k,a])=>{
  const s=score(a.map((x,i)=>({...x,...r[k][i]})));return s.critical.covered+'/'+s.falseAlarms+' '+(s.benignMasked*100).toFixed(1)+'%';
 }),r.live?.records.filter(x=>x.rxCritical).length);
}
