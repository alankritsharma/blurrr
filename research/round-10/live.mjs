import {read,launch} from '../chrome/host.mjs';
import {lock,finalists} from './freeze.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const p='next/round10/',{browser,page,meta}=await launch();
try{
 for(const id of finalists){
  await page.reload();
  await page.evaluate(async id=>{window.detect=await (await import('./next/round10/models.mjs')).makeDetector(id);for(let i=0;i<30;i++)window.detect('Code: 8372-4252')},id);
  const run={lock,id,meta};
  for(const [k,path] of [['main','../round7/blind'],['previous','../round9/blind'],['blind','blind']]){
   const rows=readFileSync(p+path+'/test.jsonl','utf8').trim().split('\n').map(JSON.parse),episodes=read(p+path+'/test-replay.json');
   const records=run[k]=[];
   for(let j=0;j<episodes.length;j+=20){
    const sequence=episodes.slice(j,j+20).flatMap(x=>[x.clean,x.clean,...Array(x.frames).fill(x.sensitive),x.clean]);
    const used=new Set(sequence);
    const v=await page.evaluate(async opts=>(await import('./next/round6/video.mjs')).video(opts),{rows:rows.map((r,i)=>used.has(i)?r:null),sequence,dynamic:true,control:'model'});
    records.push(...v.records);
   }
   console.log(id,k,records.length,records.filter(x=>x.rxCritical).length,records.filter(x=>x.black||x.stamp!==32768+x.f).length);
  }
  writeFileSync(p+'results/'+id+'-live.gz',gzipSync(JSON.stringify(run)));
 }
}finally{await browser.close()}
