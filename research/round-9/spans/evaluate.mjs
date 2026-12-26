import fs from 'node:fs';
import assert from 'node:assert/strict';
import {generate,rows} from './data.mjs';
import {create} from './index.mjs';
import {makeDetector} from '../../round8/models.mjs';
const detector=await makeDetector('fixed'),refiner=await create(),summary={};
for(const [name,examples] of [['v3',rows('dev')],['synthetic',generate('dev')]]){
 const masks=examples.map(r=>detector(r.text));
 for(const mode of ['fixed','candidate','boundary','both']){
  let covered=0,total=0,falseScreens=0,clean=0,publicChars=0;
  let samples=[];
  for(const [i,{text,spans}] of examples.entries()){
   const prev=masks[i],pred=mode==='fixed'?prev:refiner(text,prev,mode);
   assert(prev.every(s=>pred.some(y=>y.start<=s.start&&y.end>=s.end)));
   if(!spans.length){clean++;if(pred.length)falseScreens++;if(!prev.length&&pred.length)samples.push(text)}
   for(const s of spans.filter(x=>['password','otp','api_key','bearer','connection','private_key','cookie','link'].includes(x.label))){
    total++;covered+=+pred.some(y=>y.start<=s.start&&y.end>=s.end);
   }
   for(const p of pred)for(let k=p.start;k<p.end;k++)if(text[k]?.trim()&&!spans.some(x=>x.start<=k&&x.end>k))publicChars++;
  }
  if(mode==='both')console.log(samples.slice(0,8));
  summary[name+'-'+mode]={covered,total,falseScreens,clean,publicChars};
 }
}
console.table(summary);
fs.writeFileSync('dev.json',JSON.stringify(summary,null,2));
