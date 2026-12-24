import {writeFileSync} from 'node:fs';
import {saved,load,dir} from './common.mjs';
import {critical} from '../vinayak/common.mjs';
const ids=['wide','control6','plus6','recall6'],rows=load('test');
const records=Object.fromEntries(ids.map(id=>[id,saved(id).records]));
const byPair=Map.groupBy(rows.map((r,i)=>({...r,i})),r=>r.pair);
const summary=[],counts={};
for(const [pair,rs] of byPair){
 const [p,c]=rs.sort((a,b)=>b.spans.length-a.spans.length);
 const secret=p.spans.find(critical);
 if(!secret)continue;
 const models={};
 for(const id of ids){
   const output=records[id][p.i].output,clean=records[id][c.i].output;
   const complete=output.some(o=>o.start<=secret.start&&o.end>=secret.end);
   const alarm=clean.length>0;
   const group=counts[id]??={completeAndReadable:0,completeWithAlarm:0,missWithAlarm:0,missAndReadable:0};
   group[complete?alarm?'completeWithAlarm':'completeAndReadable':alarm?'missWithAlarm':'missAndReadable']++;
   models[id]={complete,alarm,output,clean};
 }
 summary.push({pair,screen:p.screen,lang:p.lang,label:secret.label,positive:p,negative:c,models});
}
writeFileSync(dir+'credential-pairs.jsonl',summary.map(x=>JSON.stringify(x)+'\n').join(''));
writeFileSync(dir+'credential-pairs.json',JSON.stringify(counts,null,2)+'\n');
console.log(counts);
