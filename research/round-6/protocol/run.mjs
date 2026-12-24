import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {launch,read,digest} from '../chrome/host.mjs';
import {verify} from '../freeze.mjs';
import {root,dir,all,names,size,load,file,saved,seq,score,pr} from './common.mjs';
import {added} from './models.mjs';
import assert from 'node:assert/strict';
verify();
const prior=read('next/vinayak/results/freeze.json');
for(const [f,h] of Object.entries(prior.hashes))assert.equal(digest('next/vinayak/'+f),h);
const opened=read('next/round3/results/freeze.json');
assert.equal(opened.old,digest('next/vinayak/results/freeze.json'));
for(const [f,h] of Object.entries(opened.hashes))assert.equal(digest('next/round3/'+f),h);
const fourth=read('next/round4/results/freeze.json');
assert.equal(fourth.old,digest('next/round3/results/freeze.json'));
for(const [f,h] of Object.entries(fourth.hashes))assert.equal(digest('next/round4/'+f),h);
const fifth=read('next/round5/results/freeze.json');
assert.equal(fifth.old,digest('next/round4/results/freeze.json'));
for(const [f,h] of Object.entries(fifth.hashes))assert.equal(digest('next/round5/'+f),h);
const first=process.argv[2]==='dev';
assert(first||process.argv[2]==='test');
mkdirSync(dir,{recursive:true});
const lock=dir+'freeze.json';
const fixed=['infer.mjs','features.mjs','dev.mjs','train.py','control.json','plus.json','video.mjs','audit.json','PIN',...['train','dev','test'].map(s=>'pr/v3/data/'+s+'-round3.jsonl'),'models.mjs','common.mjs','run.mjs','data/SHA256SUMS'];
for(const item of readFileSync(root+'data/SHA256SUMS','utf8').trim().split('\n')){
 const [sha,f]=item.split(/ +/);
 assert.equal(sha,digest(root+'data/'+f));fixed.push('data/'+f);
}
const hashes=Object.fromEntries(fixed.map(f=>[f,digest(root+f)]));
const old=digest('next/round5/results/freeze.json');
if(first)assert(!existsSync(lock));else{
 const report=read(lock);
 assert.deepEqual(report.hashes,hashes);assert.deepEqual(report.all,all);assert.equal(report.old,old);
}
const split=first?'dev':'test',rows=load(split),sequence=seq(split);
const warm=(await import('../round3/common.mjs')).load('dev').slice(0,60).map(r=>r.text);
const {browser,page,meta}=await launch();
const development=[];
console.log(meta.chrome,meta.cpu,split,rows.length);
function save(id,d){
 const path=file(id);
 writeFileSync(path+'.part',gzipSync(JSON.stringify(d),{level:3}));
 renameSync(path+'.part',path);
}
try{
 for(const id of (first?added:['oracle',...all])){
   const isOracle=id==='oracle',name=names[id]??'Perfect labels';
   if(!first&&existsSync(file(id))){
     assert.equal(saved(id).lock,digest(lock));continue;
   }
   await page.reload();
   const setupMs=isOracle?0:await page.evaluate(async({id,warm})=>{
      const {makeDetector}=await import('./next/round6/models.mjs');
      const t=performance.now();window.detect=await makeDetector(id);
      const ms=performance.now()-t;
      for(const s of warm)await window.detect(s);
      return ms;
   },{id,warm});
   const key=first?'dev-'+id:id+'-text';
   let run;
   if(!first&&existsSync(file(key))){
     run=saved(key);assert.equal(run.lock,digest(lock));
   }else{
     const records=[];
     if(!isOracle)for(let i=0;i<rows.length;i+=400){
       const result=await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),rows.slice(i,i+400).map(r=>r.text));
       records.push(...result);
     }
     const stats=isOracle?null:score(rows.map((r,j)=>({...r,...records[j]})));
     run={id,name,meta,started:new Date().toISOString(),bytes:size(id),setupMs,records,stats,lock:first?null:digest(lock)};
     save(key,run);
     console.log(run.started,id,stats?.target.covered,stats?.critical.covered,stats?.falseAlarms,stats?.p95.toFixed(3));
   }
   if(first){development.push({id,stats:run.stats,digest:digest(file(key))});continue}
   if(!isOracle){
     const rows5=pr('test'),records=[];
     for(let j=0;j<rows5.length;j+=200)records.push(...await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),rows5.slice(j,j+200).map(r=>r.text)));
     run.sourceTest={records,stats:score(rows5.map((r,j)=>({...r,...records[j]})))};
   }
   const video=opts=>page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),opts);
   const control=isOracle?'oracle':'model';
   run.bulk=[];
   for(let j=0;j<rows.length;j+=400){
     const chunk=rows.slice(j,j+400).map((r,k)=>({text:r.text,spans:r.spans,output:run.records[j+k]?.output}));
     const clip=await video({rows:chunk,sequence:chunk.map((_,k)=>k),control});
     for(const r of clip.records)r.i+=j;
     run.bulk.push(clip);
   }
   const small=rows.map((r,i)=>sequence.includes(i)?r:null);
   run.live=await video({rows:small,sequence,dynamic:true,control});
   run.finished=new Date().toISOString();
   save(id,run);
   console.log(id,'decoded',run.bulk.flatMap(b=>b.records).filter(r=>r.rxTarget).length,'black/skip',run.live.records.filter(r=>r.black).length);
 }
 if(first){
   const selected=development.filter(d=>['plus6','recall6'].includes(d.id)).sort((a,b)=>
    b.stats.critical.covered-a.stats.critical.covered||b.stats.target.covered-a.stats.target.covered||
    a.stats.falseAlarms-b.stats.falseAlarms||a.stats.benignMasked-b.stats.benignMasked||a.stats.p95-b.stats.p95)[0].id;
   writeFileSync(lock,JSON.stringify({created:new Date().toISOString(),all,selected,hashes,old,development,
    goal:'Maximize all complete credentials, then password and OTP spans, minimize clean alarms, benign loss and text p95. Choose between PR5 selective and recall. Control differs from selective only in fitted gate.'},null,2)+'\n',{flag:'wx'});
   console.log('Selected',selected);
 }
}finally{await browser.close()}
