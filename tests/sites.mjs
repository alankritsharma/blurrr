import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const lite=process.argv.includes('--lite');
const dir=resolve(lite?'dist/chrome-lite':'dist/chrome');
const c=await chromium.launchPersistentContext('',{channel:'chrome',headless:true,args:['--enable-unsafe-extension-debugging','--disable-background-networking'],ignoreDefaultArgs:['--disable-extensions'],viewport:{width:1200,height:800}});
const scenarios=[
 ['developer','<pre>API_KEY=<span id="value">fictional_test_A7Y3P9L2K6</span></pre>'],
 ['console','<code>Password: <span id="value">Maple!4427</span></code>'],
 ['payments','<label>Card number <input autocomplete="cc-number" id="value" value="0000 0000 0000 0000"></label>'],
 ['chat','<div>Verification code: <b id="value">123456</b></div>'],
 ['docs','<p>Contact <span id="value">alice@example.test</span></p>'],
 ['login','<input id="value" type="password" value="Maple!4427">'],
 ['shadow','<div id="component"></div><script>component.attachShadow({mode:"open"}).innerHTML=\'<p>Password: <span id="value">Maple!4427</span></p>\'</script>'],
 ['embedded','<iframe id="value" srcdoc="<p>Fictional embedded text</p>"></iframe>']
];
try{
 const session=await c.browser().newBrowserCDPSession();
 const {id}=await session.send('Extensions.loadUnpacked',{path:dir});
 const p=c.pages()[0],results=[];
 await c.route('https://fiction.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{padding:80px;font:24px system-ui}input{font-size:24px}</style><h2>Orchid garden</h2>'+scenarios[Number(new URL(r.request().url()).pathname.slice(1))][1]}));
 for(const [i,[name]] of scenarios.entries()){
  await p.goto('https://fiction.test/'+i);
  const tab=(await session.send('Target.getTargets',{filter:[{type:'tab'}]})).targetInfos.find(t=>t.url.startsWith('https://fiction.test'));
  await session.send('Extensions.triggerAction',{id,targetId:tab.targetId});
  const w=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker');
  await w.evaluate(async()=>{
    const [t]=await chrome.tabs.query({active:true,currentWindow:true});
    await chrome.scripting.executeScript({target:{tabId:t.id},files:['content.js']});
    await chrome.tabs.sendMessage(t.id,{target:'blurrr-page',action:'enable',model:'medium'});
  });
  await p.waitForFunction(()=>document.querySelector('blurrr-overlay')?.dataset.state==='active',null,{timeout:10000});
  const result=await p.evaluate(()=>{
   const masks=[...document.querySelector('blurrr-overlay').shadowRoot.querySelectorAll('.mask')].filter(e=>e.childElementCount===0&&e.getBoundingClientRect().width>0).map(e=>e.getBoundingClientRect());
   const target=document.querySelector('#value')||document.querySelector('#component').shadowRoot.querySelector('#value');
   const r=target.getBoundingClientRect();
   const covered=x=>masks.some(m=>m.left<=x&&m.right>=x&&m.top<=r.top+r.height/2&&m.bottom>=r.top+r.height/2);
   return {fullWidth:Array.from({length:Math.floor(r.width)-2},(_,i)=>covered(r.left+1+i)).every(Boolean),covers:masks.length};
  });
  results.push({name,...result});
  for(const t of (await session.send('Target.getTargets')).targetInfos)if(t.url.endsWith('/popup.html'))await session.send('Target.closeTarget',{targetId:t.targetId}).catch(()=>{});
 }
 console.log(results);
 writeFileSync('tests/'+(lite?'lite':'full')+'-sites.json',JSON.stringify({chrome:c.browser().version(),model:'medium',results},null,2));
 assert(results.every(x=>x.fullWidth));
}finally{await c.close()}
