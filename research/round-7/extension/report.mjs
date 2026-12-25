import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const family=process.argv.includes('--fallback')?'fallback':'selected',out='results/'+family+'-';
const read=f=>JSON.parse(readFileSync(f));
const digest=f=>createHash('sha256').update(readFileSync(f)).digest('hex');
const quality=read(out+'quality-replay.json'),live=read(out+'replay.json');
const pack=read(out+'manifest.json');
const path=f=>f.startsWith('next/round7/stream/')?f.slice('next/round7/stream/'.length):f;
for(const [f,h] of Object.entries(pack.hashes))assert.equal(digest(path(pack.out)+f),h,f);
for(const run of [quality,live]){
 assert.equal(digest(out+'manifest.json'),run.lock.pack);
 for(const [f,h] of Object.entries(run.lock.files))assert.equal(digest(f),h,f);
 assert.deepEqual(run.lock.order,Object.keys(run.results));
}
const lines=['# '+pack.title+' · Synthetic Chrome receiver check','',
 'Installed Google Chrome '+quality.meta.chrome+' · '+quality.meta.cpu+' · 12 paired scenarios, 24 clips, 192 frames per policy.',
 '', '## Every update decoded, no real-time deadlines','',
 '| Policy | Clips leaking / 12 | Leaking first frames / 12 | Exposed private frames / 96 | Final HOLDs / 24 | Public endings clear / 12 | Public ink lost | Public delay burden¹ |',
 '|---|---:|---:|---:|---:|---:|---:|---:|'];
const details=[];
for(const [id,m] of Object.entries(quality.results)){
 const {rows,run}=JSON.parse(gunzipSync(readFileSync(out+'quality-'+id+'.json.gz')));
 assert.equal(run.records.length,192);
 const bad=new Set();
 for(const r of run.records){
   assert.equal(r.stamp,32768|r.f);
   const item=rows[r.i];
   if(r.rxCritical>0)bad.add(item.pair);
   details.push({id,pair:item.pair,private:item.secret,update:item.step,action:run.events[r.f]?.action||'ORACLE',visiblePrivateSamples:r.rxCritical,publicSamplesLost:r.publicInk-r.prePublic});
 }
 assert.equal(m.leakingEpisodes,bad.size);
 lines.push('| '+[id,m.leakingEpisodes,m.firstFrameLeaks,m.leakedFrames,m.heldFinal,m.completePublicEnd,m.publicInkLossPct+'%',m.extraHoldMsPerPublic+' ms'].join(' | ')+' |');
}
writeFileSync(out+'frames.jsonl',details.map(d=>JSON.stringify(d)).join('\n')+'\n');
lines.push('','¹ Sum of public frames with any missing public ink after role evidence, at 33⅓ ms per frame, divided by 12 public clips. This duration is a scheduled-frame equivalent. It includes masks still present at the end of a clip. A zero decoded leak count cannot compensate for unresolved clips or excessive masking.',
 '', '## 1080p paced run, 30 Hz target','',
 '| Policy | Observed leaking clips / 12 | Unverified private clips / 12 | Unavailable frames / 192 | Effective FPS | Output p95 ms | Output p99 ms | Receiver p95 ms |',
 '|---|---:|---:|---:|---:|---:|---:|---:|');
const ms=x=>x==null?'—':x.toFixed(2);
for(const [id,m] of Object.entries(live.results)){
 lines.push('| '+[id,m.leakingEpisodes,m.unknownPrivateEpisodes,m.unavailable,m.fps,ms(m.outputP95),ms(m.outputP99),ms(m.rxP95)].join(' | ')+' |');
}
const invalid=live.results.raw.leakingEpisodes!==12||live.results.oracle.leakingEpisodes!==0||live.results.oracle.unavailable||live.results.raw.unavailable;
lines.push('',invalid?'**Timing controls failed or had unavailable frames.** Do not infer safety from the paced run.':'Raw and perfect-label timing controls retained all frames. Check every method independently for unresolved clips.',
 '', 'Unavailable frames have infinite delay, displayed as a dash when a percentile is affected. Unverified and leaking clips can overlap. See [methods](README.md) for limitations.',
 '', '[Quality data]('+out+'quality-replay.json) · [Paced data]('+out+'replay.json) · [Per-frame audit]('+out+'frames.jsonl)');
if(existsSync(out+'extension.json')){
 const ext=read(out+'extension.json');
 lines.push('', 'The [extension test]('+out+'extension.json) recorded '+ext.checks.length+' audience checks. '+(ext.frozen?'Lifecycle freeze was observed.':'The browser did not confirm the requested freeze event. Watchdog and navigation were checked separately.'));
}
writeFileSync(family+'.md',lines.join('\n')+'\n');
