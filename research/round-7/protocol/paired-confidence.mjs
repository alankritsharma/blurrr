import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const root='next/round7/';
const rows=readFileSync(root+'blind/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const runs=id=>JSON.parse(gunzipSync(readFileSync(root+'results/'+id+'.json.gz'))).records;
const credentials=new Set(['password','otp','api_key','bearer','cookie','connection','link','private_key']);
const wide=runs('wide');
const family=Object.values(Object.groupBy(rows.map((r,i)=>({...r,i})),r=>r.screen));
let seed=911;
const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const bound=x=>[x.slice().sort((a,b)=>a-b)[125],x.slice().sort((a,b)=>a-b)[4874]];
const full=(records,i,s)=>records[i].output.some(o=>o.start<=s.start&&o.end>=s.end);
const output={baseline:'wide',resamples:5000,groups:family.length,models:{}};
for(const id of ['recall6','refit7','refit-anchors7','fusion7','fusion-wide7']){
 const candidate=runs(id);
 const groups=family.map(f=>{
  const count={total:0,diff:0,alarms:0,clean:0};
  for(const r of f){
   for(const s of r.spans.filter(s=>credentials.has(s.label))){
    count.total++;
    count.diff+=Number(full(candidate,r.i,s))-Number(full(wide,r.i,s));
   }
   if(!r.spans.length){
    count.clean++;
    count.alarms+=Number(!!candidate[r.i].output.length)-Number(!!wide[r.i].output.length);
   }
  }
  return count;
 });
 const recall=[],alarms=[];
 for(let i=0;i<5000;i++){
  let a=0,b=0,c=0,d=0;
  for(let j=0;j<groups.length;j++){
   const k=groups[Math.floor(next()*groups.length)];
   a+=k.diff;b+=k.total;c+=k.alarms;d+=k.clean;
  }
  recall.push(100*a/b);alarms.push(100*c/d);
 }
 output.models[id]={credentialDeltaPP95:bound(recall),alarmDeltaPP95:bound(alarms)};
}
writeFileSync(root+'results/paired-confidence.json',JSON.stringify(output,null,2)+'\n');
