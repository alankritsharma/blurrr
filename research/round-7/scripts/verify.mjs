import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {create} from '../runtime/next/round7/selected.mjs';

const read = path => JSON.parse(readFileSync(path));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const rows = path => readFileSync(path,'utf8').trimEnd().split('\n').map(JSON.parse);
const run = id => JSON.parse(gunzipSync(readFileSync('results/'+id+'.json.gz')));
const freeze = read('results/freeze.json');
const bench = read('results/comparison.json');
const lockHash = hash('results/freeze.json');
assert.equal(bench.locked,lockHash);
assert.equal(bench.models.length,46);
assert.deepEqual(bench.models.map(m=>m.id).sort(),[...freeze.all].sort());
for(const [file,expected] of Object.entries(freeze.hashes)){
 const path = file === 'run.mjs' ? 'protocol/'+file :
  file.startsWith('blind/') ? 'data/'+file.slice(6) :
  file.startsWith('results/') ? file :
  file.startsWith('v3/') ? '../../'+file : 'runtime/next/round7/'+file;
 assert.equal(hash(path),expected,path);
}
const fresh = rows('data/test.jsonl');
const targeted = rows('../../v3/data/test-round4.jsonl');
const critical = new Set(['password','otp','api_key','bearer','cookie','connection','link','private_key']);
function compare(rows,records,expected,id){
 assert.equal(records.length,rows.length,id);
 let covered=0,total=0,falseAlarms=0,clean=0;
 rows.forEach((row,i)=>{
  const {output}=records[i];
  for(const s of output)assert(Number.isInteger(s.start)&&Number.isInteger(s.end)&&s.start>=0&&s.end<=row.text.length&&s.start<s.end,id);
  if(!row.spans.length){clean++;if(output.length)falseAlarms++}
  for(const span of row.spans.filter(s=>critical.has(s.label))){
   total++;
   if(output.some(o=>o.start<=span.start&&o.end>=span.end))covered++;
  }
 });
 assert.deepEqual({covered,total},expected.critical,id);
 assert.equal(falseAlarms,expected.falseAlarms,id);
 assert.equal(clean,expected.clean,id);
}
for(const m of [...bench.models,bench.oracle]){
 assert.equal(hash('results/'+m.id+'.json.gz'),m.sha256,m.id);
 const data=run(m.id);
 assert.equal(data.lock,lockHash,m.id);
 assert.equal(data.bulk.reduce((n,x)=>n+x.records.length,0),fresh.length,m.id);
 if(m.id==='oracle')continue;
 compare(fresh,data.records,m.text,m.id);
 compare(targeted,data.sourceTest.records,m.secondary,m.id);
}
const predict=await create(),data=run(bench.selected);
for(const [set,records] of [[fresh,data.records],[targeted,data.sourceTest.records]])
 set.forEach((row,i)=>assert.deepEqual(predict(row.text),records[i].output,row.id));
for(const [label,build] of [['selected','unpacked'],['fallback','unpacked-r6']]){
 const pack=read('extension/results/'+label+'-manifest.json');
 const base='extension/'+build+'/';
 for(const [file,expected] of Object.entries(pack.hashes))assert.equal(hash(base+file),expected,file);
 assert.equal(Object.keys(pack.hashes).reduce((n,f)=>n+statSync(base+f).size,0),pack.bytes);
}
console.log('Verified the freeze, all 46 archived Chrome runs, both test sets for the selected detector, and both extension bundles.');
