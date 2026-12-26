import {models,lock} from './freeze.mjs';
import {score} from '../round6/common.mjs';
import {critical} from '../round7/fits/data.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round9/',data=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:data('../round7/blind/test'),target:data('../round7/v3/data/test-round4'),blind:data('blind/test')};
const load=id=>{const r=JSON.parse(gunzipSync(readFileSync(p+'results/'+id+'.gz')));assert.equal(r.lock,lock);return r};
const receiver=Object.fromEntries(Object.keys(sets).map(k=>[k,load(k+'-receiver')]));
const baseline=load('fixed'),summary=[],failures={};
const live=v=>v?{frames:v.records.length,leaks:v.records.filter(x=>x.rxCritical>0).length,bad:v.records.filter(x=>x.black||x.stamp!==32768+x.f).length}:null;
for(const [id,m] of Object.entries(models)){
 const r=load(id),out={id,bytes:m.bytes,live:live(r.live),oldLive:live(r.oldLive),activation:r.routing?r.routing.routed/r.routing.calls:id==='legacy48'?1:0};
 if(existsSync(p+'results/'+id+'-post.gz')){
  const trial=load(id+'-post');
  out.followup={live:live(trial.live),oldLive:live(trial.oldLive)};
  if(!out.live){out.live=out.followup.live;out.oldLive=out.followup.oldLive}
 }
 failures[id]={};
 for(const [key,rows] of Object.entries(sets)){
  const rec=receiver[key],frames=rec.map[id].map(i=>rec.records[i]);
  assert.equal(frames.length,rows.length);
  const a=rows.map((row,i)=>({...row,...r[key][i]})),s=score(a);
  let full=0,regressions=0,recovered=0,blankClean=0;
  const errors=failures[id][key]=[];
  for(const [i,row] of a.entries()){
   if(row.text.split('').every((v,j)=>!v.trim()||row.output.some(o=>o.start<=j&&j<o.end))){full++;if(!row.spans.length)blankClean++}
   for(const g of row.spans.filter(critical)){
    const covers=o=>o.start<=g.start&&o.end>=g.end;
    const was=baseline[key][i].output.some(covers),now=row.output.some(covers);
    if(was&&!now)regressions++;if(!was&&now)recovered++;
    if(!now)errors.push([i,row.app,g.label,+was]);
   }
  }
  const weight=k=>frames.reduce((n,f)=>n+f[k],0);
  out[key]={...s.critical,alarms:s.falseAlarms,clean:s.clean,precision:s.precision,p95:s.p95,loss:100*(1-weight('rxPublic')/weight('publicInk')),full,blankClean,regressions,recovered,leaks:frames.filter(f=>f.rxCritical>0).length,labels:s.labels};
 }
 summary.push(out);
}
for(const [k,v] of Object.entries({summary,failures}))writeFileSync(p+'results/'+k+'.json',JSON.stringify(v,null,2));
console.table(summary.map(r=>({id:r.id,bytes:r.bytes,main:r.main.covered,target:r.target.covered,blind:r.blind.covered,fp:r.blind.alarms,loss:r.blind.loss.toFixed(2),new:r.blind.regressions,live:r.live?.leaks,bad:r.live?.bad})));
