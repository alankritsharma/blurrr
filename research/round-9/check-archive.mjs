import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const page=await browser.newPage();
 for(const n of [8,9]){
  await page.goto(new URL('../round-'+n+'/comparison.html',import.meta.url).href);
  for(let i=0;i<4;i++){
   if(n===8)await page.selectOption('select',{index:i});
   else await page.locator('[data-set]').nth(i).click();
   await page.locator('thead button').nth(1).click();
   assert.equal(await page.locator('tbody tr').count(),n===8?5:31);
  }
  console.log('Round',n,'dashboard passed');
 }
}finally{await browser.close()}
