import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {scorer} from './mini/infer.mjs';
import {score} from '../round6/common.mjs';
import {digest} from '../chrome/host.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const runs=Object.fromEntries(['fixed','w48','w128','w192'].map(k=>[k,JSON.parse(gunzipSync(read('results/'+k+'.json.gz')))]));
for(const r of Object.values(runs))for(const [p,h] of Object.entries(r.hashes))assert.equal(digest(p),h);
const src=read('../round7/protect.mjs').toString().replace(/from '(.+?)'/g,(_,p)=>"from '"+new URL('../round7/'+p,import.meta.url).href+"'").replace('policy){','policy,cut=-2.5,edges=true){').replace('evidence?-2.5:1,true','evidence?cut:1,edges');
const {fusion}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const hit=(a,i)=>a.some(s=>s.start<=i&&i<s.end);
for(const [key,file] of [['main','blind/test'],['target','v3/data/test-round4']]){
 const rows=read('../round7/'+file+'.jsonl').toString().trim().split('\n').map(JSON.parse);
 const rec=id=>(key==='main'?runs[id]:runs[id].sourceTest).records;
 const base=rec('fixed');
 for(const id of ['w48','w128','w192']){
  const infer=await scorer(id),tokens=rows.map(r=>infer(r.text));
  for(const [cut,edges] of [[-2.5,true],[-2.5,false],[0,true]]){
   let full=0,expanded=0,added=0,privateAdded=0,example;
   const predictions=rows.map((r,i)=>{
    const b=base[i].output,output=fusion(r.text,b,tokens[i],'context',cut,edges);
    if(cut===-2.5&&edges)assert.deepEqual(output,rec(id)[i].output);
    let delta=0,visible=0;
    for(let j=0;j<r.text.length;j++){
     if(hit(b,j))assert(hit(output,j));
     if(/\s/.test(r.text[j]))continue;
     if(!hit(output,j))visible++;
     else if(!hit(b,j)){delta++;if(hit(r.spans,j))privateAdded++;else added++}
    }
    if(delta)expanded++;
    if(delta&&!visible){full++;if(!example&&r.spans.length)example=[r.text,b,output]}
    return {...r,output,ms:0};
   });
   const s=score(predictions);
   console.log(key,id,cut,edges,'covered',s.critical.covered,'alarms',s.falseAlarms,'expanded',expanded,'newly fully masked',full,'extra public/private chars',added,privateAdded);
   if(id==='w192'&&edges&&cut<0)console.log(example);
  }
 }
}
