import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {digest} from '../chrome/host.mjs';
const dir='next/round8/results/';
const rows=readFileSync('next/round7/blind/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const table=[],errors={};
for(const id of ['original','fixed','w48','w128','w192']){
 const r=JSON.parse(gunzipSync(readFileSync(dir+id+'.json.gz')));
 for(const [path,h] of Object.entries(r.hashes))assert.equal(digest(path),h);
 const s=r.stats,t=r.sourceTest.stats,b=r.bulk.flatMap(x=>x.records),l=r.live.records,a=JSON.parse(readFileSync(dir+id+'-stress.json'));
 assert.equal(b.length,1280);assert.equal(l.length,228);assert.equal(a.length,144);
 const bad=x=>x.black||x.stamp!==32768+x.f;
 assert.ok([...a,...b].every(x=>!bad(x)));
 const leaks=x=>x.filter(f=>f.rxCritical>0);
 const loss=x=>+(100*(1-x.reduce((v,f)=>v+f.rxPublic,0)/x.reduce((v,f)=>v+f.publicInk,0))).toFixed(2);
 errors[id]=leaks(b).map(f=>({id:rows[f.i].id,app:rows[f.i].app,label:rows[f.i].spans.map(s=>s.label)}));
 table.push({id,bytes:r.bytes,covered:s.critical.covered,alarms:s.falseAlarms,rx:leaks(b).length,loss:loss(b),p95:+s.p95.toFixed(3),liveLeaks:leaks(l).length,unavailable:l.filter(bad).length,target:t.critical.covered,targetFP:t.falseAlarms,stressLeaks:leaks(a).length,stressFP:a.filter(f=>!f.spans.length&&f.output.length).length,stressLoss:loss(a)});
}
console.table(table);
writeFileSync(dir+'summary.json',JSON.stringify({table,errors},null,2));
