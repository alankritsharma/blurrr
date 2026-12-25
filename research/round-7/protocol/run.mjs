import {readFileSync, writeFileSync, existsSync, readdirSync, statSync, renameSync} from 'node:fs';
import {gzipSync, gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {launch,read,digest} from '../chrome/host.mjs';
import {all as old,names as historical,size as priorSize,score} from '../round6/common.mjs';
import {added,arms} from './models.mjs';

const root='next/round7/', dir=root+'results/', all=[...added,...old], lockPath=dir+'freeze.json';
const oldLock='next/round6/results/freeze.json';
const names={...historical,gate7:'R7 fixed detector + refit gate',tree7:'R7 varied tree',byte7:'R7 byte CNN INT8',refit7:'R7 retrained hybrid',anchors7:'R7 structured rules', 'refit-anchors7':'R7 retrained hybrid + rules',fusion7:'R7 hybrid + contextual Mini','fusion-wide7':'R7 hybrid + broad Mini',...Object.fromEntries(arms.map(a=>['mini-'+a,'Mini · '+a+' INT8']))};
const sizes=read(root+'fits/sizes.json');
const mini=a=>statSync(root+'mini/'+a+'.bin').size;
const size=id=>id==='oracle'||id==='anchors7'?0:id.startsWith('mini-')?mini(id.slice(5)):id.startsWith('fusion')?sizes.refit7+mini(read(root+'mini/selection.json').fusionArm):id==='refit-anchors7'?sizes.refit7:sizes[id]??priorSize(id);
const files=['models.mjs','run.mjs','protect.mjs','selected.mjs','selected-files.json','results/development.json','blind/SHA256SUMS',...readdirSync(root+'fits',{recursive:true}).map(f=>'fits/'+f).filter(f=>!f.includes('.cache')&&/\.(?:json|mjs|wasm|bin)$/.test(f)),...readdirSync(root+'mini').filter(f=>/\.(?:mjs|json|wasm|bin)$/.test(f)).map(f=>'mini/'+f),'v3/data/test-round4.jsonl'];
for(const line of readFileSync(root+'blind/SHA256SUMS','utf8').trim().split('\n')){
 const [sha,file]=line.split(/ +/);
 assert.equal(sha,digest(root+'blind/'+file));files.push('blind/'+file);
}
const hashes=Object.fromEntries(files.map(f=>[f,digest(root+f)]));
const baseline=digest(oldLock);
const oldHashes=read(oldLock).hashes;
for(const [f,h] of Object.entries(oldHashes))assert.equal(digest('next/round6/'+f),h,f);
for(const folder of ['vinayak','round3','round4','round5']){
 const p='next/'+folder+'/';
 for(const [f,h] of Object.entries(read(p+'results/freeze.json').hashes))assert.equal(digest(p+f),h,p+f);
}
const chosen=read(dir+'development.json').selected;
assert.ok(added.includes(chosen));
if(process.argv.includes('--freeze')){
 writeFileSync(lockPath,JSON.stringify({created:new Date().toISOString(),all,selected:chosen,baseline,hashes},null,2)+'\n',{flag:'wx'});
 console.log('Frozen',all.length,chosen,digest(lockPath));process.exit(0);
}
const lock=read(lockPath);
assert.deepEqual(lock.hashes,hashes);assert.deepEqual(lock.all,all);assert.equal(lock.baseline,baseline);
const lockId=digest(lockPath);
const fromFile=f=>readFileSync(root+f,'utf8').trim().split('\n').map(JSON.parse);
const rows=fromFile('blind/test.jsonl'),targeted=fromFile('v3/data/test-round4.jsonl');
const warm=fromFile('v3/data/dev-round4.jsonl').slice(0,60).map(r=>r.text);
const replay=read(root+'blind/test-replay.json');
const sequence=replay.flatMap(p=>[p.clean,p.clean,...Array(p.frames).fill(p.sensitive),p.clean]);
const small=rows.map((r,i)=>sequence.includes(i)?r:null);
const {browser,page,meta}=await launch();
console.log(meta,rows.length,targeted.length,sequence.length);
const save=(path,data)=>{
 writeFileSync(path+'.part',gzipSync(JSON.stringify(data),{level:3}));
 renameSync(path+'.part',path);
};
const text=async rows=>{
 const records=[];
 for(let i=0;i<rows.length;i+=320)records.push(...await page.evaluate(async data=>
  (await import('./next/chrome/text.mjs')).batch(data),rows.slice(i,i+320).map(r=>r.text)));
 return records;
};
const video=opts=>page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),opts);
try{
 for(const id of ['oracle',chosen,...all.filter(k=>k!==chosen)]){
  const filename=dir+id+'.json.gz';
  if(existsSync(filename)){
   assert.equal(JSON.parse(gunzipSync(readFileSync(filename))).lock,lockId);continue;
  }
  const oracle=id==='oracle', control=oracle?'oracle':'model';
  await page.reload();
  const setupMs=oracle?0:await page.evaluate(async({id,warm})=>{
   const {makeDetector}=await import('./next/round7/models.mjs');
   const start=performance.now();
   window.detect=await makeDetector(id);
   const elapsed=performance.now()-start;
   for(const t of warm)await window.detect(t);
   return elapsed;
  },{id,warm});
  const run={id,name:names[id]??'Perfect labels',meta,started:new Date().toISOString(),bytes:size(id),setupMs,lock:lockId};
  const textfile=dir+id+'-text.json.gz';
  if(!oracle){
   if(existsSync(textfile)){
    const checkpoint=JSON.parse(gunzipSync(readFileSync(textfile)));
    assert.equal(checkpoint.lock,lockId);
    Object.assign(run,checkpoint);
   }else{
    run.records=await text(rows);
    run.stats=score(rows.map((r,i)=>({...r,...run.records[i]})));
    const records=await text(targeted);
    run.sourceTest={records,stats:score(targeted.map((r,i)=>({...r,...records[i]})))};
    save(textfile,run);
   }
   console.log(id,run.stats.critical,run.stats.falseAlarms,run.stats.p95);
  }
  run.bulk=[];
  for(let i=0;i<rows.length;i+=320){
   const chunk=rows.slice(i,i+320).map((r,j)=>({...r,output:run.records?.[i+j]?.output}));
   const clip=await video({rows:chunk,sequence:chunk.map((_,j)=>j),control});
   for(const f of clip.records)f.i+=i;
   run.bulk.push(clip);
  }
  run.live=await video({rows:small,sequence,dynamic:true,control});
  run.finished=new Date().toISOString();
  save(filename,run);
  console.log(id,'decoded',run.bulk.flatMap(b=>b.records).filter(r=>r.rxCritical).length,'black or missing',run.live.records.filter(r=>r.black||r.stamp!==32768+r.f).length);
 }
}finally{await browser.close()}
