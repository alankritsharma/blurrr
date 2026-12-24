import {readFileSync,writeFileSync} from 'node:fs';
import {read} from '../chrome/host.mjs';
import assert from 'node:assert/strict';
const root='next/round6/',d=read(root+'results/comparison.json'),freeze=read(root+'results/freeze.json');
const {models,selected,previous,oracle}=d;
assert.equal(models.length,freeze.all.length);
const get=id=>models.find(m=>m.id===id);
const winner=models[0],pick=get(selected),prior=get(previous);
const pct=(x,y=1)=>(100*x/y).toFixed(2)+'%',v=x=>Number.isFinite(x)?x.toFixed(2):'—';
const fraction=x=>x.covered+'/'+x.total;
const md=(headers,records)=>['| '+headers.join(' | ')+' |','| --- |'+headers.slice(1).map(()=>' ---: |').join(''),...records.map(r=>'| '+r.join(' | ')+' |')].join('\n');
const link=m=>'['+m.name+'](results/'+m.id+'.json.gz)';
const failed=m=>Object.entries(m.checks).filter(([k,val])=>!val).map(([k])=>k).join(', ')||'none';
const focus=['wide','control6','plus6','recall6'].map(get);
const paired=kind=>md(['Change','Recovered','Regressed','Still missed','Alarms removed','New alarms','Still alarming'],d.comparisons[kind].map(({from,to,changes:c,path})=>['['+from+' → '+to+'](results/'+path+')',c.credentials.improved,c.credentials.regressed,c.credentials.stillWrong,c.alarms.improved,c.alarms.regressed,c.alarms.stillWrong]));
const misses=s=>Object.entries(s.labels).filter(([k,x])=>x.covered<x.total).map(([k,x])=>k+' '+(x.total-x.covered)).join(', ')||'none';
const pairs=read(root+'results/credential-pairs.json');
const lines=[
 '# Round 6 · Chrome benchmark',
 '[Interactive leaderboard](comparison.html) · [Methods and reproducibility](README.md) · [Data audit](audit.json) · [Frozen choices](results/freeze.json) · [All results](results/comparison.json)',
 '**'+(models.some(m=>m.pass)?'Passed all measured gates — '+models.filter(m=>m.pass).map(m=>m.name).join(', '):'No model passed every gate')+'.** '+winner.name+' led on complete credentials with '+fraction(winner.stats.critical)+'. The development selection was '+pick.name+'. Keep these builds experimental.',
 '## Against the frozen Round 5 Wide hybrid',
 'All 34 detectors saw the same 2,080 synthetic screens. The 920 credentials comprise 400 passwords, 400 OTPs and 120 other credentials. Each credential has a matched public control. The remaining 120 pairs cover other private labels. A public alarm is any mask on any of the 1,040 clean rows. A single uncovered position fails a private span.',
 paired('fresh'),
 'All 17 missed passwords for Recall came from the same playgroup layout. A value preceding its explanation could be missed entirely. Compared with Wide, Recall recovered a vacation-planner password and a connection password. It retained every other previously covered credential on this screen set. These are small gains on one generator.',
 'Across the full 920 matched credential pairs, the table below requires the private value completely hidden and its public twin untouched. [Inspect every paired decision](results/credential-pairs.jsonl). The separate leaderboard pair column is restricted to the 800 passwords and OTPs.',
 md(['Model','Complete and clean','Complete with alarm','Miss with alarm','Miss without alarm'],focus.map(m=>[m.name,...Object.values(pairs[m.id])])),

 'Each link opens per-case changes. A gain and a regression can cancel in the aggregate. The corresponding change in complete credential recall, with approximate 95% intervals from 5,000 paired layout resamples, follows. Related layouts can share vocabulary. These intervals describe variation within this synthetic set only.',
 md(['Model','Change vs Wide, pp','95% interval, pp','Alarm change, pp','95% interval, pp'],focus.slice(1).map(m=>[m.name,v(100*(m.stats.critical.covered-prior.stats.critical.covered)/920),m.vsPrevious.deltaCriticalPP.map(v).join(' to '),v(100*(m.stats.falseAlarms-prior.stats.falseAlarms)/1040),m.vsPrevious.deltaAlarmPP.map(v).join(' to ')])),
 '## Complete coverage and readability',
 'Ranking favors all complete credentials, then complete passwords and OTPs, fewer alarms, lower public UTF-16 loss and lower text p95. Pairs require complete password or OTP coverage plus an untouched public twin. Each configuration links to its original gzip record.',
 md(['Model','Credentials / 920','Passwords / 400','OTPs / 400','All / 1,140','Pairs / 800','Alarms / 1,040','Public chars lost','Public ink lost','F1'],models.map(m=>[link(m),m.stats.critical.covered,m.stats.labels.password.covered,m.stats.labels.otp.covered,m.stats.covered,m.pairs,m.stats.falseAlarms,pct(m.stats.benignMasked),pct(m.video.benignInk),pct(m.stats.f1)])),
 '## Category misses',
 md(['Label','Total',...focus.map(m=>m.name)],Object.entries(pick.stats.labels).map(([k,x])=>[k,x.total,...focus.map(m=>x.total-m.stats.labels[k].covered)])),
 md(['Model','Language','Credentials','All spans','Contacts','Clean alarms','PW/OTP leaks'],focus.flatMap(m=>Object.entries(m.languages).map(([k,r])=>[m.name,k,fraction(r.critical),fraction(r.all),fraction(r.contacts),r.alarms+'/'+r.clean,r.leaks]))),
 '## Decoded receiver',
 'Pre and decoded count frames with surviving credential strokes among all 920 credential screens. Any private counts all sensitive labels. The 20 replay episodes are a small repeated subset covering flashes of 1, 2, 3, 6 and 30 frames. Unknown episodes have unavailable frames. A blank or skipped frame gives no evidence that a detector would have protected the input.',
 md(['Configuration','Pre','Decoded','Any private','Leaked episodes','Unknown episodes','Black','Skipped','Out stalls','Rx stalls','FPS','Out p95 ms','Out p99 ms','Rx p95 ms'],[...models,oracle].map(m=>[m.name,m.video.critical.pre,m.video.critical.rx,m.video.all.rx,m.live.episodes.leaked,m.live.episodes.unknown,m.live.black,m.live.skipped,m.live.output.stalls,m.live.receiver.stalls,v(m.live.fps),v(m.live.output.p95),v(m.live.output.p99),v(m.live.receiver.p95)])),
 'Chrome '+pick.meta.chrome+' on '+pick.meta.cpu+' ran all configurations. Each detector was timed once in fixed order. The short paced trials can be affected by scheduling, Chrome activity or other machine load. An unavailable percentile is shown as a dash. Receiver latency includes local VP8 decoding only.',
 md(['Model','Weight bytes','Setup ms','Text p50 ms','Text p95 ms','Failed gates'],models.map(m=>[m.name,m.bytes,v(m.setupMs),m.stats.p50.toFixed(3),m.stats.p95.toFixed(3),failed(m)])),
 '## Secondary test on Vinayak’s PR #5',
 'The 800 contributed rows are a separate text-only test in the same Chrome session. Removing two repeated training OTPs leaves 152 credentials. Unique scores exclude matches to the audited training corpora. The controlled comparison is control6 versus plus6. The recall variant additionally changes the masking policy.',
 paired('source'),
 md(['Model','Credentials / 154','Unique / 152','All / 842','Alarms / 376','Public loss','Text p95 ms'],models.map(m=>[m.name,m.source.stats.critical.covered,m.source.uniqueCritical.covered,m.source.stats.covered,m.source.stats.falseAlarms,pct(m.source.stats.benignMasked),v(m.source.stats.p95)])),
 md(['Model','Part','Credentials','All private','Alarms'],focus.flatMap(m=>Object.entries(m.source.parts).map(([k,x])=>[m.name,k,fraction(x.critical),fraction(x),x.falseAlarms+'/'+x.clean]))),
 md(['Model','Misses on PR #5 by label'],focus.map(m=>[m.name,misses(m.source.stats)])),
 'The controlled fits have identical base detectors, rules, training hyperparameters and cutoffs. Adding the 6,000 training rows changes the proposal classifier only. More data, new vocabulary and a changed mix of labels enter together. The results cannot attribute the difference to any single source.',
 '## Criteria',
 'Pass requires complete credentials, zero exposed credential pixels, no unresolved credential episodes, at least 99% contact coverage per language, at most 5% clean alarms and 1% public ink loss. Output stalls and unavailable frames must each stay within 1%. Output limits are 100 ms p95, 200 ms p99, 27 FPS and 5 MB learned weights. The [full archive](results/) includes hashes, ordered predictions, layouts, timings, disagreements, episode IDs and per-label results.'
];
writeFileSync(root+'BENCHMARK.md',lines.join('\n\n')+'\n');
writeFileSync(root+'comparison.html',readFileSync(root+'dashboard.template','utf8').replace('__DATA__',()=>JSON.stringify(d).replaceAll('<','\\u003c')));
console.log(lines[2]);
