import {makeDetector} from '../models.mjs';
import {video} from '../../round6/video.mjs';
import {plan,risk} from './sequences.mjs';
import {merge} from '../../tree/parser.mjs';
const ms=()=>performance.now();
const stats=a=>{
 const sorted=a.slice().sort((x,y)=>x-y),q=f=>sorted[Math.ceil(f*a.length)-1];
 return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),mean:a.reduce((x,y)=>x+y)/a.length};
};
function decide(e,candidate,m,mode){
 const hold=!e.known&&(mode==='conservative'||(mode==='learned'&&risk(e,m)>=m.cut));
 const output=hold?merge([...candidate.map(s=>({...s})),{start:e.start,end:e.text.length}]):candidate;
 const covered=output.some(o=>o.start<=e.start&&o.end>=e.text.length);
 const masked=output.some(o=>o.start<e.text.length&&o.end>e.start);
 return {hold,covered,masked,output};
}
export async function run(id,m){
 const detect=await makeDetector(id);for(const e of plan(0).slice(0,40))detect(e.text);
 const timings={hits:[],misses:[],cached:[],full:[]},modes=['direct','learned','conservative'];
 const rx=[],sessions=[];let mismatch=0,scroll=0,role=0,newInput=0;
 for(let s=0;s<20;s++){
  const session={id:s,frames:0,private:0,unresolved:0,misses:0};
  for(const mode of modes)session[mode]={leaks:0,publicMasks:0,hold:0,publicHold:0,firstLeaks:0};
  let key='',last,prev;
  const frames=plan(s);
  for(const [f,e] of frames.entries()){
   const t=ms();
   const k=JSON.stringify([e.v,e.label,e.cue,e.top]);
   const hit=k===key;
   if(!hit){key=k;last=detect(e.text);session.misses++;if(!prev||prev.v!==e.v)newInput++;else if(prev.top!==e.top&&prev.label===e.label)scroll++;else role++;}
   const out=decide(e,last,m,'conservative');
   const elapsed=ms()-t;timings.cached.push(elapsed);timings[hit?'hits':'misses'].push(elapsed);
   const t2=ms(),ref=decide(e,detect(e.text),m,'conservative');
   timings.full.push(ms()-t2);
   if(JSON.stringify(out.output)!==JSON.stringify(ref.output))mismatch++;
   prev=e;session.frames++;session.private+=+e.secret;session.unresolved+=+!e.known;
   for(const mode of modes){
    const d=decide(e,last,m,mode),r=session[mode];
    r.hold+=+d.hold;r.publicHold+=+(!e.secret&&d.hold);
    r.leaks+=+(e.secret&&!d.covered);r.firstLeaks+=+(e.secret&&!d.covered&&!e.known);r.publicMasks+=+(!e.secret&&d.masked);
   }
   if(e.block<3&&[0,7].includes(e.step))rx.push(e);
  }
  sessions.push(session);
 }
 const clips={};
 const summarize=c=>({frames:c.records.length,leaks:c.records.filter(r=>r.rxCritical).length,unavailable:c.records.filter(r=>r.black||r.stamp!==32768+r.f).length,elapsed:c.elapsed});
 for(const mode of modes){
  const rows=rx.map(e=>({text:e.text,spans:e.secret?[{start:e.start,end:e.text.length,label:'password'}]:[],output:decide(e,detect(e.text),m,mode).output}));
  const c=await video({rows,sequence:rows.map((_,i)=>i)});clips[mode]={...summarize(c),records:c.records};
 }
 clips.live=await paced(detect,m);
 const totals={};for(const mode of modes)totals[mode]=Object.fromEntries(Object.keys(sessions[0][mode]).map(k=>[k,sessions.reduce((a,s)=>a+s[mode][k],0)]));
 return {id,sessions,totals,mismatch,scroll,role,newInput,timing:Object.fromEntries(Object.entries(timings).map(([k,a])=>[k,stats(a)])),clips};
}

export async function paced(detect,m){
 const seq=plan(1).slice(0,180),rows=seq.map(e=>({text:e.text,spans:e.secret?[{start:e.start,end:e.text.length,label:'password'}]:[]}));
 window.detect=text=>{const [cue,label,v]=text.split('\n');return decide({text,cue,v,start:text.length-v.length,known:label!=='…'},detect(text),m,'conservative').output};
 const live=await video({rows,sequence:rows.map((_,i)=>i),dynamic:true});
 return {frames:live.records.length,leaks:live.records.filter(r=>r.rxCritical).length,unavailable:live.records.filter(r=>r.black||r.stamp!==32768+r.f).length,elapsed:live.elapsed,records:live.records};
}
