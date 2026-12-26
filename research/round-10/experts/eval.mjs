import {create,propose} from './index.mjs';
import {probability} from '../../../tiny.mjs';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
const detect=await create(),rows=f=>fs.readFileSync(f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const net={};for(const k of ['otp','password'])net[k]=JSON.parse(fs.readFileSync(k+'.json'));
const dev=rows('dev'),v3=['','-round2','-round3','-round4'].flatMap(s=>rows('../../round7/v3/data/dev'+s)),run=JSON.parse(gunzipSync(fs.readFileSync('../../round9/results/noVerifier.gz')));
const report={};
for(const [id,set,key] of [['dev',dev],['v3dev',v3],['r9',rows('../../round9/blind/test'),'blind'],['r7',rows('../../round7/blind/test'),'main'],['target',rows('../../round7/v3/data/test-round4'),'target']]){
 report[id]={};let shown=0;
 for(const mode of ['rules','otp','password','both']){
  let candidates=0,total=0,alarms=0,clean=0,covered=0,extras=0,baseCovered=0;
  for(const [i,r] of set.entries()){
   const base=key?run[key][i].output:[],out=detect(r.text,base,mode);
   const privateSpans=r.spans.filter(s=>['password','otp','api_key','bearer','link','cookie','connection','private_key'].includes(s.label)),contains=(o,s)=>o.start<=s.start&&s.end<=o.end;
   if(!r.spans.length){clean++;if(!base.length&&out.length)alarms++}
   let added=0;
   for(const g of privateSpans){total++;baseCovered+=+base.some(o=>contains(o,g));covered+=+out.some(o=>contains(o,g))}
   for(const p of out)for(let k=p.start;k<p.end;k++)if(r.text[k].trim()&&![...r.spans,...base].some(s=>s.start<=k&&k<s.end))added++;
   extras+=added;
   if(mode==='both'&&key&&shown<4&&(added>0||privateSpans.some(g=>!out.some(o=>contains(o,g))))){
    shown++;console.log(id,r.text,r.spans,base,out,propose(r.text).map(s=>[r.text.slice(s.start,s.end),probability(net[s.kind],s.f)]));
   }
  }
  report[id][mode]={total,baseCovered,covered,alarms,clean,extras};
 }
 console.log(id,report[id].both);
}
fs.writeFileSync('evaluation.json',JSON.stringify(report,null,2));
