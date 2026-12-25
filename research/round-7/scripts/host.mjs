import {chromium} from 'playwright-core';
import {readFileSync, existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {cpus,release} from 'node:os';

export const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
export const read = path => JSON.parse(readFileSync(path));
export async function launch(extension){
  const browser = await chromium.launch({executablePath:chrome, headless:true,
    args:['--disable-background-networking','--disable-sync','--no-first-run',
      ...(extension?['--enable-unsafe-extension-debugging']:[])],
    ignoreDefaultArgs:['--disable-extensions']});
  try {
    const session = await browser.newBrowserCDPSession();
    const meta={chrome:browser.version(),executable:chrome,cpu:cpus()[0].model,os:release(),node:process.version};
    if(extension) {
      const {id}=await session.send('Extensions.loadUnpacked',{path:resolve(extension)});
      return {browser,id,meta};
    }
    const page=await browser.newPage({viewport:{width:1920,height:1080}});
    page.on('pageerror',console.error);
    page.on('console',m=>{if(['warning','error'].includes(m.type())) console.log(m.text().slice(0,200))});
    // Intercept all requests. Neither the page nor the models need a listening server.
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url()),path=u.pathname.slice(1);
      if(u.origin!=='https://blurrr.test') return route.abort();
      const headers={'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp',
        'Content-Security-Policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'"};
      if(!path) return route.fulfill({headers,contentType:'text/html',body:'<!doctype html><title>blurrr • local benchmark</title>'});
      const type={'.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.bin':'application/octet-stream',
        '.onnx':'application/octet-stream','.wasm':'application/wasm'}[extname(path)];
      const local=path.startsWith('models/')?(path.includes('v2')?'../../v2/':'../../v1/')+path:
        path.startsWith('publication/github/')?'../../'+path.slice('publication/github/'.length):
        path.startsWith('.cache/nano/')||path.startsWith('node_modules/')?'../../'+path:
        existsSync('runtime/'+path)?'runtime/'+path:'extension/'+path;
      if(!type || !existsSync(local) || !/^(?:next\/|tiny|models\/|publication\/github\/v2\/models\/|\.cache\/nano\/|node_modules\/@newmean-ai\/pii\/dist\/)/.test(path)){
        console.error('Denied local resource',path); return route.abort();
      }
      return route.fulfill({headers,contentType:type,path:resolve(local)});
    });
    await page.goto('https://blurrr.test/');
    Object.assign(meta,await page.evaluate(()=>({ua:navigator.userAgent,isolated:crossOriginIsolated,webcodecs:!!window.VideoEncoder})));
    return {browser,page,meta};
  } catch(e){await browser.close();throw e;}
}
