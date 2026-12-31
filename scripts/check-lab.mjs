import {chromium} from 'playwright-core';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await b.newPage({viewport:{width:1280,height:840}});
 page.on('pageerror',console.error);
 if(process.argv.includes('--icons')){
  for(const size of [16,32,48,128]){
   await page.setContent('<style>body{margin:0}svg{width:'+size+'px;height:'+size+'px}</style>'+readFileSync('scripts/icon.svg','utf8'));
   await page.locator('svg').screenshot({omitBackground:true,path:'extension/icons/'+size+'.png'});
  }
 }
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),path=resolve('.'+u.pathname);
  if(u.origin!=='https://lab.test'||!path.startsWith(process.cwd()+'/'))return r.abort();
  return r.fulfill({path,...(path.endsWith('.mjs')?{contentType:'text/javascript'}:{})})
 });
 await page.goto('https://lab.test/playground/index.html');
 for(const button of await page.locator('nav button').all()){
  await button.click();
  await page.waitForFunction(()=>document.querySelectorAll('article span').length===3);
  console.log(await button.innerText(),await page.locator('article span').allInnerTexts());
  if((await button.innerText())==='Sign-in'){mkdirSync('dist',{recursive:true});await page.screenshot({path:'dist/playground.png'})}
 }
}finally{await b.close()}
