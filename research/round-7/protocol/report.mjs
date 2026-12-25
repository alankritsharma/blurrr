import fs from 'node:fs';
import {read} from '../chrome/host.mjs';
const root='next/round7/',result=root+'results/';
const bench=read(result+'comparison.json'),dev=read(result+'development.json');
const {models,selected,oracle}=bench;
const d=new Map(models.map(m=>[m.id,m]));
const pct=(a,b)=>a.toLocaleString('en-US')+'/'+b.toLocaleString('en-US');
const fraction=x=>pct(x.covered,x.total);
const percent=x=>(100*x).toFixed(2)+'%';
const p=n=>typeof n==='number'?n.toFixed(2):n;
const summarize=m=>[m.name,fraction(m.text.critical),fraction(m.text.labels.password),fraction(m.text.labels.otp),
 pct(m.text.falseAlarms,m.text.clean),percent(m.video.publicInkLost),fraction(m.secondary.critical),
 m.video.credentialScreensLeaked,m.live.leakingEpisodes,m.live.unresolvedEpisodes,
 p(m.live.fps),p(m.text.p95),p(m.live.output.p95),p(m.live.output.p99),p(m.live.receiver.p95),m.bytes.toLocaleString('en-US'),
 Object.keys(m.gates).filter(k=>!m.gates[k]).join(', ')||'None'];
const headings=['Configuration','Complete credentials','Passwords','OTPs','Clean false alarms','Public ink lost','PR9 credentials','Decoded leak screens',
 'Live leaking episodes','Live unresolved episodes','Output FPS','Text p95 ms','Output p95 ms','Output p99 ms','Receiver p95 ms','Weight bytes','Failed gates'];
const table=(cols,rows)=>'| '+cols.join(' | ')+' |\n| '+cols.map(()=> '---').join(' | ')+' |\n'+rows.map(a=>'| '+a.join(' | ')+' |').join('\n');
const candidates=models.slice(0,7);
for(const id of [selected,'wide','recall6','plus6','refit7','mini-span','mini-paired','mini-distill'])
 if(!candidates.some(m=>m.id===id))candidates.push(d.get(id));
let report=`# Round 7 Chrome benchmark

[Interactive leaderboard](comparison.html) · [Plan](PLAN.md) · [Raw JSON](results/comparison.json) · [Frozen roster](results/freeze.json) · [Blind data card](blind/README.md)

**${models.filter(m=>Object.values(m.gates).every(Boolean)).length} of ${models.length} configurations passed all release checks.** The top result on complete credential recall was **${models[0].name}**, with **${fraction(models[0].text.critical)}**. Development selected **${d.get(selected).name}**, with **${fraction(d.get(selected).text.critical)}** on the fresh evaluation.

${dev.selectionReason}

All ${models.length} configurations ran in Google Chrome ${oracle.meta.chrome} on Apple M2. Each saw the same 1,280 fresh EN/DE screens and 800 PR9 text rows. Static receiver results use 1,280 frames and a local VP8 decode. Paced results use a separate 228-frame 1080p sequence with 20 credential episodes. Inference and GPU/encoder load can affect timing. Each configuration has one timing run in fixed order. The perfect-label control had ${oracle.video.privateScreensLeaked} static private exposures and ${oracle.live.unavailable}/${oracle.live.frames} unavailable paced frames.

${table(['Model','Credentials','Passwords','OTP','Clean alarms','Public ink lost','PR9 credentials','Decoded leak screens','Text p95 ms'],candidates.map(m=>summarize(m).filter((_,i)=>[0,1,2,3,4,5,6,7,11].includes(i))))}

## What changed against Wide

${table(['Model','Recovered credentials','Regressions','EN credentials','DE credentials','Fresh credential pairs','PR9 pairs'],candidates.map(m=>[m.name,m.againstWide.recovered,m.againstWide.regressed,fraction(m.languages.en.credentials),fraction(m.languages.de.credentials),fraction(m.pairs),fraction(m.secondaryPairs)]))}

Pair success requires a fully protected credential and an untouched public twin. The test families repeat structures, so the results measure a targeted synthetic challenge. The test author was a separate AI author without detector feedback. Vinayak’s PR9 test is scored separately because it targets a narrower distribution. Weights exclude runtime and tokenizer. The full JSON includes per-layout coverage, remaining leaks, public ink loss, exact model sizes and frozen hashes.

## Full ranking

${table(headings,models.map(summarize))}

An unavailable frame contributes infinite delay to the percentile calculation. The archive uses the literal “unavailable” when enough frames are missing to make that percentile unbounded. The release criteria apply to this test scope and require complete credentials, no decoded or unresolved episodes, contacts ≥99% in each language, clean alarms ≤5%, public ink loss ≤1%, average output ≥27 FPS, output p95 ≤100 ms, output p99 ≤200 ms, output stall rate and unavailable frames ≤1%, and weights ≤5 MB.
`;
if(fs.existsSync(result+'outside.json')){
 const ext=read(result+'outside.json').results, tasks=['ai4privacy-en','ai4privacy-multi','nemotron-pii','gretel','privy','mapa-eur-lex'];
 function citations(n){
  const ne=ext.newmean[n].English,de=ext.newmean[n].German;
  const f2=tasks.reduce((a,t)=>a+ext.piimb[n][t].f2,0)/tasks.length;
  return [n,percent(ne.miss),percent(de.miss),pct(ne.flagged,ne.clean),pct(de.flagged,de.clean),f2.toFixed(3)];
 }
 report+=`\n## Pinned external text tests\n\n${table(['Model','EN private chars missed','DE private chars missed','EN clean flagged','DE clean flagged','PIIMB mean F₂'],Object.keys(ext.newmean).map(citations))}\n\nThis separate Node evaluation uses Vinayak’s original label mapping and scoring. Newmean and PIIMB are noncommercial public test data. Reported character metrics differ from complete credential coverage. Training shares some source families with PIIMB. [Original protocol](https://github.com/alankritsharma/blurrr/blob/main/shared/benchmarks/OUTSIDE.md).\n`;
}
if(fs.existsSync(root+'stream/selected.md'))report+='\n## Browser extension and streaming policy\n\n[Selected-model Chrome extension and paired replay results](stream/selected.md). The extension runs a controlled local scene with separately rendered presenter and audience views.\n';
fs.writeFileSync(root+'BENCHMARK.md',report);
const data=JSON.stringify(models.map(m=>({id:m.id,name:m.name,weights:m.bytes,latency:m.text.p95,cred:m.text.critical.covered,
  alarm:m.text.falseAlarms,ink:m.video.publicInkLost,rx:m.video.credentialScreensLeaked,source:m.secondary.critical.covered,
  fps:m.live.fps,unclear:m.live.unresolvedEpisodes,gates:Object.keys(m.gates).filter(k=>!m.gates[k]).join(', '),examples:m.failures.slice(0,15)}))).replaceAll('<','\\u003c');
fs.writeFileSync(root+'comparison.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Round 7 Chrome model comparison</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f5f0;color:#153333;font:16px/1.5 system-ui}main{max-width:1390px;margin:auto;padding:clamp(16px,5vw,58px)}
h1{font:400 clamp(36px,6vw,72px)/1.02 Georgia;margin:12px 0 18px;letter-spacing:-.04em}p{margin:12px 0}.k{font:600 13px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.13em;color:#226854}
a{color:#155a53}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:26px 0}.cards>div{background:white;border:1px solid #c8d8d1;padding:16px;border-radius:10px}.cards b{display:block;font:32px Georgia}
.toolbar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:12px}input,select{font:inherit;padding:8px;border:1px solid #819c92;border-radius:6px;max-width:100%;background:#fff;color:#153333}
.scroll{overflow:auto;max-height:520px;border:1px solid #c4d6ca;border-radius:9px}table{border-collapse:collapse;font-size:14px;min-width:1000px;width:100%;text-align:left;background:white}td,th{padding:9px 10px;border-bottom:1px solid #e1ebe4}th{position:sticky;top:0;background:#e1eee5}tbody tr:nth-child(even){background:#f7faf7}tr.choice{background:#d5eee0!important}.detail{border:1px solid #c8d8d1;background:white;margin:20px 0;padding:16px;border-radius:10px}pre{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}.miss{color:#972b22}.mask{background:#153333;color:white;padding:2px}.flags{color:#586a63}
</style><main><div class="k">blurrr research · Mac M2 · Chrome</div><h1>Round 7 model comparison</h1>
<p>1,280 fresh synthetic screens. Full-span credential coverage and decoded exposures come first. <a href="BENCHMARK.md">Read the methods and full results</a>.</p>
<div class="cards"><div><b>${models.length}</b> configurations</div><div><b>${fraction(models[0].text.critical)}</b> best credential coverage</div><div><b>${d.get(selected).video.credentialScreensLeaked}</b> decoded leaks for the development choice</div></div>
<div class="toolbar"><input id="query" aria-label="Filter configurations" placeholder="Filter configurations"><label>Sort <select id="sort"><option value="cred">Complete credentials</option><option value="alarm">Fewest clean alarms</option><option value="rx">Fewest decoded leaks</option><option value="source">PR9 credentials</option><option value="latency">Text latency</option><option value="weights">Weight size</option></select></label></div>
<div class="scroll"><table><thead><tr><th>Configuration</th><th>Credentials / 520</th><th>Alarms / 640</th><th>Ink lost</th><th>Decoded leaks</th><th>PR9 / 400</th><th>FPS</th><th>p95 ms</th><th>KB</th></tr></thead><tbody id="rank"></tbody></table></div>
<div class="detail"><h2>Explore credential failures</h2><label>Configuration <select id="pick"></select></label><p class="flags" id="gates"></p><label>Example <select id="case"></select></label><p class="miss" id="label"></p><pre id="text"></pre><p>Underlining marks the annotated value. Shaded text was predicted to be hidden. All values are synthetic.</p></div>
</main><script>
const data=${data},chosen=${JSON.stringify(selected)},el=id=>document.getElementById(id);
function rank(){
 const key=el('sort').value,q=el('query').value.toLowerCase(),sort=['cred','source'].includes(key)?-1:1;
 const list=data.filter(m=>m.name.toLowerCase().includes(q)).sort((a,b)=>sort*(a[key]-b[key]));
 const rows=list.map(m=>{
  const tr=document.createElement('tr');if(m.id===chosen)tr.className='choice';
  for(const s of [m.name+(m.id===chosen?' ★':''),m.cred,m.alarm,(100*m.ink).toFixed(1)+'%',m.rx,m.source,m.fps.toFixed(2),m.latency.toFixed(3),(m.weights/1000).toFixed(1)])tr.insertCell().textContent=s;
  tr.onclick=()=>{el('pick').value=m.id;examples()};
  return tr;
 });
 el('rank').replaceChildren(...rows);
}
function cases(){
 const selected=data.find(m=>m.id===el('pick').value);
 const r=selected.examples[Number(el('case').value)];
 el('label').textContent=r?r.label+' · '+r.layout:'No incomplete credential found';
 const box=el('text');box.replaceChildren();
 if(!r)return;
 const edges=Array.from(new Set([0,r.text.length,r.span.start,r.span.end,...r.output.flatMap(o=>[o.start,o.end])])).sort((a,b)=>a-b);
 for(let i=1;i<edges.length;i++){
  const a=edges[i-1],s=document.createElement('span');
  s.textContent=r.text.slice(a,edges[i]);
  if(a>=r.span.start&&a<r.span.end)s.style.textDecoration='underline 3px #f18473';
  if(r.output.some(o=>o.start<=a&&a<o.end))s.className='mask';
  box.append(s);
 }
}
function examples(){
 const m=data.find(m=>m.id===el('pick').value);
 el('gates').textContent=m.gates?'Failed checks · '+m.gates:'Passed all checks';
 el('case').replaceChildren(...m.examples.map((e,i)=>new Option(e.id,i)));cases();
}
el('pick').replaceChildren(...data.map(m=>new Option(m.name,m.id)));el('pick').value=chosen;
el('query').oninput=rank;el('sort').onchange=rank;el('pick').onchange=examples;el('case').onchange=cases;rank();examples();
</script></html>`);
