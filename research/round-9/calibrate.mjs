import {scorer,decode} from './mini/infer.mjs';
import {rows} from '../round7/fits/data.mjs';
import {score} from '../round6/common.mjs';
import {writeFileSync} from 'node:fs';
const dev=rows('dev');
const curves={},cuts={};
for(const id of process.argv.slice(2)){
 const predict=await scorer(id),tokens=dev.map(r=>predict(r.text));
 const sweep=curves[id]=[];
 for(const cut of [-3,-2.5,-2,-1.5,-1,-.5,0,.5,1,1.5,2,2.5,3,4,5,6]){
  const m=score(dev.map((r,i)=>({...r,ms:0,output:decode(tokens[i],cut,true)})));
  const {covered,total}=m.critical;
  sweep.push({cut,covered,total,publicLoss:m.benignMasked,fp:m.falseAlarms,utility:covered/total-1.5*m.benignMasked-.3*m.falseAlarms/m.clean});
 }
 const best=sweep.toSorted((a,b)=>b.utility-a.utility)[0];
 console.log(id,best);cuts[id]=best.cut;
 writeFileSync('next/round9/curves.json',JSON.stringify({cuts,curves},null,2));
}
