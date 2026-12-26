import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {layout} from '../../extension/paint.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
for(const l of read('SHA256SUMS').trim().split('\n')){
 const [h,f]=l.split('  ');assert.equal(createHash('sha256').update(read(f)).digest('hex'),h)
}
const rows=read('test.jsonl').trim().split('\n').map(JSON.parse),replay=JSON.parse(read('test-replay.json'));
const pairs=new Map(),values=new Set();
for(const k of ['id','text'])assert.equal(new Set(rows.map(r=>r[k])).size,10000);
assert.equal(rows.length,10000);
for(const r of rows){
 const cells=layout(r.text);
 assert(cells.length>0&&cells.every(c=>c.y<120));
 if(!pairs.has(r.pair))pairs.set(r.pair,[]);
 pairs.get(r.pair).push(r);
 assert([0,1].includes(r.spans.length));
 if(!r.spans.length)continue;
 const {start,end,label}=r.spans[0];
 assert(['otp','password','api_key','link','connection','cookie','bearer'].includes(label));
 assert(start<end&&cells.some(c=>c.start===start)&&cells.some(c=>c.end===end));
 values.add(r.text.slice(start,end));
}
assert.equal(values.size,5000);assert.equal(pairs.size,5000);
for(const pair of pairs.values()){
 assert.equal(pair.length,2);
 const [pub,priv]=pair.sort((a,b)=>a.spans.length-b.spans.length);
 assert(!pub.spans.length&&priv.spans.length===1&&pub.app===priv.app&&pub.lang===priv.lang);
 const {start,end}=priv.spans[0];
 assert(pub.text.includes(priv.text.slice(start,end)));
}
assert.equal(replay.length,200);
for(const {clean,sensitive,frames} of replay){
 assert(!rows[clean].spans.length&&rows[sensitive].spans.length===1&&rows[clean].pair===rows[sensitive].pair);
 assert([1,2,3,6,30].includes(frames));
}
assert.equal(new Set(replay.map(e=>e.clean)).size,200);
console.log('Verified',pairs.size,'pairs,',replay.length,'episodes.');
