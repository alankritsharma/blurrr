import {candidates} from '../../tree/infer.mjs';
import {rows,root,critical} from './data.mjs';
import {readFileSync,openSync,writeSync,closeSync,writeFileSync,mkdirSync} from 'node:fs';
const cache=root+'.cache/';
mkdirSync(cache,{recursive:true});
const summary={};
for(const split of ['train','dev']){
 const width=candidates('hi').parts[0].features.length+2;
 const fd=openSync(cache+split+'.bin','w');
 const sources=split==='train'?[['legacy','data/v2/train.jsonl'],['paired','next/data/train.jsonl'],['contributed',null]]:[['contributed',null]];
 const buf=new Uint16Array(width*1024);
 let n=0;
 const flush=()=>{writeSync(fd,buf.subarray(0,n));n=0};
 const count=summary[split]={width};
 for(const [name,path] of sources){
   const items=path?readFileSync(path,'utf8').trim().split('\n').map(JSON.parse):rows(split);
   count[name]=0;
   for(const r of items)for(const p of candidates(r.text).parts){
     const hit=r.spans.find(s=>s.start<p.end&&s.end>p.start);
     buf[n++]=+!!hit;
     buf[n++]=(hit&&(critical(hit)||hit.critical)?4:1)*(name==='contributed'?3:1);
     buf.set(p.features,n);n+=width-2;
     if(n===buf.length)flush();
     count[name]++;
   }
 }
 flush();closeSync(fd);
}
writeFileSync(cache+'features.json',JSON.stringify(summary,null,2));
