import {launch,read} from '../../chrome/host.mjs';
import {writeFileSync} from 'node:fs';
const {page,browser,meta}=await launch(),root='next/round10/temporal/';
try{
 for(const id of ['baseline','adaptive']){
  await page.reload();
  const r=await page.evaluate(async({id,m})=>{
   const detect=await (await import('./next/round10/models.mjs')).makeDetector(id);
   for(let i=0;i<30;i++)detect('Account safety\nPassphrase\nsand beach');
   return (await import('./next/round10/temporal/lab.mjs')).paced(detect,m);
  },{id,m:read(root+'policy.json')});
  writeFileSync(root+id+'-recheck.json',JSON.stringify({id,meta,...r}));
  console.log(id,r.frames,r.leaks,r.unavailable);
 }
}finally{await browser.close()}
