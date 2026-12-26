import {launch} from '../../chrome/host.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const {page,browser,meta}=await launch();
try{
 for(const id of process.argv.slice(2)){
  if(!/^[a-z0-9_-]+$/i.test(id))throw Error('Invalid candidate');
  await page.reload();
  const result=await page.evaluate(async id=>(await import('./next/round10/browser/lab.mjs')).run(id),id);
  const report={id,meta,...result};
  const brief=Object.fromEntries(Object.entries(result.modes).map(([m,{live,...rest}])=>[m,rest]));
  if(Object.values(brief).some(m=>m.summary.missing||m.unpaced.missing))throw Error('Incomplete unpaced receiver');
  if(Object.values(brief).some(m=>m.replay.missing))console.warn('Paced replay had unavailable frames. Exclude from safety comparison.');
  writeFileSync('next/round10/browser/'+id+'.json.gz',gzipSync(JSON.stringify(report)));
  writeFileSync('next/round10/browser/'+id+'-summary.json',JSON.stringify(brief,null,2));
  console.log(id);console.table(Object.fromEntries(Object.entries(brief).map(([m,d])=>[m,{...d.summary,unpaced:d.unpaced.leaks,live:d.replay.leaks,bad:d.replay.missing}])));
 }
}finally{await browser.close()}
