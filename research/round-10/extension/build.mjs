import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,renameSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const pilot=process.argv.includes('--pilot'),base=pilot?'../../round9/additive':'../bundle',name=pilot?'pilot':'unpacked';
if(!existsSync(base+'/model.mjs'))throw Error('Missing local model');
mkdirSync('.cache',{recursive:true});
const dir=mkdtempSync('./assemble-');
for(const f of ['model.mjs','tiny.mjs','next'])cpSync(base+'/'+f,dir+'/'+f,{recursive:true});
cpSync('src',dir,{recursive:true});
for(const f of ['context.mjs','graph.json'])cpSync('../browser/'+f,dir+'/'+f);
const manifest=JSON.parse(readFileSync(dir+'/manifest.json'));
manifest.name=pilot?'blurrr · R9 pilot':'blurrr Adaptive · synthetic browser lab';
manifest.version='0.10.0';
writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2));
if(existsSync(name))renameSync(name,mkdtempSync('./.cache/prev-')+'/old');
renameSync(dir,name);
mkdirSync('results',{recursive:true});
if(!pilot){
 const tmp=mkdtempSync('./.cache/zip-');
 execFileSync('zip',['-qr','../'+tmp+'/demo.zip','.'],{cwd:name});
 renameSync(tmp+'/demo.zip','blurrr-Adaptive.zip');
}
