const assert=require('node:assert/strict');
const {chromium}=require('../node_modules/playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL(path.resolve(__dirname,'comparison.html')).href);
  assert.equal(await page.locator('#rank tr').count(),46);
  assert.equal(await page.locator('#rank tr.choice').count(),1);
  await page.locator('#query').fill('contextual Mini');
  assert.equal(await page.locator('#rank tr').count(),1);
  await page.locator('#query').clear();
  await page.locator('#sort').selectOption('alarm');
  await page.locator('#pick').selectOption('wide');
  await page.locator('#case').selectOption({index:1});
  assert.ok((await page.locator('#text').innerText()).length>4);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  console.log('Round 7 dashboard passed desktop, mobile, sorting, filters and failure browser checks.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
