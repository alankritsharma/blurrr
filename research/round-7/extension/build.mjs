import {cpSync,copyFileSync,mkdirSync,readFileSync,writeFileSync,existsSync,statSync,readdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(dirname(fileURLToPath(import.meta.url))+'/../../..');
const root='next/round7/stream/',config='next/round7/selected-files.json';
const selected=existsSync(config)&&!process.argv.includes('--fallback');
const out=root+(selected?'unpacked/':'unpacked-r6/');
const files=selected?JSON.parse(readFileSync(config)):['tiny.mjs','next/tree/infer.mjs','next/tree/parser.mjs',
 'next/vinayak/varied/infer.mjs','next/vinayak/varied/model.json','next/vinayak/both/infer.mjs','next/vinayak/both/kernel.wasm',
 'next/vinayak/both/int8.bin','next/round3/gate.mjs','next/round3/infer.mjs','next/round4/align.mjs','next/round6/infer.mjs','next/round6/plus.json'];
const put=(src,dest=src)=>{assert(resolve(out+dest).startsWith(resolve(out)+'/'));mkdirSync(dirname(out+dest),{recursive:true});copyFileSync(src,out+dest)};
for(const f of files){assert(!f.startsWith('/')&&!f.includes('..'));put(f)}
for(const f of ['paint.mjs','audience.html','audience.mjs','start.js'])put('next/extension/'+f,f);
for(const f of ['presenter.html','presenter.mjs','style.css','policy.json','policy.mjs'])put(root+'src/'+f,f);
if(!selected)put(root+'src/fallback.mjs','fallback.mjs');
const title=selected?'Round 7 selection':'R6 Recall';
writeFileSync(out+'model.mjs',"export {create} from './"+(selected?'next/round7/selected.mjs':'fallback.mjs')+"';\n");
writeFileSync(out+'presenter.html',readFileSync(out+'presenter.html','utf8').replace('MODEL_TITLE',title));
const manifest=JSON.parse(readFileSync('next/extension/manifest.json'));
manifest.name='blurrr • Streaming lab · '+title;
manifest.version='0.7.0';
writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
const assets=readdirSync(out,{recursive:true}).filter(f=>statSync(out+f).isFile());
const bytes=assets.reduce((n,f)=>n+statSync(out+f).size,0);
const hashes=Object.fromEntries(assets.map(f=>[f,createHash('sha256').update(readFileSync(out+f)).digest('hex')]));
writeFileSync(root+'results/'+(selected?'selected':'fallback')+'-manifest.json',JSON.stringify({out,title,bytes,hashes},null,2)+'\n');
console.log(title,out,bytes);
