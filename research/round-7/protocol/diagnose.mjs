import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const root='next/round7/';
const load=id=>JSON.parse(gunzipSync(readFileSync(root+'results/'+id+'.json.gz')));
const reads=file=>readFileSync(root+file,'utf8').trim().split('\n').map(JSON.parse);
const critical=s=>['password','otp','api_key','bearer','cookie','connection','link','private_key'].includes(s.label);
const report={};
for(const [kind,path] of [['blind','blind/test.jsonl'],['PR9','v3/data/test-round4.jsonl']]){
 const examples=reads(path), ids=['wide','recall6','refit7','refit-anchors7','mini-span','mini-paired','mini-distill','fusion-wide7'];
 const result={};
 for(const id of ids){
  const run=load(id),predictions=kind==='blind'?run.records:run.sourceTest.records;
  const counts={},failures=[];
  const subsets=s=>s.label==='password'?[s.label,...(s.value.includes(' ')?['multiwordPassword']:[]),...(s.value.trim().split(/\s+/).length>=12?['longPassword']:[])]:[s.label];
  for(const [i,row] of examples.entries()){
   const out=predictions[i].output;
   for(const span of row.spans.filter(critical)){
    const value=row.text.slice(span.start,span.end);
    const complete=out.some(o=>o.start<=span.start&&o.end>=span.end);
    const touched=out.some(o=>o.start<span.end&&o.end>span.start);
    const key=complete?'complete':touched?'partial':'untouched';
    for(const category of subsets({...span,value})){
     const bucket=counts[category]??={complete:0,partial:0,untouched:0,total:0};
     bucket[key]++;bucket.total++;
    }
    if(!complete)failures.push({id:row.id,screen:row.screen,part:row.part,label:span.label,kind:key,text:row.text,span,output:out});
   }
  }
  result[id]={counts,failures};
 }
 report[kind]=result;
}
writeFileSync(root+'results/error-analysis.json',JSON.stringify(report,null,2)+'\n');
