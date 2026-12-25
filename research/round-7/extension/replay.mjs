import {launch,digest,read} from '../../chrome/host.mjs';
import {schedule} from './schedule.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const root='next/round7/stream/',family=process.argv.includes('--fallback')?'fallback':'selected',out=root+'results/'+family+'-';
const pack=read(out+'manifest.json');
for(const [path,hash] of Object.entries(pack.hashes))assert.equal(digest(pack.out+path),hash);
const rows=schedule(),sequence=rows.map((_,i)=>i);
for(let f=0;f<rows.length;f+=16)if(!rows[f].field) for(let d=0;d<4;d++) assert.deepEqual(rows[f+d].observation,rows[f+8+d].observation);
const methods=['raw','all','oracle','immediate','until-complete','cue','learned','no-meta'];
const order=['until-complete','learned','no-meta','raw','cue','oracle','immediate','all'];
assert.deepEqual(order.slice().sort(),methods.slice().sort());
const lock={pack:digest(out+'manifest.json'),files:Object.fromEntries(['replay.mjs','schedule.mjs','video.mjs','train.mjs','../../extension/paint.mjs'].map(k=>[k,digest(root+k)])),order};
writeFileSync(out+'replay-lock.json',JSON.stringify(lock,null,2));
const {browser,page,meta}=await launch(false);
const report={meta,lock,rows:rows.length,episodes:rows.length/8,results:{}};
function pct(a,b){return +(100*a/b).toFixed(2)}
const quantile=(a,p)=>a.sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
try{
 await page.evaluate(async({root,dir})=>{
   const {create}=await import('/'+dir+'model.mjs');
   const {readField,decide}=await import('/'+dir+'policy.mjs');
   const weights=(await(await fetch('/'+dir+'policy.json')).json()).weights;
   const detector=await create();
   for(let i=0;i<60;i++)detector('Sample value '+i+' for a menu');
   const el=document.createElement('input'),label=document.createElement('label');
   el.id=label.htmlFor='test-field';document.body.append(label,el);
   window.detect=o=>{
     el.type=o.type;el.autocomplete=o.autocomplete;el.value=o.value;
     el.setAttribute('aria-description',o.role);el.setAttribute('aria-busy',String(!o.complete));
     label.textContent=o.label;
     const x=readField(el);
     if(window.mode==='no-meta')Object.assign(x,{type:'text',label:'',autocomplete:'off'});
     const result=window.mode==='all'?{action:'MASK',out:[{start:0,end:500}]}:
       window.mode==='raw'?{action:'SHOW',out:[]}:decide(x,weights,detector,window.mode==='no-meta'?'learned':window.mode);
     window.events.push(result);
     return result.out;
   };
   window.play=(await import('/'+root+'video.mjs')).video;
 },{root,dir:pack.out});
 for(const mode of order){
   const run=await page.evaluate(async({rows,sequence,mode})=>{
     window.mode=mode;window.events=[];
     const v=await window.play({rows,sequence,dynamic:true,control:mode==='oracle'?'oracle':'model'});
     return {...v,events:window.events};
   },{rows,sequence,mode});
   writeFileSync(out+mode+'.json.gz',gzipSync(JSON.stringify({mode,rows,run})));
   const seen=new Set(),leaked=new Set(),first=new Set(),unknown=new Set(),wrong=new Set();
   let ink=0,lost=0,frames=0,exposed=0,publicRows=0,fullyRestored=0,finalClean=0,bad=0,wait=0;
   const delays=[],receive=[];
   for(const r of run.records){
     const x=rows[r.i],valid=!r.black&&r.stamp===(32768|r.f);
     if(!valid)bad++;
     delays.push(valid?r.release-r.scheduled:Infinity);
     receive.push(valid?r.arrival-r.scheduled:Infinity);
     if(x.secret){
       seen.add(x.pair);frames++;
       if(!valid)unknown.add(x.pair);
       else if(r.rxCritical){leaked.add(x.pair);exposed++;if(x.step===0)first.add(x.pair)}
     }
     if(!x.secret){
       ink+=r.publicInk??run.records.find(o=>rows[o.i].text===x.text&&o.publicInk)?.publicInk??0;
       if(valid){lost+=r.publicInk-r.prePublic}else lost+=r.publicInk??0;
       if(x.step>=(x.field?0:4)){
         publicRows++;
         if(valid&&r.prePublic===r.publicInk)fullyRestored++;else wait++;
       }
       if(x.step===7&&valid&&r.prePublic===r.publicInk)finalClean++;
     }
   }
   report.results[mode]={leakingEpisodes:leaked.size,firstFrameLeaks:first.size,leakedFrames:exposed,
     privateFrames:frames,unknownPrivateEpisodes:unknown.size,unavailable:bad,privateEpisodes:seen.size,
     completePublicEnd:finalClean,afterEvidence:publicRows,afterEvidenceHeldFrames:wait,extraHoldMsPerPublic:+(wait/12*1000/30).toFixed(2),
     publicInkLossPct:run.records.some(r=>r.skipped)?null:pct(lost,ink),
     fps:+((rows.length-bad)/(run.elapsed/1000)).toFixed(2),outputP95:quantile(delays,.95),outputP99:quantile(delays,.99),rxP95:quantile(receive,.95)};
   console.log(mode,report.results[mode]);
   writeFileSync(out+'replay.json',JSON.stringify(report,null,2)+'\n');
 }
 assert.equal(report.results.raw.leakingEpisodes,12);
 assert.equal(report.results.oracle.leakingEpisodes,0);
 assert.equal(report.results.all.leakingEpisodes,0);
 assert.equal(report.results.all.completePublicEnd,0);
} finally {await browser.close()}
