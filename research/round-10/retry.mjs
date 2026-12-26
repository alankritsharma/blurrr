import {launch,read} from '../chrome/host.mjs';
import {lock} from './freeze.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const p='next/round10/',{browser,page,meta}=await launch();
try{
 for(const [id,path] of [['baseline','confirm'],['adaptive','confirm'],['broad','confirm'],['baseline','../round7/blind'],['adaptive','blind']]){
  await page.reload();
  await page.evaluate(async id=>{
   window.detect=id==='broad'?await (await import('./next/round10/extension/challenger/model.mjs')).create():await (await import('./next/round10/models.mjs')).makeDetector(id);
   for(let j=0;j<40;j++)window.detect('Code: 123-456');
  },id);
  const rows=readFileSync(p+path+'/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
  const episodes=read(p+path+'/test-replay.json'),records=[];
  for(let i=0;i<episodes.length;i+=20){
   const sequence=episodes.slice(i,i+20).flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]);
   const used=new Set(sequence);
   const v=await page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),{rows:rows.map((r,j)=>used.has(j)?r:null),sequence,dynamic:true,control:'model'});
   records.push(...v.records);
  }
  const key=path.includes('round7')?'main':path;
  console.log(id,key,records.length,records.filter(x=>x.rxCritical).length,records.filter(x=>x.black||x.stamp!==32768+x.f).length);
  writeFileSync(p+'results/retry-'+id+'-'+key+'.gz',gzipSync(JSON.stringify({lock,meta,records})));
 }
}finally{await browser.close()}
