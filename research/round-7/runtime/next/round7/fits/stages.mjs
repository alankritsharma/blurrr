// Diagnostic only. No selection or parameter changes. Counts are by secret.
import {root,rows,read,critical} from './data.mjs';
import {writeFileSync} from 'node:fs';
import {makeProposals as old,rank} from '../../round3/gate.mjs';
import {makeProposals as retrained} from './proposals.mjs';
import {refine} from '../../round6/infer.mjs';
const coverage=(set,gold)=>{
 const mask=new Uint8Array(gold.end-gold.start);
 for(const p of set){
   const start=Math.max(p.start,gold.start),end=Math.min(p.end,gold.end);
   if(end>start)mask.fill(1,start-gold.start,end-gold.start);
 }
 return mask.includes(0)?(mask.includes(1)?'partial':'missing'):'complete';
};
const dev=rows('dev'), results={};
for(const id of ['recall6','gate7','refit7']){
 const refit=id==='refit7';
 const tree=read(root+(refit?'tree.json':'../../vinayak/varied/model.json'));
 const model=read(root+({recall6:'../../round6/plus.json',gate7:'gate.json',refit7:'refit.json'})[id]);
 const gen=await (refit?retrained:old)(tree);
 const table=results[id]={};
 for(const r of dev){
   const proposed=gen(r.text),final=refine(r.text,rank(proposed,model),true);
   for(const hit of r.spans.filter(critical)){
     const before=coverage(proposed,hit),after=coverage(final,hit);
     const prefix=r.id.startsWith('v3r4-');
     const slices=['all',...(prefix?['round4',hit.label]:[])];
     if(prefix&&hit.label==='password'&&r.text.slice(hit.start,hit.end).includes(' '))slices.push('spaces');
     for(const slice of slices){
       const cell=table[slice]??={before:{},final:{},transitions:{}};
       for(const [k,v] of [['before',before],['final',after],['transitions',before+'-'+after]])cell[k][v]=(cell[k][v]??0)+1;
     }
   }
 }
 console.log(id,table.round4);
}
writeFileSync(root+'stages.json',JSON.stringify(results,null,2)+'\n');
