import {launch} from '../../chrome/host.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const {page,browser,meta}=await launch();
try{
 for(const id of process.argv.slice(2)){
  if(!/^[a-z0-9-]+$/i.test(id))throw Error('Invalid candidate');
  const result=await page.evaluate(async id=>(await import('./next/round9/dom/lab.mjs')).run(id),id);
  const report={id,meta,...result};
  const brief=Object.fromEntries(Object.entries(result.modes).map(([m,{summary,bySource,replay,unpaced}])=>[m,{summary,bySource,replay,unpaced}]));
  console.log(id,JSON.stringify(brief));
  if(Object.values(brief).some(m=>m.summary.missing||m.unpaced.missing))throw Error('Incomplete unpaced receiver');
  if(Object.values(brief).some(m=>m.replay.missing))console.warn('Paced replay had unavailable frames. Exclude from safety comparison.');
  writeFileSync('next/round9/dom/'+id+'.json.gz',gzipSync(JSON.stringify(report)));
  writeFileSync('next/round9/dom/'+id+'-summary.json',JSON.stringify(brief,null,2));
 }
}finally{await browser.close()}
