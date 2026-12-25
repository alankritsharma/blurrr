import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {rows,critical,root,read} from './data.mjs';
const refit=process.argv[2]==='refit';
const {makeProposals}=await import(refit?'./proposals.mjs':'../../round3/gate.mjs');
const gen=await makeProposals(read(refit?root+'tree.json':'next/vinayak/varied/model.json'));
const dir=root+'.cache/'+(refit?'refit/':'gate/');
mkdirSync(dir,{recursive:true});
for(const split of ['train','dev']){
 const data=[],info={};let width=0;
 for(const r of rows(split)){
   for(const p of gen(r.text)){
     const hits=r.spans.filter(s=>s.start<p.end&&s.end>p.start);
     const overlap=hits.reduce((n,s)=>n+Math.min(s.end,p.end)-Math.max(s.start,p.start),0);
     const risk=hits.some(critical);
     const good=risk||overlap>=0.5*(p.end-p.start);
     const weight=risk?4:(!r.spans.length?3:1);
     data.push(+good,weight,...p.features);width=p.features.length+2;
     const key=(p.source?'byte':'tree')+(good?'True':'False');
     info[key]=(info[key]??0)+1;
   }
 }
 writeFileSync(dir+split+'.bin',new Float32Array(data));
 writeFileSync(dir+split+'.json',JSON.stringify({width,info}));
 console.log(split,width,info);
}
