import {readFileSync} from 'node:fs';
import {createDetector} from '../core/index.mjs';
const data=readFileSync(new URL('./confirmation.jsonl',import.meta.url),'utf8').trim().split('\n').map(s=>JSON.parse(s));
for(const [model,expected] of [['small',[589,86]],['medium',[782,99]],['large',[781,53]]]){
 const detector=await createDetector({model});let covered=0,alarms=0,publicChars=0,loss=0,tp=0,fn=0;
 for(const {text,spans} of data){
  const marks=new Uint8Array(text.length),gold=new Uint8Array(text.length);
  for(const {start,end} of await detector.detect(text)){
   if(!(start>=0&&start<end&&end<=text.length))throw Error('Invalid span');
   marks.fill(1,start,end)
  }
  for(const {start,end} of spans){gold.fill(1,start,end);if(marks.slice(start,end).every(Boolean))covered++}
  if(!spans.length&&marks.some(Boolean))alarms++;
  gold.forEach((v,i)=>{if(v){tp+=marks[i];fn+=1-marks[i]}else{publicChars++;loss+=marks[i]}});
 }
 console.log({model,covered,alarms,publicLoss:loss/publicChars,f1:2*tp/(2*tp+fn+loss)});
 if(covered!==expected[0]||alarms!==expected[1])process.exitCode=1;
}
