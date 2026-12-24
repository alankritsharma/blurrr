import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=f=>readFileSync(f,'utf8'),json=f=>JSON.parse(read(f));
const rows=read('data/test.jsonl').trimEnd().split('\n').map(JSON.parse);
const {models,lock}=json('results/comparison.json');
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
assert.equal(lock,digest('results/freeze.json'));
for(const [f,h] of Object.entries(json('results/demo-manifest.json').hashes))assert.equal(digest('extension/'+f),h);
const root='failure-analysis/';
mkdirSync(root,{recursive:true});
const exportSet=(name,values,compress=true)=>{
 const body=values.map(r=>JSON.stringify(r)+'\n').join('');
 const dest=root+name+'.jsonl'+(compress?'.gz':'');
 if(process.argv.includes('--check'))assert.equal(compress?gunzipSync(readFileSync(dest)).toString():read(dest),body,dest);
 else writeFileSync(dest,compress?gzipSync(body):body);
};
const sets={},comparisons=rows.map((r,i)=>({...r,i,models:{}})),leaders=[],live=[],summary=[];
const put=(key,o)=>(sets[key]??=[]).push(o);
function ranges(text,condition){
 const out=[];
 for(let i=0;i<text.length;){
  if(!condition(i)){i++;continue}
  const start=i++;while(i<text.length&&condition(i))i++;
  out.push({start,end:i,text:text.slice(start,i)});
 }
 return out;
}
for(const {id,sha256,stats,video} of models){
 const f='results/'+id+'.json.gz';
 assert.equal(digest(f),sha256);
 const d=JSON.parse(gunzipSync(readFileSync(f)));
 assert.equal(d.lock,lock);assert.equal(d.id,id);
 const frames=d.bulk.flatMap(b=>b.records);
 assert.equal(frames.length,rows.length);assert.equal(d.records.length,rows.length);
 const counts={id,missed:0,partial:0,alarms:0,extra:0,password:0,otp:0,receiver:0};
 for(const [i,{output}] of d.records.entries()){
   const r=rows[i],{text,spans}=r,b=frames[i];assert.equal(b.i,i);
   const covered=(a,j)=>a.some(o=>o.start<=j&&j<o.end);
   const gaps=ranges(text,j=>covered(spans,j)&&!covered(output,j));
   const extra=ranges(text,j=>covered(output,j)&&!covered(spans,j));
   const missed=[];
   for(const s of spans){
     const left=gaps.filter(g=>s.start<g.end&&s.end>g.start);
     if(!left.length)continue;
     const partial=output.some(o=>o.start<s.end&&o.end>s.start);
     missed.push({...s,value:text.slice(s.start,s.end),partial});
     counts.missed++;counts.partial+=+partial;
     if(['password','otp'].includes(s.label))counts[s.label]++;
   }
   const alarm=!spans.length&&output.length>0;
   counts.alarms+=+alarm;counts.extra+=+(!!spans.length&&!!extra.length);
   const unknown=b.stamp!==32768+b.f;
   const leak=!unknown&&b.rxInk>0;
   counts.receiver+=+leak;
   comparisons[i].models[id]={output,missed:missed.map(s=>s.label),extra:!!extra.length,alarm,leak,unknown};
   if(!missed.length&&!extra.length&&!leak&&!unknown)continue;
   const issue={model:id,i,...r,output,missed,gaps,extra,alarm,decoded:{leak,unknown,rxInk:b.rxInk,rxTarget:b.rxTarget}};
   if(missed.length)put('incomplete',issue);
   for(const label of new Set(missed.map(s=>s.label)))put('miss-'+label,issue);
   if(missed.some(s=>s.partial))put('partial',issue);
   if(alarm)put('clean-alarms',issue);
   if(spans.length&&extra.length)put('extra-on-private',issue);
   if(leak||unknown)put('receiver',issue);
   if(id==='wide'&&missed.some(s=>['password','otp'].includes(s.label)))leaders.push(issue);
 }
 for(const b of d.live.records)if(b.rxInk||b.black||b.stamp!==32768+b.f)
   live.push({model:id,...rows[b.i],frame:b});
 assert.equal(counts.missed,stats.total-stats.covered);
 assert.equal(counts.alarms,stats.falseAlarms);
 assert.equal(counts.receiver,video.all.rx);
 for(const key of ['password','otp'])assert.equal(counts[key],stats.labels[key].total-stats.labels[key].covered);
 summary.push(counts);
}
const disagreements=comparisons.filter(r=>new Set(Object.values(r.models).map(m=>JSON.stringify(m.output))).size>1);
exportSet('disagreements',disagreements);
exportSet('wide-target-misses',leaders,false);
exportSet('live-frames',live);
for(const [k,v] of Object.entries(sets))exportSet(k,v);
const csv=[Object.keys(summary[0]),...summary.map(Object.values)].map(a=>a.join(',')).join('\n')+'\n';
if(process.argv.includes('--check'))assert.equal(read(root+'counts.csv'),csv);
else writeFileSync(root+'counts.csv',csv);
console.log(models.length,'models',disagreements.length,'disagreements',leaders.length,'wide target misses',live.length,'live frames');
