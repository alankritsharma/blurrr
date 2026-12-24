import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {make} from '../runtime/next/round6/infer.mjs';
import {makeAligned} from '../runtime/next/round4/align.mjs';
const read=p=>JSON.parse(readFileSync(p));
const lines=p=>readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const tree=read('runtime/next/vinayak/varied/model.json');
const control=read('runtime/next/round6/control.json');
const plus=read('runtime/next/round6/plus.json');
const detectors={
 wide:await makeAligned(tree,control,'wide'),
 control6:await make(tree,control,false),
 plus6:await make(tree,plus,false),
 recall6:await make(tree,plus,true)
};
const primary=lines('data/test.jsonl'), source=lines('../../v3/data/test-round3.jsonl');
const risk=new Set(['api_key','password','otp','cookie','bearer','connection','link','private_key']);
function check(id,rows,records,stats) {
 assert.equal(records.length,rows.length);
 let alarms=0,covered=0,total=0;
 for(const [i,row] of rows.entries()){
   const {output}=records[i];
   if(detectors[id]) assert.deepEqual(detectors[id](row.text),output,id+' row '+i);
   if(!row.spans.length && output.length) alarms++;
   for(const s of row.spans.filter(x=>risk.has(x.label))){
     total++;
     if(output.some(o=>o.start<=s.start && o.end>=s.end)) covered++;
   }
 }
 assert.deepEqual({covered,total}, stats.critical,id);
 assert.equal(alarms,stats.falseAlarms,id);
}
const {models}=read('results/comparison.json');
assert.deepEqual(models.map(m=>m.id).sort(),read('results/freeze.json').all.sort());
for(const m of models){
 const bytes=readFileSync('results/'+m.id+'.json.gz');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),m.sha256);
 const run=JSON.parse(gunzipSync(bytes));
 check(m.id,primary,run.records,m.stats);
 check(m.id,source,run.sourceTest.records,m.source.stats);
 console.log(m.name,m.stats.critical.covered,m.stats.falseAlarms);
}
for(const [file,expected] of Object.entries(read('results/freeze.json').hashes)){
 const path=file.startsWith('pr/')?'../../'+file.slice(3)
   :['control.json','plus.json','infer.mjs','train.py'].includes(file)?'runtime/next/round6/'+file
   :file.endsWith('.mjs')?'protocol/'+file:file;
 assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),expected,path);
}
console.log('Verified frozen files, raw runs and text predictions.');
