import {chromium} from 'playwright-core';
import {chrome,read} from './host.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--disable-background-networking']});
try{
 for(const n of (process.argv[2]?[Number(process.argv[2])]:[5])){
 const root='',d=read(root+'results/comparison.json');
 const page=await browser.newPage({viewport:{width:1440,height:940}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve(root+'comparison.html')).href);
 const rows=page.locator('#board tbody tr');
 assert.deepEqual(errors,[]);
 assert.equal(await rows.count(),d.models.length);
 assert.equal(await page.locator('#config').inputValue(),d.selected);
 assert.equal(await page.locator('tr.picked').count(),1);
 await page.screenshot({path:'.cache/comparison.png'});
 await page.fill('#query','nano');
 assert.equal(await rows.count(),3);
 await page.fill('#query','');
 for(const tab of ['Receiver','Speed & size','Readability','Coverage']){
   await page.getByRole('button',{name:tab,exact:true}).click();
   await page.locator('#board th button').nth(1).click();
   assert.equal(await rows.count(),d.models.length);
 }
 await page.locator('tr.prior button').click();
 assert.equal(await page.locator('#config').inputValue(),d.previous);
 for(const item of ['Language','App','Label','Layout']){
   await page.locator('#views').getByText(item,{exact:true}).click();
   assert((await page.locator('#groups tbody tr').count())>0);
 }
 for(const m of d.models){
   await page.selectOption('#config',m.id);
   assert((await page.locator('#description').innerText()).includes(m.name));
 }
 for(const b of ['False alarms','Other misses','OTPs','Passwords'])await page.locator('#categories').getByText(b).click();
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>window.scrollTo(0,0));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'.cache/mobile.png'});
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('Round',n,d.models.length,'models passed dashboard checks',browser.version());
 }
}finally{await browser.close()}
