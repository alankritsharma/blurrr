import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {launch,read} from './host.mjs';

const rows=file=>readFileSync(file,'utf8').trimEnd().split('\n').map(JSON.parse);
const groups=[rows('data/test.jsonl'),rows('../../v3/data/test-round4.jsonl')];
const warm=rows('../../v3/data/dev-round4.jsonl').slice(0,60).map(r=>r.text);
const replay=read('data/test-replay.json').flatMap(p=>[p.clean,p.clean,...Array(p.frames).fill(p.sensitive),p.clean]);
const roster=read('results/freeze.json').all;
const options=process.argv.slice(2);
const chosen=options.filter(a=>!a.startsWith('--'));
const ids=chosen.length?chosen:roster;
assert(ids.every(id=>roster.includes(id)),'Unknown configuration');
const {browser,page,meta}=await launch();
mkdirSync('.cache/replay',{recursive:true});
try{
 for(const id of ids){
  const archive=JSON.parse(gunzipSync(readFileSync('results/'+id+'.json.gz')));
  await page.reload();
  const setupMs=await page.evaluate(async({id,warm})=>{
   const {makeDetector}=await import('./next/round7/models.mjs');
   const start=performance.now();
   window.detect=await makeDetector(id);
   const elapsed=performance.now()-start;
   for(const text of warm)await window.detect(text);
   return elapsed;
  },{id,warm});
  const scores=[];
  for(const [i,set] of groups.entries()){
   const records=[],sample=options.includes('--smoke')?set.slice(0,8):set;
   for(let j=0;j<sample.length;j+=320)
    records.push(...await page.evaluate(async texts=>(await import('./next/chrome/text.mjs')).batch(texts),sample.slice(j,j+320).map(r=>r.text)));
   const expected=i===0?archive.records:archive.sourceTest.records;
   records.forEach((r,j)=>assert.deepEqual(r.output,expected[j].output,id+' '+sample[j].id));
   scores.push(records);
  }
  const clips=[];
  let live;
  if(options.includes('--video')){
   const video=opts=>page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),opts);
   for(let j=0;j<scores[0].length;j+=320){
    const chunk=groups[0].slice(j,Math.min(j+320,scores[0].length)).map((r,k)=>({...r,output:scores[0][j+k].output}));
    clips.push(await video({rows:chunk,sequence:chunk.map((_,k)=>k)}));
   }
   if(!options.includes('--smoke'))live=await video({rows:groups[0].map((r,i)=>replay.includes(i)?r:null),sequence:replay,dynamic:true});
  }
  writeFileSync('.cache/replay/'+id+'.json.gz',gzipSync(JSON.stringify({id,meta,setupMs,scores,clips,live})));
  console.log(id,scores.map(s=>s.length).join(' + '),'matching predictions');
 }
} finally { await browser.close(); }
