import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,renameSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const version=JSON.parse(readFileSync('core/package.json')).version;
const chromeVersion=JSON.parse(readFileSync('extension/manifest.json')).version_name;
const dest=resolve('dist'),stage=mkdtempSync(tmpdir()+'/blurrr-build-');
mkdirSync(dest,{recursive:true});
const artifacts=[];
function copy(a,b){cpSync(a,b,{recursive:true,filter:f=>!['.DS_Store','node_modules','PLAN.md'].includes(basename(f))})}
function zip(dir,name){
 const file='blurrr-'+name+'-'+(name.startsWith('chrome')?chromeVersion:version)+'.zip';
 execFileSync('zip',['-q','-r',resolve(stage,file),'.'],{cwd:dir,env:{...process.env,COPYFILE_DISABLE:'1'}});
 execFileSync('unzip',['-tq',resolve(stage,file)]);
 copy(resolve(stage,file),resolve(dest,file));artifacts.push(file);
}
const sdk=JSON.parse(execFileSync('npm',['pack','./core','--ignore-scripts','--json','--cache',stage+'/npm-cache','--pack-destination',dest],{encoding:'utf8'}))[0];
artifacts.push(sdk.filename);
function extract(dir){
 mkdirSync(dir,{recursive:true});execFileSync('tar',['-xzf',resolve(dest,sdk.filename),'--strip-components','1','-C',dir]);
}
const ext=resolve(stage,'chrome');
copy('extension',ext);extract(ext+'/core');copy('PRIVACY.md',ext+'/PRIVACY.md');
if(!existsSync(ext+'/popup.html')||!existsSync(ext+'/content.js'))throw Error('Missing extension UI');
zip(ext,'chrome');
if(existsSync(dest+'/chrome'))renameSync(dest+'/chrome',stage+'/prior-full');
copy(ext,dest+'/chrome');
const lite=stage+'/lite';
cpSync(ext,lite,{recursive:true,filter:f=>basename(f)!=='vinayak-v3'});
const liteUI=readFileSync(lite+'/popup.html','utf8').replace(/<option value="large">.*?<\/option>/,'');
if(liteUI.includes('value="large"'))throw Error('Large still selectable');
writeFileSync(lite+'/popup.html',liteUI);
const lm=JSON.parse(readFileSync(lite+'/manifest.json'));lm.name='blurrr Lite · Screen Share Redaction';
writeFileSync(lite+'/manifest.json',JSON.stringify(lm,null,2));
zip(lite,'chrome-lite');
if(existsSync(dest+'/chrome-lite'))renameSync(dest+'/chrome-lite',stage+'/prior-lite');
copy(lite,dest+'/chrome-lite');
const lab=stage+'/lab';copy('playground',lab+'/playground');extract(lab+'/core');copy('benchmarks/comparison.csv',lab+'/benchmarks/comparison.csv');copy('tests/inbox.html',lab+'/rehearsal.html');
writeFileSync(lab+'/START.txt','Run python3 -m http.server 8791 --bind 127.0.0.1 here, then open http://127.0.0.1:8791/playground/ in Chrome. Test the extension at http://127.0.0.1:8791/rehearsal.html using fictional data only.');
zip(lab,'playground');
for(const tier of ['small','medium','large']){
 const dir=stage+'/'+tier;
 extract(dir);
 const folder=tier==='large'?'vinayak-v3':'round10-language';
 // Assemble a clean subset with only the requested frozen tier.
 const out=dir+'-subset';
 for(const f of ['LICENSE','NOTICE.md','MODEL-CARDS.md','classify.mjs'])if(existsSync(dir+'/'+f))copy(dir+'/'+f,out+'/'+f);
 const input=dir+'/models/'+folder;
 cpSync(input,out+'/models/'+folder,{recursive:true,filter:path=>tier!=='small'||!(/\/round(9|10)$/.test(path)||path.endsWith('/round8/mini')||path===input+'/model.mjs')});
 const entry=tier==='small'?'round10-language/next/round8/models.mjs':tier==='medium'?'round10-language/model.mjs':'vinayak-v3/detector.mjs';
 const fn=tier==='small'?'makeDetector':tier==='medium'?'create':'load';
 writeFileSync(out+'/index.mjs',`import {${fn} as createRaw} from './models/${entry}';\nexport const load=()=>createRaw(${tier==='small'?"'fixed'":''});\n`);
 writeFileSync(out+'/README.md',`# blurrr ${tier} · ${version}\n\nUse Node 20+ or a local browser module server. Import load from ./index.mjs, then run const detect = await load() and detect(text) for UTF-16 ranges. Use the full SDK for normalized types. Research alpha, fictional inputs only.\n`);
 const detect=await (await import(pathToFileURL(out+'/index.mjs'))).load();
 if(!detect('Password: Maple!4427').length)throw Error(tier);
 zip(out,tier);
}
const hash=f=>createHash('sha256').update(readFileSync(dest+'/'+f)).digest('hex');
writeFileSync(dest+'/SHA256SUMS',artifacts.sort().map(f=>hash(f)+'  '+f+'\n').join(''));
console.log(artifacts);
