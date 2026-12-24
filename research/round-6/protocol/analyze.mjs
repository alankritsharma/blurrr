import {existsSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {verify} from '../freeze.mjs';
import {read,digest} from '../chrome/host.mjs';
import {critical} from '../vinayak/common.mjs';
import {focused} from '../round3/errors.mjs';
const round=6,preview=process.argv.includes('--preview');
assert(round===6);
const {root,dir,file,all,load,pr,seq,saved,score,size}=await import('../round'+round+'/common.mjs');
const gates=verify().gates;
for(const folder of ['vinayak','round3',...(round>=4?['round4']:[]),'round5','round6']){
 const path='next/'+folder+'/';
 for(const [f,h] of Object.entries(read(path+'results/freeze.json').hashes))assert.equal(digest(path+f),h,f);
}
const lock=read(dir+'freeze.json'),hash=digest(dir+'freeze.json');
assert.deepEqual(lock.all,all);
assert.equal(lock.old,digest('next/'+(round>=4?'round'+(round-1):'vinayak')+'/results/freeze.json'));
for(const d of lock.development)assert.equal(d.digest,digest(file('dev-'+d.id)));
const contributed=pr('test'),repeats=read(root+'sensitivity.json');
const rows=load('test'),sequence=seq('test'),replay=read(root+'data/test-replay.json');
const clean=new Map(rows.flatMap((r,i)=>r.spans.length?[]:[[r.pair,i]]));
assert.equal(clean.size*2,rows.length);
const p=(a,f)=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*f)-1]??Infinity;
const percentiles=a=>({p50:p(a,.5),p95:p(a,.95),p99:p(a,.99),max:Math.max(...a)});
const count=(a,f)=>a.filter(f).length,sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const valid=r=>!r.black&&r.stamp===32768+r.f;
const groups=(a,f,reduce)=>Object.fromEntries(Object.entries(Object.groupBy(a,f)).map(([k,v])=>[k,reduce(v)]));
const contact=s=>['email','address','person','phone'].includes(s.label);
const full=(r,s)=>r.output.some(o=>o.start<=s.start&&o.end>=s.end);
const safe=r=>r.spans.filter(focused).every(s=>full(r,s));
const status=(a,flag=focused)=>{
 const xs=a.flatMap(r=>r.spans.filter(flag).map(s=>full(r,s)));
 return {covered:xs.filter(Boolean).length,total:xs.length};
};
function leaks(a,target=true){
 const pre=target?'preTarget':'preInk',rx=target?'rxTarget':'rxInk';
 return {total:a.length,unknown:count(a,r=>!valid(r)),pre:count(a,r=>r[pre]>0),rx:count(a,r=>valid(r)&&r[rx]>0),
 disagreement:count(a,r=>valid(r)&&(r[pre]>0)!==(r[rx]>0))};
}
function live({records:a,elapsed,w,h}){
 assert.deepEqual([w,h],[1920,1080]);
 assert.deepEqual(a.map(r=>r.i),sequence);
 a.forEach((r,j)=>assert.equal(r.f,j));
 const activated=a.filter(valid),period=1000/30,ms=Math.max(elapsed,a.length*period);
 const episodes=replay.map(({frames,sensitive:i})=>{
   const episode=a.filter(r=>r.i===i);
   assert.equal(episode.length,frames);assert(rows[i].spans.some(focused));
   return {i,frames,label:rows[i].spans.find(focused).label,...leaks(episode)};
 });
 const summary=arr=>({total:arr.length,leaked:count(arr,e=>e.rx),unknown:count(arr,e=>e.unknown),pre:count(arr,e=>e.pre)});
 const timeline=key=>{
   const t=[0,...activated.map(r=>r[key]),ms],gaps=t.slice(1).map((v,i)=>v-t[i]).filter(g=>g>=2*period);
   return {stalls:gaps.length,worstGap:Math.max(0,...gaps),blocked:sum(gaps,g=>g-period)/ms,
      ...percentiles(a.map(r=>valid(r)?Math.max(0,r[key]-r.scheduled):Infinity)),
      delivered:percentiles(activated.map(r=>Math.max(0,r[key]-r.scheduled)))};
 };
 return {ms,frames:leaks(a),allPrivate:leaks(a,false),fps:activated.length*1000/ms,
   skipped:count(a,r=>r.skipped),black:count(a,r=>r.black&&!r.skipped),decodedBlack:count(a,r=>r.black&&r.stamp===0),
   output:timeline('release'),receiver:timeline('arrival'),episodes:summary(episodes),
   byLabel:groups(episodes,r=>r.label,summary),byDuration:groups(episodes,r=>r.frames,summary),details:episodes};
}
function assess(id){
 const run=saved(id),isOracle=id==='oracle';
 assert.equal(run.lock,hash);assert.equal(run.id,id);assert.equal(run.bytes,size(id));
 assert.equal(run.meta.isolated,true);assert.equal(run.meta.webcodecs,true);
 assert(run.started>=lock.created);
 const frames=run.bulk.flatMap(b=>{
   assert.deepEqual([b.w,b.h],[1536,128]);
   b.records.forEach((r,f)=>assert.equal(r.f,f));
   return b.records;
 });
 assert.equal(frames.length,rows.length);
 frames.forEach((r,i)=>{assert.equal(r.i,i);assert.equal(Boolean(r.goldInk),Boolean(rows[i].spans.length))});
 const target=frames.filter(r=>rows[r.i].spans.some(focused));
 const crit=frames.filter(r=>rows[r.i].spans.some(critical));
 const received=frames.filter(valid);
 const video={critical:leaks(crit.map(r=>({...r,preTarget:r.preCritical,rxTarget:r.rxCritical}))),all:leaks(frames,false),target:leaks(target),byLabel:groups(target,r=>rows[r.i].spans.find(focused).label,a=>leaks(a)),
   benignInk:1-sum(frames,r=>r.prePublic)/sum(frames,r=>r.publicInk),
   rxBenignLoss:1-sum(received,r=>r.rxPublic)/sum(received,r=>r.publicInk)};
 const result={id,name:run.name,bytes:run.bytes,setupMs:run.setupMs,meta:run.meta,started:run.started,finished:run.finished,
   sha256:digest(file(id)),video,live:live(run.live)};
 if(isOracle){assert.equal(video.all.rx+video.all.unknown+result.live.allPrivate.rx,0);return result}
 assert.equal(run.records.length,rows.length);
 const source=contributed.map((r,i)=>({...r,...run.sourceTest.records[i]}));
 assert.equal(run.sourceTest.records.length,800);
 const sourceStats=score(source);assert.deepEqual(sourceStats,run.sourceTest.stats);
 const filtered=source.map((r,i)=>({...r,spans:r.spans.filter((s,j)=>!repeats.training[i][j])}));
 result.source={stats:sourceStats,unique:status(filtered,()=>true),uniqueCritical:status(filtered,critical),parts:groups(source,r=>r.part,score)};
 const set=rows.map((r,i)=>({...r,...run.records[i],i}));
 const stats=score(set);
 assert.deepEqual(stats,run.stats);
 assert.deepEqual(stats.target,status(set));
 const describe=a=>{
   const targeted=a.filter(r=>r.spans.some(focused)),negative=a.filter(r=>!r.spans.length);
   return {password:status(a,s=>s.label==='password'),otp:status(a,s=>s.label==='otp'),target:status(a),critical:status(a,critical),
     all:status(a,()=>true),contacts:status(a,contact),clean:negative.length,alarms:count(negative,r=>r.output.length),
     pairs:count(targeted,r=>safe(r)&&!set[clean.get(r.pair)].output.length),leaks:leaks(targeted.map(r=>frames[r.i])).rx};
 };
 const failures={password:[],otp:[],alarm:[],other:[]},examples={};
 for(const r of set){
   const miss=r.spans.find(s=>focused(s)&&!full(r,s))??r.spans.find(s=>!full(r,s));
   const kind=miss?focused(miss)?miss.label:'other':!r.spans.length&&r.output.length?'alarm':'';
   if(!kind)continue;
   failures[kind].push(r.i);
   const arr=examples[kind]??=[];
   if(arr.length<8&&!arr.some(e=>e.screen===r.screen))arr.push({i:r.i,id:r.id,screen:r.screen,text:r.text,
     expected:r.spans.map(s=>r.text.slice(s.start,s.end)),masked:r.output.map(s=>r.text.slice(s.start,s.end)),targetInk:frames[r.i].rxTarget});
 }
 const languages=groups(set,r=>r.lang,describe);
 const {live:l}=result;
 const checks={critical:stats.critical.covered===stats.critical.total&&!video.critical.rx&&!video.critical.pre&&!video.target.rx&&!video.all.unknown&&!l.episodes.leaked&&!l.episodes.unknown,
   contacts:Object.values(languages).every(r=>r.contacts.covered/r.contacts.total>=gates.contactPerLanguage),
   readability:video.benignInk<=gates.benignInk&&stats.falseAlarms/stats.clean<=gates.cleanAlarmRate,
   availability:l.output.blocked<=gates.stallRate&&l.frames.unknown/l.frames.total<=gates.stallRate,
   latency:l.output.p95<=gates.p95&&l.output.p99<=gates.p99,throughput:l.fps>=gates.fps,weights:run.bytes<=gates.weights};
 return {...result,stats,checks,pass:Object.values(checks).every(Boolean),pairs:describe(set).pairs,
   languages,screens:groups(set,r=>r.screen,describe),apps:groups(set,r=>r.app,describe),failures,examples};
}
const oracle=assess('oracle');
const models=all.filter(id=>!preview||existsSync(file(id))).map(assess);
for(const m of models)assert.deepEqual(m.meta,oracle.meta);
models.sort((a,b)=>b.stats.critical.covered-a.stats.critical.covered||b.stats.target.covered-a.stats.target.covered||
 a.stats.falseAlarms-b.stats.falseAlarms||a.stats.benignMasked-b.stats.benignMasked||a.stats.p95-b.stats.p95);
const previous='wide',before=models.find(m=>m.id===previous);
function delta(a,b){
 const changes={};
 for(const kind of ['password','otp','alarm','other']){
   const x=new Set(a.failures[kind]),y=new Set(b.failures[kind]);
   changes[kind]={fixed:count([...x],i=>!y.has(i)),introduced:count([...y],i=>!x.has(i)),shared:count([...x],i=>y.has(i))};
 }
 // Matched resampling over whole layout families, keeping both languages
 // and their controls together. Repeated values in an app are correlated.
 const families=Object.keys(a.screens);
 let seed=90317;
 const draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const projection=families.map(k=>{
   const x=a.screens[k],y=b.screens[k];
   return [y.target.covered-x.target.covered,x.target.total,y.alarms-x.alarms,x.clean,y.critical.covered-x.critical.covered,x.critical.total];
 });
 const target=[],alarms=[],creds=[];
 for(let i=0;i<5000;i++){
   let c=0,n=0,f=0,t=0,cc=0,ct=0;
   for(let j=0;j<families.length;j++){
     const [dc,dn,df,dt,dcc,dct]=projection[Math.floor(draw()*families.length)];
     c+=dc;n+=dn;f+=df;t+=dt;cc+=dcc;ct+=dct;
   }
   if(ct)creds.push(100*cc/ct);if(n)target.push(100*c/n);
   if(t)alarms.push(100*f/t);
 }
 const bounds=a=>[p(a,.025),p(a,.975)];
 return {against:a.id,changes,screenGroups:families.length,deltaCriticalPP:bounds(creds),deltaTargetPP:bounds(target),deltaAlarmPP:bounds(alarms)};
}
if(before)for(const m of models)m.vsPrevious=delta(before,m);
const compare=(from,to,data,src)=>{
 const get=id=>{const run=saved(id);return src?run.sourceTest.records:run.records};
 const a=get(from),b=get(to),changes={},details=[];
 for(const [i,r] of data.entries()){
   const test=(label,x,y,span)=>{
     const k=changes[label]??={improved:0,regressed:0,stillWrong:0,bothRight:0};
     const key=x?y?'bothRight':'regressed':y?'improved':'stillWrong';
     k[key]++;
     if(key!=='bothRight')details.push({i,id:r.id,group:r.screen,lang:r.lang,label,key,span,before:a[i].output,after:b[i].output});
   };
   for(const s of r.spans){
     test(s.label,full(a[i],s),full(b[i],s),s);
     if(critical(s))test('credentials',full(a[i],s),full(b[i],s),s);
   }
   if(!r.spans.length)test('alarms',!a[i].output.length,!b[i].output.length);
 }
 const path=(src?'source':'fresh')+'-'+from+'-to-'+to+'.jsonl';
 if(!preview)writeFileSync(dir+path,details.map(r=>JSON.stringify(r)+'\n').join(''));
 return {from,to,changes,path};
};
const comparisons={};
if(!preview)for(const src of [false,true])comparisons[src?'source':'fresh']=[['wide','plus6'],['wide','recall6'],['wide','control6'],['control6','plus6']].map(([a,b])=>compare(a,b,src?contributed:rows,src));
if(before){
 const prior=saved('wide').records;
 for(const m of models){
   const rec=saved(m.id).records;let improved=0,regressed=0;
   rows.forEach((r,i)=>r.spans.filter(critical).forEach(s=>{
     const a=full(prior[i],s),b=full(rec[i],s);
     if(a&&!b)regressed++;if(b&&!a)improved++;
   }));
   assert.equal(improved-regressed,m.stats.critical.covered-before.stats.critical.covered);
   m.criticalChanges={improved,regressed};
 }
}
const summary={comparisons,overlap:repeats.trainingOverlap,round,lock:hash,created:lock.created,selected:lock.selected,previous,goals:{...gates,criticalEvents:models[0]?.stats.critical.total},oracle,models};
console.table(models.map(m=>({model:m.id,PW:m.stats.labels.password.covered,OTP:m.stats.labels.otp.covered,otherCrit:m.stats.critical.covered-m.stats.target.covered,alarms:m.stats.falseAlarms,pairs:m.pairs,ink:(100*m.video.benignInk).toFixed(2),rx:m.video.target.rx,live:m.live.episodes.leaked,unknown:m.live.frames.unknown,p95:m.stats.p95.toFixed(3)})));
writeFileSync(dir+(preview?'preview':'comparison')+'.json',JSON.stringify(summary,(_,v)=>v===Infinity?'unavailable':v,2)+'\n');
