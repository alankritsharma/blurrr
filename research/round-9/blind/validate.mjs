import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {layout} from '../../extension/paint.mjs';
function read(path){return fs.readFileSync(new URL(path,import.meta.url),'utf8')}
for(const line of read('SHA256SUMS').trim().split('\n')){
 const [hex,file]=line.split('  ');
 assert.equal(createHash('sha256').update(read(file)).digest('hex'),hex);
}
const rows=read('test.jsonl').trimEnd().split('\n').map(JSON.parse),replay=JSON.parse(read('test-replay.json'));
const pairs=new Map(),values=new Set();
assert.equal(rows.length,6000);
for(const field of ['id','text'])assert.equal(new Set(rows.map(r=>r[field])).size,6000);
for(const r of rows){
 assert(['en','de'].includes(r.lang));
 assert([0,1].includes(r.spans.length));
 assert.equal(r.id,r.pair+(r.spans.length?'-private':'-public'));
 const cells=layout(r.text);
 for(const s of r.spans){
  assert(Number.isInteger(s.start)&&Number.isInteger(s.end)&&s.start>=0&&s.start<s.end&&s.end<=r.text.length);
  assert(cells.some(c=>c.start===s.start)&&cells.some(c=>c.end===s.end));
  const value=r.text.slice(s.start,s.end);
  assert(value.trim()===value&&!values.has(value));
  values.add(value);
 }
 if(!pairs.has(r.pair))pairs.set(r.pair,[]);
 pairs.get(r.pair).push(r);
}
assert.equal(pairs.size,3000);
assert.equal(values.size,3000);
for(const a of pairs.values()){
 assert.equal(a.length,2);
 const [p,c]=a.sort((x,y)=>y.spans.length-x.spans.length);
 assert.equal(p.spans.length,1);assert.equal(c.spans.length,0);
 const [s]=p.spans;
 assert(c.text.includes(p.text.slice(s.start,s.end)));
 for(const field of ['lang','app','screen'])assert.equal(p[field],c[field]);
}
for(const lang of ['en','de'])assert.equal(rows.filter(r=>r.lang===lang).length,3000);
assert.equal(replay.length,20);
assert.equal(new Set(replay.map(e=>e.sensitive)).size,20);
for(const {sensitive,clean,frames} of replay){
 assert.equal(rows[sensitive].spans.length,1);
 assert.equal(rows[clean].spans.length,0);
 assert.equal(rows[sensitive].pair,rows[clean].pair);
 assert(Number.isInteger(frames)&&frames>0);
}
console.log('Verified',pairs.size,'pairs,',replay.reduce((n,x)=>n+3+x.frames,0),'frames.');
