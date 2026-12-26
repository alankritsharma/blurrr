import {cpSync,writeFileSync,readFileSync,mkdtempSync,renameSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const dst='extension/challenger/';
cpSync('extension/unpacked',dst,{recursive:true});
cpSync('broad.mjs',dst+'next/round10/broad.mjs');
const meta=JSON.parse(readFileSync(dst+'manifest.json'));
meta.name='blurrr Adaptive · exploratory language lab';writeFileSync(dst+'manifest.json',JSON.stringify(meta,null,2));
writeFileSync(dst+'model.mjs',`import {makeDetector} from './next/round10/models.mjs';
import {broaden} from './next/round10/broad.mjs';
import {merge} from './next/tree/parser.mjs';
export async function create(){
 const d=await makeDetector('adaptive');
 function explain(text){
  const pool=[...d.explain(text),...broaden(text).map(s=>({...s,sources:['language rule'],level:'mandatory'}))];
  return merge(pool.map(({start,end})=>({start,end}))).map(s=>{
   const linked=pool.filter(x=>x.start<s.end&&x.end>s.start);
   return {...s,level:linked.some(x=>x.level==='mandatory')?'mandatory':linked[0].level,sources:[...new Set(linked.flatMap(x=>x.sources))]};
  });
 }
 const fn=t=>explain(t).map(({start,end})=>({start,end}));fn.explain=explain;return fn;
}`);
const tmp=mkdtempSync('./.cache/broad-');
execFileSync('zip',['-qr','../../'+tmp+'/demo.zip','.'],{cwd:dst});
renameSync(tmp+'/demo.zip','extension/blurrr-Adaptive-language.zip');
