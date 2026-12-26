import {inspect} from '../../round7/stream/inspect.mjs';
import {chromium} from 'playwright-core';
import {chrome} from '../../chrome/host.mjs';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const family=process.argv.includes('--pilot')?'pilot':'selected',root='next/round10/extension/',out=root+'results/'+family+'-';
const context=await chromium.launchPersistentContext('',{executablePath:chrome,headless:true,
 args:['--enable-unsafe-extension-debugging','--disable-background-networking'],ignoreDefaultArgs:['--disable-extensions'],
 viewport:{width:1366,height:900}});
try{
 const browser=context.browser();
 const session=await browser.newBrowserCDPSession();
 const {id}=await session.send('Extensions.loadUnpacked',{path:resolve(root+(family==='pilot'?'pilot':'unpacked'))});
 const p=context.pages()[0];
 p.setDefaultTimeout(12000);
 const errors=[];
 function watch(page){
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 }
 watch(p);
 await p.goto('chrome-extension://'+id+'/presenter.html');

 const ready=context.waitForEvent('page',{timeout:7000});
 await p.click('#open');
 const a=await ready;watch(a);
 await a.waitForLoadState();

 await p.getByText('Test card displayed').waitFor();
 await p.click('#start');
 await p.getByText('Live · Masks active').waitFor();
 await p.screenshot({path:out+'presenter.png'});
 await a.screenshot({path:out+'audience.png'});
 const checks=[],remask=[];
 async function verify(label,visible=['project','release']){
   const {pre,decoded}=await a.evaluate(inspect);
   console.log(label,decoded);
   for(const measurement of [pre,decoded]){
     if(!visible.length)assert.equal(measurement.all,0,label+' must be black');
     else for(const [key,n] of Object.entries(measurement)){
       if(key!=='all')assert.equal(n>0,visible.includes(key),label+' '+key+' '+n);
     }
   }
   checks.push({label,pre,decoded});
 }
 const field=i=>p.locator('.field').nth(i);
 async function action(i,op,selection){
   if(selection){
     await field(i).locator('mark').first().evaluate((el,part)=>{
       const r=document.createRange(),start=el.textContent.indexOf(part);
       r.setStart(el.firstChild,start);r.setEnd(el.firstChild,start+part.length);
       getSelection().removeAllRanges();getSelection().addRange(r);
     },selection);
     await field(i).locator('mark').first().click({button:'right',position:{x:85,y:8}});
   }else await field(i).click({button:'right'});
   await p.locator('[data-do="'+op+'"]').click();
   await p.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Live'));
 }
 await verify('initial masks');
 const ackLive=()=>p.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Live'));
 await p.click('#role');await ackLive();
 await verify('identical release value with OTP metadata',['project']);
 await field(5).click({button:'right'});
 assert.match(await p.locator('#why').innerText(),/one-time code/);
 await p.locator('#role-state').click();
 p.once('dialog',d=>d.accept());await action(5,'reveal');
 await verify('approved single OTP reveal');
 await p.click('#role');await ackLive();
 await p.click('#role');await ackLive();
 await verify('role update revokes reveal',['project']);
 await p.click('#role');await ackLive();
 await verify('restored public role');
 await action(2,'temporary');
 await verify('temporary owner reveal',['project','release','user','domain']);
 await p.getByText('Live · Masks active').waitFor();
 await verify('automatic expiry');
 const message=p.locator('.field').nth(6);
 const states=[];
 for(const [branch,allowed] of [[0,false],[2,false],[1,true]]){
   await p.click('[data-branch="'+branch+'"]');
   await p.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Live'));
   const state=await message.locator('span').innerText();
   if(!allowed)assert.notEqual(state,'SHOW');
   states.push({branch,state});
   await verify('branch '+branch+' '+state,['project','release',...(state==='SHOW'?['message']:[])]);
 }
 await p.click('[data-branch="0"]');await p.getByText('Live · Masks active').waitFor();
 p.once('dialog',d=>d.accept());await action(6,'reveal');
 await verify('scoped message reveal',['project','release','message']);
 await p.click('[data-branch="2"]');await p.getByText('Live · Masks active').waitFor();
 await verify('message update revokes reveal');
 await action(2,'show','example.test');
 await verify('selected domain',['project','release','domain']);
 await p.screenshot({path:out+'reveal.png'});
 await action(2,'mask');
 await verify('redact again');
 await action(2,'reveal');
 await verify('first occurrence',['project','release','user','domain']);
 await p.click('#next');await p.getByText('Live · Masks active').waitFor();
 await verify('recycled field cancels reveal');
 await p.click('#next');await p.getByText('Live · Masks active').waitFor();
 await action(0,'whole');
 await verify('manual whole field',['release']);
 await action(0,'auto');
 await verify('return to automatic');
 p.once('dialog',d=>d.dismiss());await action(1,'reveal');
 await verify('credential rejected');
 p.once('dialog',d=>d.accept());await action(1,'reveal');
 await verify('credential approved',['key','project','release']);
 await p.keyboard.press('Escape');
 await a.waitForFunction(()=>document.querySelector('canvas').getContext('2d').getImageData(0,0,1,1).data[0]===0);
 await verify('emergency blackout',[]);
 await p.click('#start');await p.getByText('Live · Masks active').waitFor();
 await verify('resume with masks');
 for(let i=0;i<20;i++){
   await action(2,'reveal');
   await field(2).click({button:'right'});
   const elapsed=await p.evaluate(async()=>{
     const before=performance.now();
     document.querySelector('[data-do=mask]').click();
     while(!document.getElementById('status').textContent.startsWith('Live'))await new Promise(r=>setTimeout(r,1));
     return performance.now()-before;
   });
   remask.push(elapsed);
 }
 await verify('20 reveal cycles');
 // Drop only liveness messages to simulate a disconnected presenter.
 await p.evaluate(()=>{
   const post=BroadcastChannel.prototype.postMessage;
   window.restore=()=>{BroadcastChannel.prototype.postMessage=post};
   BroadcastChannel.prototype.postMessage=function(data){if(data.kind!=='beat')post.call(this,data)};
 });
 await a.waitForTimeout(2100);
 await verify('missing heartbeat',[]);
 await p.evaluate(()=>window.restore());
 await p.getByText('Blacked out · Reveals cleared').waitFor();
 await p.click('#start');await p.getByText('Live · Masks active').waitFor();
 const cdp=await context.newCDPSession(p);
 await p.evaluate(()=>document.addEventListener('freeze',()=>{window.didFreeze=true}));
 await a.bringToFront();
 await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
 await a.waitForTimeout(2100);
 const state=await a.evaluate(inspect);
 console.log('Freeze state',state.decoded.all);
 await cdp.send('Page.setWebLifecycleState',{state:'active'});
 const frozen=await p.evaluate(()=>!!window.didFreeze);
 if(frozen){
   assert.equal(state.decoded.all,0);
   checks.push({label:'presenter frozen',...state});
   await p.getByText('Blacked out · Reveals cleared').waitFor();
   await p.click('#start');await p.getByText('Live · Masks active').waitFor();
   await verify('recover after freeze');
 }
 console.log('Lifecycle freeze event',frozen);
 await p.evaluate(()=>{Worker.prototype.postMessage=function(){};document.getElementById('role').click()});
 await p.getByText('Analysis unavailable',{exact:false}).waitFor();
 await verify('silent worker timeout',[]);
 assert.equal(await p.locator('#start').isEnabled(),false);
 await p.goto('about:blank');await a.waitForTimeout(250);
 await verify('navigation',[]);
 assert.deepEqual(errors,[]);
 writeFileSync(out+'extension.json',JSON.stringify({chrome:browser.version(),frozen,checks,remask,states},null,2)+'\n');
 console.log('Passed',checks.length,'checks');
}finally{await context.close()}
