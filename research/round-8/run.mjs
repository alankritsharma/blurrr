import {readFileSync,writeFileSync,statSync,renameSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {launch,read,digest} from '../chrome/host.mjs';
import {score} from '../round6/common.mjs';
const root='next/round7/',dir='next/round8/results/',all=process.argv.slice(2);
const size=id=>299772+(id.startsWith('w')?statSync('next/round8/mini/'+id+'.bin').size:0);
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
 for(const id of all){
  const filename=dir+id+".json.gz";
  const oracle=id==='oracle', control=oracle?'oracle':'model';
  await page.reload();
  const setupMs=oracle?0:await page.evaluate(async({id,warm})=>{
   const {makeDetector}=await import('./next/round8/models.mjs');
   const start=performance.now();
   window.detect=await makeDetector(id);
   const elapsed=performance.now()-start;
   for(const t of warm)await window.detect(t);
   return elapsed;
  },{id,warm});
  const run={id,name:id,meta,started:new Date().toISOString(),bytes:size(id),setupMs,hashes:Object.fromEntries(['next/round8/models.mjs',root+'blind/test.jsonl',root+'v3/data/test-round4.jsonl',...(id.startsWith('w')?['bin','wasm'].map(x=>'next/round8/mini/'+id+'.'+x):[])].map(p=>[p,digest(p)]))};
  const textfile=dir+id+'-text.json.gz';
  if(!oracle){
   {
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
