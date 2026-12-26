import {stress} from './stress.mjs';
import {launch} from '../chrome/host.mjs';
import {writeFileSync} from 'node:fs';
const {browser,page}=await launch();
try{
 for(const id of process.argv.slice(2)){
  const records=await page.evaluate(async({id,rows})=>{
   const detect=await (await import('./next/round8/models.mjs')).makeDetector(id);
   for(const r of rows)r.output=await detect(r.text);
   const v=await (await import('./next/round6/video.mjs')).video({rows,sequence:rows.map((_,i)=>i)});
   return v.records.map((r,i)=>({...r,...rows[i]}));
  },{id,rows:stress});
  writeFileSync('next/round8/results/'+id+'-stress.json',JSON.stringify(records));
 }
}finally{await browser.close()}
