import {create} from './context.mjs';
import {specs,makePanel} from './fixtures.mjs';
import {video} from '../../round6/video.mjs';
function summarize(rows,frames){
 const sum=k=>frames.reduce((n,f)=>n+(f[k]??0),0);
 const missing=frames.filter(f=>f.black||f.stamp!==32768+f.f).length;
 return {frames:frames.length,private:frames.filter(f=>rows[f.i].spans.length).length,leaks:frames.filter(f=>f.rxCritical>0).length,
  cleanAlarms:frames.filter(f=>!rows[f.i].spans.length&&rows[f.i].output?.length).length,missing,publicInkLoss:1-sum('rxPublic')/sum('publicInk')};
}
export async function run(id){
 const detector=await (await import('../models.mjs')).makeDetector(id);
 const mount=makePanel(),modes=['text','metadata','layout','tree','graph'],augment={};
 for(const m of modes)augment[m]=await create(m);
 const cases=specs('test'),events=specs('events'),data={cases,events,modes:{}};
 for(const m of modes)data.modes[m]={};
 for(const [name,examples] of [['stat',cases],['unpaced',events]]){
  const unique=[],mapping={},measurements={},inputs=[];
  for(const m of modes){mapping[m]=[];measurements[m]=[]}
  for(const spec of examples){
   const {view,spans}=mount(spec),text=view.text;
   const base=await detector(text);
   inputs.push({text,spans});
   const seen=new Map();
   for(const m of modes){
    const t=performance.now(),output=augment[m](view,base);
    measurements[m].push(performance.now()-t);
    const key=JSON.stringify(output.map(s=>[s.start,s.end]));
    if(!seen.has(key)){seen.set(key,unique.length);unique.push({text,spans,output})}
    mapping[m].push(seen.get(key));
   }
  }
  const records=[];
  for(let i=0;i<unique.length;i+=200){
   const rows=unique.slice(i,i+200);
   const v=await video({rows,sequence:rows.map((_,j)=>j)});
   records.push(...v.records);
  }
  data[name]={inputs,mapping,predictions:unique.map(u=>u.output),records};
  for(const m of modes){
   const frames=mapping[m].map((k,i)=>({...records[k],i})),rows=mapping[m].map(k=>unique[k]);
   const summary=summarize(rows,frames),stats=data.modes[m];
   if(name==='stat'){
    stats.summary=summary;
    stats.adapterP95ms=measurements[m].sort((a,b)=>a-b)[Math.ceil(examples.length*.95)-1];
    stats.bySource=Object.fromEntries([...new Set(examples.map(s=>s.layout))].map(l=>[l,summarize(rows,frames.filter(f=>examples[f.i].layout===l))]));
   }else stats.unpaced=summary;
  }
 }
 // Independently run a balanced subset of 20 transitions per mode at 30 fps.
 for(const m of modes){
  const subset=events.slice(0,60);
  let frame=-1;
  const rows=subset.map((s,i)=>{
   const {view,spans}=mount(s);
   return {spans,get text(){frame=i;return view.text}};
  });
  window.detect=async t=>{
   const i=frame, {view}=mount(subset[i]);
   if(view.text!==t)throw Error('Live snapshot diverged');
   return rows[i].output=augment[m](view,await detector(view.text));
  };
  const live=await video({rows,sequence:rows.map((_,i)=>i),dynamic:true});
  data.modes[m].replay=summarize(rows,live.records);
  data.modes[m].live=live;
 }
 return data;
}
