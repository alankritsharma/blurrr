import {models,lock,finalists} from './freeze.mjs';
import {launch,read} from '../chrome/host.mjs';
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const p='next/round9/',data=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const sets={main:data('../round7/blind/test'),target:data('../round7/v3/data/test-round4'),blind:data('blind/test')};
const warm=data('../round7/v3/data/dev-round4').slice(0,60).map(r=>r.text);
const seq=read(p+'blind/test-replay.json').flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]);
const save=(f,r)=>{writeFileSync(f+'.part',gzipSync(JSON.stringify(r),{level:2}));renameSync(f+'.part',f)};
const load=f=>JSON.parse(gunzipSync(readFileSync(f)));
const {browser,page,meta}=await launch();
const video=opts=>page.evaluate(async opts=>(await import(opts.tall?'./next/round9/tall-video.mjs':'./next/round6/video.mjs')).video(opts),opts);
const ids=[...new Set([...finalists,...Object.keys(models)])];
try{
 for(const id of ids){
  const f=p+'results/'+id+'.gz';
  if(existsSync(f)){assert.equal(load(f).lock,lock);continue}
  await page.reload();
  const setup=await page.evaluate(async({id,warm})=>{
   const {makeDetector}=await import('./next/round9/models.mjs'),t=performance.now();
   window.detect=await makeDetector(id);const ms=performance.now()-t;
   for(const text of warm)await window.detect(text);
   if(window.detect.stats)for(const k of Object.keys(window.detect.stats))window.detect.stats[k]=0;
   return ms;
  },{id,warm});
  const run={lock,meta,id,setup};
  for(const [key,rows] of Object.entries(sets)){
   const records=run[key]=[];
   for(let i=0;i<rows.length;i+=320)records.push(...await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),rows.slice(i,i+320).map(r=>r.text)));
  }
  run.routing=await page.evaluate(()=>window.detect.stats||null);
  if(finalists.includes(id)){
   run.live=await video({rows:sets.blind.map((r,i)=>seq.includes(i)?r:null),sequence:seq,dynamic:true,control:'model'});
   run.oldLive=await video({rows:sets.main,sequence:read(p+'../round7/blind/test-replay.json').flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]),dynamic:true,control:'model'});
  }
  save(f,run);console.log(new Date().toISOString(),id,run.routing?.routed,run.live?.records.filter(x=>x.black||x.stamp!==32768+x.f).length);
 }
 // Reuse a static measurement only for identical input, labels and mask geometry.
 // All configurations see the same encoded pixels for a given masking decision.
 const runs=ids.map(id=>load(p+'results/'+id+'.gz'));
 for(const [key,rows] of Object.entries(sets)){
  const unique=[],map=Object.fromEntries(ids.map(id=>[id,[]]));
  for(const [i,row] of rows.entries()){
   const seen=new Map();
   for(const r of runs){
    const output=r[key][i].output,hash=JSON.stringify(output.map(s=>[s.start,s.end]));
    if(!seen.has(hash)){seen.set(hash,unique.length);unique.push({...row,output})}
    map[r.id].push(seen.get(hash));
   }
  }
  console.log(key,unique.length,'unique frames');
  const records=[];
  for(let i=0;i<unique.length;i+=320){
   const f=p+'results/'+key+(key==='target'?'-tall-':'-')+i+'.vp8.gz',chunk=unique.slice(i,i+320);
   const v=existsSync(f)?load(f):{lock,...await video({tall:key==="target",rows:chunk,sequence:chunk.map((_,j)=>j),control:'model'})};
   assert.equal(v.lock,lock);assert.equal(v.records.length,chunk.length);
   assert.ok(v.records.every(x=>x.stamp===32768+x.f&&Number.isFinite(x.rxCritical)));
   save(f,v);records.push(...v.records);
  }
  save(p+'results/'+key+'-receiver.gz',{map,records,lock});
 }
}finally{await browser.close()}
