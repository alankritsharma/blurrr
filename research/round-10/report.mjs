import {models,lock,finalists} from './freeze.mjs';
import {score} from '../round6/common.mjs';
import {critical} from '../round7/fits/data.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round10/',rows=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:rows('../round7/blind/test'),target:rows('../round7/v3/data/test-round4'),previous:rows('../round9/blind/test'),blind:rows('blind/test')};
const load=id=>{const r=JSON.parse(gunzipSync(readFileSync(p+'results/'+id+'.gz')));assert.equal(r.lock,lock);return r};
const receiver=Object.fromEntries(Object.keys(sets).map(k=>[k,load(k+'-receiver')]));
const baseline=load('baseline'),summary=[],failures={},examples=[],families={};
const live=v=>v?{frames:v.length,leaks:v.filter(x=>x.rxCritical>0).length,bad:v.filter(x=>x.black||x.stamp!==32768+x.f).length,releasesP95:v.map(f=>f.release-f.scheduled).filter(Number.isFinite).sort((a,b)=>a-b)[Math.floor(v.length*.95)]??null}:null;
for(const [id,m] of Object.entries(models)){
 const r=load(id),out={id,bytes:m.bytes},replay=existsSync(p+'results/'+id+'-live.gz')?load(id+'-live'):{};
 failures[id]={};
 for(const [key,rows] of Object.entries(sets)){
  const rec=receiver[key],frames=rec.map[id].map(i=>rec.records[i]);
  assert.equal(frames.length,rows.length);
  const a=rows.map((row,i)=>({...row,...r[key][i]})),s=score(a);
  let full=0,regressions=0,recovered=0,blankClean=0;
  const errors=failures[id][key]=[];
  for(const [i,row] of a.entries()){
   if(row.text.split('').every((v,j)=>!v.trim()||row.output.some(o=>o.start<=j&&j<o.end))){full++;if(!row.spans.length)blankClean++}
   const category=!row.spans.length?(row.output.length?'False alarm':'Clean'):row.spans.every(g=>row.output.some(o=>o.start<=g.start&&o.end>=g.end))?(row.spans.every(g=>baseline[key][i].output.some(o=>o.start<=g.start&&o.end>=g.end))?'Covered':'Recovered'):'Missed';
   if(key==='blind'){
    const group=families[row.app+'-'+row.lang]??={};
    const counts=group[id]??={};counts[category]=(counts[category]||0)+1;
    if(id==='adaptive'&&category!=='Clean'&&!examples.some(e=>e.app===row.app&&e.category===category))examples.push({text:row.text,app:row.app,category,spans:row.spans,baseline:baseline[key][i].output,adaptive:row.output});
   }
   for(const g of row.spans.filter(critical)){
    const covers=o=>o.start<=g.start&&o.end>=g.end;
    const was=baseline[key][i].output.some(covers),now=row.output.some(covers);
    if(was&&!now)regressions++;if(!was&&now)recovered++;
    if(!now)errors.push([i,row.app,g.label,+was]);
   }
  }
  const weight=k=>frames.reduce((n,f)=>n+f[k],0);
  out[key]={...s.critical,alarms:s.falseAlarms,clean:s.clean,precision:s.precision,p95:s.p95,p99:a.map(x=>x.ms).sort((a,b)=>a-b)[Math.ceil(a.length*.99)-1],loss:100*(1-weight('rxPublic')/weight('publicInk')),full,blankClean,regressions,recovered,leaks:frames.filter(f=>f.rxCritical>0).length,labels:s.labels,live:live(replay[key])};
 }
 summary.push(out);
}
for(const [k,v] of Object.entries({summary,failures,examples,families}))writeFileSync(p+'results/'+k+'.json',JSON.stringify(v,null,2));
console.table(summary.map(r=>({id:r.id,bytes:r.bytes,main:r.main.covered,target:r.target.covered,prev:r.previous.covered,blind:r.blind.covered,fp:r.blind.alarms,loss:r.blind.loss.toFixed(2),new:r.blind.regressions,live:r.blind.live?.leaks,bad:r.blind.live?.bad})));
