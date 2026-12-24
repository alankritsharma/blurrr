import {chromium} from 'playwright-core';
import {chrome} from './host.mjs';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {inspect} from './extension-checks.mjs';
import assert from 'node:assert/strict';
const context=await chromium.launchPersistentContext('',{executablePath:chrome,headless:true,
 args:['--enable-unsafe-extension-debugging','--disable-background-networking'],ignoreDefaultArgs:['--disable-extensions','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],
 viewport:{width:1366,height:900}});
try{
 const browser=context.browser();
 const session=await browser.newBrowserCDPSession();
 const {id}=await session.send('Extensions.loadUnpacked',{path:resolve('extension')});
 const p=context.pages()[0];p.setDefaultTimeout(7500);
 await context.setOffline(true);
 await p.goto('chrome-extension://'+id+'/presenter.html');
 const popup=context.waitForEvent('page',{timeout:7000});
 await p.click('#open');
 const a=await popup;
 await p.getByText('Test card displayed').waitFor();
 await p.click('#start');await p.getByText('Live · Masks active').waitFor();
 await p.locator('.field').nth(2).click({button:'right'});
 await p.locator('[data-do=reveal]').click();
 await p.getByText('Live · Includes a reveal').waitFor();
 const before=await a.evaluate(inspect);
 assert(before.decoded.user>0 && before.decoded.copy===0);
 const cdp=await context.newCDPSession(p);
 await p.evaluate(()=>{window.life=[];for(const e of ['freeze','resume','visibilitychange'])document.addEventListener(e,()=>window.life.push([e,document.visibilityState]))});
 // Hide the presenter behind a blank tab in the very same window.
 await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
 await p.evaluate(async()=>chrome.tabs.create({windowId:(await chrome.tabs.getCurrent()).windowId,url:'about:blank',active:true}));
 await a.waitForTimeout(600);
 const hidden=await p.evaluate(()=>document.hidden);
 await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
 await a.waitForTimeout(2300);
 const frozen=await a.evaluate(inspect);
 await cdp.send('Page.setWebLifecycleState',{state:'active'});
 await p.bringToFront();
 const events=await p.evaluate(()=>window.life);
 const didFreeze=events.some(([k])=>k==='freeze');
 if(didFreeze)assert.equal(frozen.decoded.all,0);
 const status=await p.locator('#status').innerText();
 await p.close();await a.waitForTimeout(500);
 const closed=await a.evaluate(inspect);
 assert.equal(closed.decoded.all,0);
 const result={chrome:browser.version(),offline:true,before,hidden,events,didFreeze,frozen,status,closed};
 console.log(result);
 writeFileSync('.cache/lifecycle.json',JSON.stringify(result,null,2)+'\n');
}finally{await context.close()}
