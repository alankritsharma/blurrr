import {models} from './freeze.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {score} from '../round6/common.mjs';
const p='next/round10/',rows=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:rows('../round7/blind/test'),target:rows('../round7/v3/data/test-round4'),previous:rows('../round9/blind/test'),blind:rows('blind/test')};
for(const id of process.argv.length>2?process.argv.slice(2):Object.keys(models)){
 const f=p+'results/'+id+'.gz';if(!existsSync(f))continue;
 const r=JSON.parse(gunzipSync(readFileSync(f)));
 console.log(id,...Object.entries(sets).map(([k,a])=>{
  const s=score(a.map((x,i)=>({...x,...r[k][i]})));return s.critical.covered+'/'+s.falseAlarms+' '+(s.benignMasked*100).toFixed(1)+'%';
 }),r.blind.map(x=>x.ms).sort((a,b)=>a-b)[9499].toFixed(2));
}
