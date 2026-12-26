import {lock} from './freeze.mjs';
import {launch,read} from '../chrome/host.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const p='next/round9/',data=f=>readFileSync(p+f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const warm=data('../round7/v3/data/dev-round4').slice(0,60).map(r=>r.text);
const {browser,page,meta}=await launch();
try{
 for(const id of ['noContextGate','large','xl','tiny']){
  await page.reload();
  await page.evaluate(async({id,warm})=>{
   window.detect=await (await import('./next/round9/models.mjs')).makeDetector(id);
   for(const t of warm)await window.detect(t);
  },{id,warm});
  const run={id,lock,meta,posthoc:true};
  for(const [k,path] of [['live','blind/'],['oldLive','../round7/blind/']]){
   const sequence=read(p+path+'test-replay.json').flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]);
   run[k]=await page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),{rows:data(path+'test'),sequence,dynamic:true,control:'model'});
   console.log(id,k,run[k].records.filter(f=>f.rxCritical).length,run[k].records.filter(f=>f.black||f.stamp!==32768+f.f).length);
  }
  writeFileSync(p+'results/'+id+'-post.gz',gzipSync(JSON.stringify(run)));
 }
}finally{await browser.close()}
