import {launch,read} from '../chrome/host.mjs';
import {lock} from './freeze.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round10/',rows=readFileSync(p+'confirm/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const {browser,page,meta}=await launch();
try{
 const results={};
 for(const id of ['baseline','adaptive','broad']){
  await page.reload();
  await page.evaluate(async id=>{
   window.detect=id==='broad'?await (await import('./next/round10/extension/challenger/model.mjs')).create():id==='adaptive'?await (await import('./next/round10/extension/unpacked/model.mjs')).create():await (await import('./next/round10/models.mjs')).makeDetector(id);
   for(let j=0;j<40;j++)window.detect('Code: 123-456');
  },id);
  const gold=JSON.parse(gunzipSync(readFileSync(p+'results/'+id+'-confirm-followup.gz'))).pred;
  const times=[];
  for(let i=0;i<rows.length;i+=200){
   const rec=await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),rows.slice(i,i+200).map(r=>r.text));
   rec.forEach((v,j)=>{assert.deepEqual(v.output,gold[i+j].output);times.push(v.ms)});
  }
  times.sort((a,b)=>a-b);
  const sequence=read(p+'confirm/test-replay.json').flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]);
  const v=await page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),{rows,sequence,dynamic:true,control:'model'});
  results[id]={p95:times[1899],p99:times[1979],frames:v.records.length,leaks:v.records.filter(x=>x.rxCritical).length,bad:v.records.filter(x=>x.black||x.stamp!==32768+x.f).length};
  writeFileSync(p+'results/timing-'+id+'.gz',gzipSync(JSON.stringify({lock,meta,times,v})));
  console.log(id,results[id]);
 }
 writeFileSync(p+'results/recheck.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
