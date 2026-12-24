import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const read=path=>JSON.parse(readFileSync(path));
const rows=split=>['','-round2'].flatMap(suffix=>readFileSync('../../../v3/data/'+split+suffix+'.jsonl','utf8').trim().split('\n').map(JSON.parse));
const critical=s=>['api_key','password','otp','cookie','bearer','connection','link','private_key'].includes(s.label);
import {makeProposals} from '../round3/gate.mjs';
const gen=await makeProposals(read('next/vinayak/varied/model.json'));
const dir='next/round6/.cache/';
mkdirSync(dir,{recursive:true});
for(const split of ['train','dev','pr']){
 const data=[],info={};let width=0;
 for(const r of split==='pr'?readFileSync('../../../v3/data/train-round3.jsonl','utf8').trim().split('\n').map(JSON.parse):rows(split)){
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
