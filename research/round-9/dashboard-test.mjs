import {chromium} from 'playwright-core';
import {chrome} from '../chrome/host.mjs';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:chrome,headless:true});
try{
 const page=await b.newPage();
 await page.goto(new URL('comparison.html',import.meta.url).href);
 for(const key of ['main','target','live','blind']){
  await page.click('[data-set="'+key+'"]');assert.equal(await page.locator('#body tr').count(),31);await page.click('[data-key="bytes"]');
 }
 await page.check('#focus');assert.equal(await page.locator('#body tr').count(),3);
 console.log('Dashboard checks passed');
}finally{await b.close()}
