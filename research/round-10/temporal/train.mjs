import {event,features,risk} from './sequences.mjs';
import {writeFileSync} from 'node:fs';
const seq=Array.from({length:5000},(_,i)=>event(Math.floor(i/2),i%2===0));
writeFileSync('train.jsonl',seq.map(x=>JSON.stringify(x)).join('\n')+'\n');
const model={w:features(seq[0]).map(()=>0),cut:.15}; // fixed asymmetric warning threshold
for(let step=0;step<350;step++){
 const g=model.w.map(()=>0);
 for(const e of seq){
  const err=risk(e,model)-Number(e.future==='protect');
  features(e).forEach((x,i)=>g[i]+=err*x);
 }
 model.w=model.w.map((w,i)=>w-.9*(g[i]/seq.length+.0001*w));
}
console.log(model);
writeFileSync('policy.json',JSON.stringify(model,null,2));
