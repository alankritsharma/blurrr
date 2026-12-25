import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {read,digest} from '../chrome/host.mjs';
import {critical} from '../vinayak/common.mjs';
import {score} from '../round3/common.mjs';
const root='next/round7/', dir=root+'results/', lock=read(dir+'freeze.json'), lockId=digest(dir+'freeze.json');
const rows=fs.readFileSync(root+'blind/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const source=fs.readFileSync(root+'v3/data/test-round4.jsonl','utf8').trim().split('\n').map(JSON.parse);
const replay=read(root+'blind/test-replay.json'),sequence=replay.flatMap(p=>[p.clean,p.clean,...Array(p.frames).fill(p.sensitive),p.clean]);
const sum=(list,f)=>list.reduce((n,r)=>n+f(r),0);
const valid=f=>!f.black&&f.stamp===32768+f.f;
const complete=(record,s)=>record.output.some(o=>o.start<=s.start&&o.end>=s.end);
const contact=s=>['email','address','person','phone'].includes(s.label);
const fmt=x=>Number.isFinite(x)?x.toFixed(2):'unavailable';
function percentile(a,p){return [...a].sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]}
function staticVideo(run){
 const frames=run.bulk.flatMap(b=>b.records);
 assert.equal(frames.length,rows.length);
 frames.forEach((f,i)=>{
  assert.equal(f.i,i);
  assert.equal(Boolean(f.goldInk),Boolean(rows[i].spans.length));
 });
 const ink=sum(frames,f=>f.publicInk);
 return {credentialScreensLeaked:sum(frames,f=>+(valid(f)&&f.rxCritical>0)),
  credentialScreensLeakedBeforeEncoding:sum(frames,f=>+(f.preCritical>0)),
  privateScreensLeaked:sum(frames,f=>+(valid(f)&&f.rxInk>0)),
  unavailable:sum(frames,f=>+!valid(f)),publicInkLost:1-sum(frames,f=>f.prePublic)/ink}
}
function playback(run){
 const {records,elapsed}=run.live;
 assert.deepEqual(records.map(f=>f.i),sequence);
 records.forEach((f,j)=>assert.equal(f.f,j));
 const period=1000/30, time=Math.max(elapsed,records.length*period), delivered=records.filter(valid);
 const timing=key=>{
  const events=[0,...delivered.map(f=>f[key]),time];
  const gaps=events.slice(1).map((t,j)=>t-events[j]).filter(t=>t>=2*period);
  const lag=records.map(f=>valid(f)?Math.max(f[key]-f.scheduled,0):Infinity);
  return {stalls:gaps.length,stallRate:sum(gaps,t=>t-period)/time,p95:percentile(lag,.95),p99:percentile(lag,.99)};
 };
 const events=replay.map(r=>{
  const frames=records.filter(f=>f.i===r.sensitive);
  assert.equal(frames.length,r.frames);
  return {...r,leak:frames.some(f=>valid(f)&&f.rxCritical>0),unavailable:frames.some(f=>!valid(f))};
 });
 return {fps:delivered.length*1000/time,frames:records.length,unavailable:records.length-delivered.length,
  blackout:sum(records,f=>+Boolean(f.black&&!f.skipped)),skipped:sum(records,f=>+Boolean(f.skipped)),output:timing('release'),receiver:timing('arrival'),
  episodes:events.length,leakingEpisodes:sum(events,e=>+e.leak),unresolvedEpisodes:sum(events,e=>+e.unavailable),events};
}
function pairStats(rows,records){
 let n=0,usable=0;
 for(const p of Object.values(Object.groupBy(rows.map((r,i)=>({...r,i})).filter(r=>r.pair),r=>r.pair))){
  const privateRow=p.find(r=>r.spans.some(critical)),clean=p.find(r=>r.spans.length===0);
  if(!privateRow||!clean)continue;
  n++;
  if(!records[clean.i].output.length&&privateRow.spans.filter(critical).every(s=>complete(records[privateRow.i],s)))usable++;
 }
 return {covered:usable,total:n};
}
const baselineFile=dir+'wide.json.gz';
const fromFile=path=>JSON.parse(gunzipSync(fs.readFileSync(path)));
const baseline=fs.existsSync(baselineFile)?fromFile(baselineFile):null;
const stats=(rows,records)=>score(rows.map((r,i)=>({...r,...records[i]})));
const bench=(id)=>{
 const path=dir+id+'.json.gz';
 const run=fromFile(path);
 assert.equal(run.lock,lockId);assert.equal(run.id,id);
 const video=staticVideo(run),live=playback(run);
 const m={id,name:run.name,bytes:run.bytes,setupMs:run.setupMs,meta:run.meta,sha256:digest(path),video,live};
 if(id==='oracle')return m;
 const text=stats(rows,run.records);assert.deepEqual(text,run.stats);
 const secondary=stats(source,run.sourceTest.records);assert.deepEqual(secondary,run.sourceTest.stats);
 const set=rows.map((r,i)=>({...r,i,record:run.records[i]}));
 const groups=fields=>Object.fromEntries(Object.entries(Object.groupBy(set,fields)).map(([k,a])=>{
  const c=a.flatMap(r=>r.spans.filter(critical).map(s=>complete(r.record,s)));
  const contacts=a.flatMap(r=>r.spans.filter(contact).map(s=>complete(r.record,s)));
  return [k,{credentials:{covered:c.filter(Boolean).length,total:c.length},contacts:{covered:contacts.filter(Boolean).length,total:contacts.length}}]
 }));
 const langs=groups(r=>r.lang),layouts=groups(r=>r.screen);
 const failures=set.flatMap(r=>r.spans.filter(s=>critical(s)&&!complete(r.record,s)).map(s=>({i:r.i,id:r.id,layout:r.screen,label:s.label,span:s,text:r.text,output:r.record.output})));
 const changes={recovered:0,regressed:0};
 if(baseline){
  for(const r of set)for(const s of r.spans.filter(critical)){
   const a=complete(baseline.records[r.i],s),b=complete(r.record,s);
   if(a&&!b)changes.regressed++;
   if(!a&&b)changes.recovered++;
  }
 }
 const gates={credentials:text.critical.covered===text.critical.total&&!video.credentialScreensLeaked&&!video.unavailable&&!live.leakingEpisodes&&!live.unresolvedEpisodes,
  contacts:Object.values(langs).every(l=>l.contacts.total&&l.contacts.covered/l.contacts.total>=.99),readability:video.publicInkLost<=.01&&text.falseAlarms/text.clean<=.05,
  availability:live.output.stallRate<=.01&&live.unavailable/live.frames<=.01,latency:live.output.p95<=100&&live.output.p99<=200,throughput:live.fps>=27,weights:run.bytes<=5000000};
 return {...m,text,secondary,pairs:pairStats(rows,run.records),secondaryPairs:pairStats(source,run.sourceTest.records),gates,
  languages:langs,layouts,failures,againstWide:changes};
};
const ids=lock.all.filter(id=>fs.existsSync(dir+id+'.json.gz'));
if(!process.argv.includes('--preview'))assert.deepEqual(ids,lock.all);
const oracle=bench('oracle');
assert.equal(oracle.video.privateScreensLeaked+oracle.video.unavailable,0,'Static perfect-label control failed');
const models=ids.map(bench).sort((a,b)=>b.text.critical.covered-a.text.critical.covered||a.text.falseAlarms-b.text.falseAlarms||a.video.publicInkLost-b.video.publicInkLost||a.text.p95-b.text.p95);
const output={locked:lockId,selected:lock.selected,expected:lock.all.length,primaryRows:rows.length,targetedRows:source.length,oracle,models};
fs.writeFileSync(dir+(process.argv.includes('--preview')?'preview':'comparison')+'.json',JSON.stringify(output,(_,n)=>n===Infinity?'unavailable':n,2)+'\n');
console.log(models.map(m=>[m.id,m.text.critical.covered,m.text.falseAlarms,m.video.credentialScreensLeaked,fmt(m.text.p95),fmt(m.live.fps)].join('\t')).join('\n'));
