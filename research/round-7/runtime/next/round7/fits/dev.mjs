import {statSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {create} from './models.mjs';
import {root,rows,read} from './data.mjs';
import {make} from '../../round6/infer.mjs';
import {metrics} from '../../vinayak/common.mjs';
import {varied} from '../../vinayak/varied/infer.mjs';
import {loadByte} from '../../vinayak/both/infer.mjs';
import assert from 'node:assert/strict';

const tree=read(root+'../../vinayak/varied/model.json');
const dev=rows('dev'), hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const dev4=dev.slice(-300);
assert(dev4.every(r=>r.id.startsWith('v3r4-')));
const old={
 recall6:await make(tree,read(root+'../../round6/plus.json'),true),
 varied:text=>varied(text,tree),
 both:await loadByte('int8')
};
function summarize(data) {
 const stats=metrics(data);
 const {rows,critical,positiveRowsCovered,positiveRows,total,covered,falseAlarms,clean,benignMasked,labels,f1}=stats;
 return {rows,critical,positiveRowsCovered,positiveRows,total,covered,falseAlarms,clean,benignMasked,labels,f1};
}
function paired(data){
 const pairs=Array.from(Map.groupBy(data.filter(r=>r.pair),r=>r.pair).values());
 const passed=pairs.filter(p=>p.every(r=>r.spans.length?r.output.some(o=>o.start<=r.spans[0].start&&o.end>=r.spans[0].end):!r.output.length));
 const spaces={total:0,covered:0},long={total:0,covered:0},german=data.filter(r=>r.lang==='de'&&r.part==='everyday');
 for(const r of data)for(const s of r.spans){
   if(s.label!=='password')continue;
   const val=r.text.slice(s.start,s.end);
   const full=r.output.some(o=>o.start<=s.start&&o.end>=s.end);
   if(val.includes(' ')){spaces.total++;spaces.covered+=+full}
   if(val.trim().split(/\s+/).length>=12){long.total++;long.covered+=+full}
 }
 return {spaces,long,passed:passed.length,pairs:pairs.length,germanAlarms:german.filter(r=>r.output.length).length,german:german.length};
}
const bytes=p=>statSync(root+p).size;
const all=['gate7','tree7','byte7','refit7'], ids=process.argv.slice(2);
const results={};
for(const id of [...Object.keys(old),...(ids.length?ids:all)]){
 const detect=old[id]??await create(id);
 const records=dev.map(r=>({...r,ms:0,output:detect(r.text)}));
 const set=records.slice(-dev4.length);
 results[id]={all:summarize(records),round4:{...summarize(set),...paired(set)}};
 const {critical,falseAlarms,spaces,long,passed}=results[id].round4;
 console.log(id,critical.covered,falseAlarms,spaces.covered,long.covered,passed,results[id].all.critical.covered);
}
if(!ids.length) {
 const tree7=bytes('tree.json'), byte7=bytes('cnn/int8.bin');
 const sizes={tree7,byte7,gate7:bytes('../../vinayak/varied/model.json')+bytes('../../vinayak/both/int8.bin')+bytes('gate.json'),refit7:tree7+byte7+bytes('refit.json')};
 writeFileSync(root+'sizes.json',JSON.stringify(sizes,null,2)+'\n');
 writeFileSync(root+'dev.json',JSON.stringify(results,null,2)+'\n');
 const manifest={};
 for(const split of ['train','dev'])for(const end of ['','-round2','-round3','-round4']){
   const p='../v3/data/'+split+end+'.jsonl';
   manifest[p]=hash(root+p);
 }
 for(const p of ['gate.json','refit.json','tree.json','cnn/int8.bin','cnn/fp32.bin','cnn/kernel.wasm','cnn/infer.mjs','models.mjs','proposals.mjs','../../../data/v2/train.jsonl','../../data/train.jsonl']){
   manifest[p]=hash(root+p);
 }
 writeFileSync(root+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
}
