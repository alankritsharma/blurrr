import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
const safe=process.argv.includes('--additive'),base='next/round9/',out=base+(safe?'additive/':'unpacked/');
const put=(path,file=path)=>{mkdirSync(dirname(out+file),{recursive:true});copyFileSync(path,out+file)};
const read=p=>readFileSync(p,'utf8');
for(const f of JSON.parse(read('next/round7/selected-files.json')))if(!/fits\/gate.json|mini\/(kernel.wasm|span.bin)/.test(f))put(f);
for(const f of ['mini/w48.wasm','mini/w48.bin','mini/token.mjs'])put('next/round8/'+f);
for(const f of ['mini/infer.mjs','models.mjs','config.json','spans/index.mjs','spans/boundary.json','context.mjs','context.json','verifier/features.mjs','verifier/nn.json','verifier/index.mjs'])if(!safe||!f.startsWith('verifier/'))put(base+f);
const write=(k,s)=>writeFileSync(out+k,s);
write('next/round8/models.mjs',`import {create} from '../round7/selected.mjs';
import {merge} from '../tree/parser.mjs';
`+read('next/round8/models.mjs').split('export async function makeDetector')[0].slice(read('next/round8/models.mjs').indexOf('export function wrapped'))+`
export async function makeDetector(id){
 if(id!=='fixed')throw Error(id);
 const raw=await create();
 return t=>merge([...raw(t),...wrapped(t)]);
}`);
write('next/round7/models.mjs',`export function makeDetector(){throw Error('Research controls excluded')}
export async function json(path){
 const u=new URL(path,import.meta.url);
 if(u.protocol==='file:')return JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8'));
 const response=await fetch(u);if(!response.ok)throw Error(path);return response.json();
}`);
write('model.mjs',`import {makeDetector} from './next/round9/models.mjs';export const create=()=>makeDetector('${safe?'noVerifier':'hybrid1m'}');`);
for(const f of ['paint.mjs','audience.html','audience.mjs','start.js'])put('next/extension/'+f,f);
for(const f of ['presenter.html','presenter.mjs','style.css','policy.json','policy.mjs'])put('next/round7/stream/src/'+f,f);
write('presenter.html',read(out+'presenter.html').replace('MODEL_TITLE','Round 9 Hybrid 1M '+(safe?'additive ':'')+'· synthetic only'));
write('manifest.json',JSON.stringify({...JSON.parse(read('next/extension/manifest.json')),name:'blurrr Hybrid 1M '+(safe?'additive ':'')+'· synthetic research demo',version:'0.9.0'},null,2));
execFileSync('zip',['-qr',safe?'../blurrr-Hybrid-1M-additive.zip':'../blurrr-Hybrid-1M.zip','.'],{cwd:out});
