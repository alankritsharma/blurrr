import {units} from '../../round8/mini/token.mjs';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p));
const tr=read('../round7/.cache/train.json');
const hard=new Set(read('../round9/verifier/.cache/train.json').filter(r=>r.p.length&&!r.spans.length).map(x=>x.text));
const pairs=fs.readFileSync('../round9/spans/.cache/train-pairs.jsonl','utf8').trim().split('\n').map(JSON.parse);
function add(r,pair=''){
 const ts=units(r.text);
 if(ts.length>128)return;
 const t=ts.map(x=>{
 const g=r.spans.find(y=>x.end>y.start&&x.start<y.end);
 return [...x.ids,+!!g,+(!!g&&x.start<=g.start),+(!!g&&x.end>=g.end),+!!g,-1];
 });
 tr.push(['train-round4',pair,t]);
}
pairs.forEach((r,i)=>add(r,'new-'+Math.floor(i/2)));
for(const text of hard)add({text,spans:[]});
console.log(tr.length,hard.size);
fs.writeFileSync('.cache/train.json',JSON.stringify(tr));
