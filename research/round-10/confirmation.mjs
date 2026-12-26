import {read,digest,launch} from '../chrome/host.mjs';
import {lock} from './freeze.mjs';
import {score} from '../round6/common.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round10/';
assert.equal(digest(p+'broad.mjs'),readFileSync(p+'broad.sha256','utf8').split(' ')[0]);
const data=f=>readFileSync(p+f+'/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const {browser,page,meta}=await launch();
try{
 const summary={};
 for(const id of ['baseline','adaptive','broad']){
  await page.reload();
  await page.evaluate(async id=>{
   window.detect=id==='broad'?await (await import('./next/round10/broad.mjs')).broadDetector():await (await import('./next/round10/models.mjs')).makeDetector(id);
   for(let i=0;i<30;i++)window.detect('Code: 8372-4252');
  },id);
  const a=summary[id]={};
  for(const set of (id==='broad'?['confirm','blind']:['confirm'])){
   const rows=data(set),pred=[],frames=[];
   for(let i=0;i<rows.length;i+=200){
    const chunk=rows.slice(i,i+200);
    const outputs=await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),chunk.map(r=>r.text));
    pred.push(...outputs);
    const v=await page.evaluate(async rows=>(await import('./next/round6/video.mjs')).video({rows,sequence:rows.map((_,j)=>j),control:'model'}),chunk.map((r,j)=>({...r,output:outputs[j].output})));
    assert.ok(v.records.every(x=>x.stamp===32768+x.f));frames.push(...v.records);
   }
   const s=score(rows.map((r,i)=>({...r,...pred[i]})));
   const total=k=>frames.reduce((n,f)=>n+f[k],0);
   a[set]={covered:s.critical.covered,total:s.critical.total,alarms:s.falseAlarms,clean:s.clean,precision:s.precision,p95:s.p95,leaks:frames.filter(f=>f.rxCritical).length,loss:100*(1-total('rxPublic')/total('publicInk'))};
   console.log(id,set,a[set]);
   writeFileSync(p+'results/'+id+'-'+set+'-followup.gz',gzipSync(JSON.stringify({lock,meta,pred,frames})));
  }
 }
 writeFileSync(p+'results/confirmation.json',JSON.stringify(summary,null,2))
}finally{await browser.close()}
