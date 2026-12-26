import {chromium} from 'playwright-core';
import {chrome} from '../chrome/host.mjs';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:chrome,headless:true});
try{
 const page=await b.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(new URL('comparison.html',import.meta.url).href);
 for(const key of ['main','target','previous','blind']){
  await page.click('[data-set="'+key+'"]',{timeout:2500});
  assert.equal(await page.locator('#body tr').count(),26);await page.click('[data-key="kb"]',{timeout:2500});
 }
 assert.equal(await page.locator('#domrows tr').count(),10);assert.deepEqual(errors,[]);
 console.log('Dashboard checked');
}finally{await b.close()}
