import {launch,read} from '../../chrome/host.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const {page,browser,meta}=await launch(),root='next/round10/temporal/';
try{
 for(const id of process.argv.slice(2)){
  await page.reload();
  const r=await page.evaluate(async({id,m})=>(await import('./next/round10/temporal/lab.mjs')).run(id,m),{id,m:read(root+'policy.json')});
  r.meta=meta;
  writeFileSync(root+id+'.json.gz',gzipSync(JSON.stringify(r)));
  for(const c of Object.values(r.clips))delete c.records;
  delete r.sessions;
  console.log(id,r.totals,r.timing,r.clips,r.mismatch);
  writeFileSync(root+id+'-summary.json',JSON.stringify(r,null,2));
  if(r.mismatch)throw Error('cache mismatch');
 }
}finally{await browser.close()}
