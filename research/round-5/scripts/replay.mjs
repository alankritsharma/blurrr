import {launch,read} from './host.mjs';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const rows=s=>s.trimEnd().split('\n').map(JSON.parse);
const data=rows(readFileSync('data/test.jsonl','utf8'));
const warm=rows(gunzipSync(readFileSync('history/round3/data/dev.jsonl.gz')).toString()).slice(0,60).map(r=>r.text);
const replay=read('data/test-replay.json').flatMap(p=>[p.clean,p.clean,...Array(p.frames).fill(p.sensitive),p.clean]);
const opt=process.argv.slice(2),ids=opt.filter(a=>!a.startsWith('--'));
const roster=read('results/freeze.json').all;
const output='.cache/replay/';
mkdirSync(output,{recursive:true});
const {browser,page,meta}=await launch();
try{
 for(const id of ids.length?ids:roster){
   assert(roster.includes(id));await page.reload();
   const setupMs=await page.evaluate(async({id,warm})=>{
     const {makeDetector}=await import('./next/round5/models.mjs');
     const start=performance.now();window.detect=await makeDetector(id);const ms=performance.now()-start;
     for(const text of warm)await window.detect(text);return ms;
   },{id,warm});
   const records=[],bulk=[];
   const sample=opt.includes('--smoke')?data.slice(0,8):data;
   for(let j=0;j<sample.length;j+=400)records.push(...await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),sample.slice(j,j+400).map(r=>r.text)));
   const old=JSON.parse(gunzipSync(readFileSync('results/'+id+'.json.gz'))).records;
   const changes=records.flatMap((r,i)=>JSON.stringify(r.output)===JSON.stringify(old[i].output)?[]:[i]);
   const video=opts=>page.evaluate(async opts=>(await import('./next/round3/video.mjs')).video(opts),opts);
   let live;
   if(!opt.includes('--text')){
     for(let j=0;j<sample.length;j+=400){
       const chunk=sample.slice(j,j+400).map((r,k)=>({text:r.text,spans:r.spans,output:records[j+k].output}));
       const clip=await video({rows:chunk,sequence:chunk.map((_,k)=>k)});
       for(const r of clip.records)r.i+=j;
       bulk.push(clip);
     }
     if(!opt.includes('--smoke'))live=await video({rows:data.map((r,i)=>replay.includes(i)?r:null),sequence:replay,dynamic:true});
   }
   writeFileSync(output+id+'.json.gz',gzipSync(JSON.stringify({id,meta,setupMs,records,bulk,live,changes})));
   console.log(id,records.length,'rows',changes.length,'different outputs');
   if(changes.length)process.exitCode=1;
 }
}finally{await browser.close()}
