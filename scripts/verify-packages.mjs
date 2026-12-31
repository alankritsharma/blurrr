import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const work=mkdtempSync(tmpdir()+'/blurrr-consumer-');
const version=JSON.parse(readFileSync('core/package.json')).version;
execFileSync('shasum',['-a','256','-c','SHA256SUMS'],{cwd:'dist',stdio:'inherit'});
writeFileSync(work+'/package.json','{"private":true,"type":"module"}');
execFileSync('npm',['install','--cache',work+'/cache','--offline','--ignore-scripts','--no-audit','--no-fund',resolve('dist/blurrr-core-'+version+'.tgz')],{cwd:work});
writeFileSync(work+'/consumer.mjs',"export {createDetector} from '@blurrr/core'");
const {createDetector}=await import(pathToFileURL(work+'/consumer.mjs'));
for(const model of ['small','medium','large']){
 const dir=work+'/'+model;
 execFileSync('unzip',['-q','dist/blurrr-'+model+'-'+version+'.zip','-d',dir]);
 const raw=await (await import(pathToFileURL(dir+'/index.mjs'))).load();
 const sdk=await createDetector({model});
 for(const t of ['Password: Maple!4427','Email: alice@example.test','OTP: 830144','Project name: Orchid','🔒 Passwort: Winter-Sonne_42']){
   const ranges=a=>a.map(({start,end})=>[start,end]);
   assert.deepEqual(ranges(sdk.detect(t)),ranges(raw(t)));
 }
 console.log(model,'standalone + installed SDK passed');
}
