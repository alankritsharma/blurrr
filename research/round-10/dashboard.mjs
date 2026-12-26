import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=file=>new URL(file,import.meta.url);
const read=file=>JSON.parse(readFileSync(path(file),'utf8'));
const maybe=(file,alt=null)=>existsSync(path(file))?read(file):alt;
const data={
 rows:read('results/summary.json'),roster:read('roster.json'),examples:maybe('results/examples.json',[]),
 dom:{baseline:maybe('browser/baseline-summary.json'),adaptive:maybe('browser/adaptive-summary.json')}
};
assert.deepEqual(data.rows.map(r=>r.id).sort(),Object.keys(data.roster).sort());
for(const r of data.rows)for(const d of ['main','previous','blind','target'])assert(r[d]?.total>0&&r[d].clean>0,r.id+' '+d);

function dashboard({rows,roster,examples,dom}){
 const el=id=>document.getElementById(id);
 const safe=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:d}):'—';
 const pct=x=>Number.isFinite(x)?fmt(x*100,2)+'%':'—';
 const ratio=(n,total)=>Number.isFinite(n)?fmt(n)+' / '+fmt(total):'—';
 const names={baseline:'Hybrid 1M Additive',adaptive:'Adaptive',span:'R9 Span',fixed:'R8 Fixed',legacyWide:'R9 without context gate',large:'R9 Large',legacyXL:'R9 XL',otp:'OTP specialist + baseline',words:'Phrase specialist + baseline',mini:'Multitask Mini',paired:'Both specialists + baseline',newMini:'Span + specialists + Mini',tech:'Technical extraction + baseline',phrases:'Phrase rules + baseline',grammar:'Extraction rules + baseline',specialist:'Specialists only',rules:'Expert rules + baseline'};
 const name=id=>names[id]||id.charAt(0).toUpperCase()+id.slice(1);
 const note={
  blind:'Round 10 · Reserved until the models were frozen. Matched synthetic examples share templates, so failures can cluster.',
  previous:'Round 9 · This former holdout informed the specialists. Treat gains here as regression results.',
  main:'Round 7 · This historical suite informed earlier changes to the detectors.',
  target:'Targeted set · Earlier credential examples and public counterparts from Vinayak’s dataset.'
 };
 const buttons=[...document.querySelectorAll('[data-set]')];
 let suite='blind',sort='covered',asc=false,selected='adaptive',exampleIndex=0;
 const ref='baseline', colors={baseline:'#274fa3',adaptive:'#00735c'};
 function process(id){
  const r=rows.find(x=>x.id===id),s=r[suite];
  return {...s,id,name:name(id),kb:r.bytes/1000,recall:s.covered/s.total,rate:s.alarms/s.clean,liveLeaks:s.live?.leaks,bad:s.live?.bad};
 }
 function delta(n,unit=''){
  return (n>0?'+':'')+fmt(n,2)+unit;
 }
 function metric(label,value,detail){
  return '<div class="metric"><span>'+label+'</span><strong>'+value+'</strong><span>'+detail+'</span></div>';
 }
 function card(r){
  return '<article class="card '+r.id+'"><div class="card-title"><h3>'+safe(r.name)+'</h3><span>'+fmt(r.kb,1)+' KB</span></div><div class="metrics">'+
   metric('Credential recall',pct(r.recall),ratio(r.covered,r.total)+' protected')+
   metric('Receiver leaks',fmt(r.leaks),fmt(r.regressions)+' new text misses')+
   metric('Clean alarms',pct(r.rate),ratio(r.alarms,r.clean)+' screens')+
   metric('Public ink lost',fmt(r.loss,2)+'%',fmt(r.p95,2)+' ms text p95')+
   '</div><div class="live">'+(r.live?'Paced replay · '+ratio(r.liveLeaks,r.live.frames)+' leaking frames · <strong class="'+(r.bad?'warn':'')+'">'+fmt(r.bad)+' unavailable</strong>':'Paced replay unavailable for this set')+'</div></article>';
 }
 function chart(key,title,list){
  const x=r=>r[key], y=r=>r.recall*100;
  const maxX=Math.max(...list.map(x),1)*1.06, minY=Math.max(0,Math.floor(Math.min(...list.map(y))/10)*10-5);
  const px=r=>45+410*x(r)/maxX,py=r=>191-170*(y(r)-minY)/(100-minY);
  let html='<svg role="img" aria-label="'+title+'" viewBox="0 0 488 235">';
  for(let i=0;i<5;i++){
   const Y=191-42.5*i, X=45+410*i/4;
   html+='<path d="M45 '+Y+'H455 M'+X+' 21V191" fill="none" stroke="#e0e6ea"/><text x="37" y="'+(Y+4)+'" text-anchor="end">'+fmt(minY+(100-minY)*i/4,1)+'%</text><text x="'+X+'" y="208" text-anchor="middle">'+fmt(maxX*i/4,1)+'</text>';
  }
  html+='<text x="45" y="12">Recall ↑</text><text x="250" y="229" text-anchor="middle">'+title+' · lower is better</text>';
  const rank=r=>r.id===selected?3:colors[r.id]?2:0;
  for(const r of [...list].sort((a,b)=>rank(a)-rank(b))){
   const color=colors[r.id]||'#7b8ea0',s=r.id===selected;
   html+='<circle data-model="'+safe(r.id)+'" cx="'+px(r)+'" cy="'+py(r)+'" r="'+(rank(r)?6:4.5)+'" stroke="'+(s?'#b74904':'white')+'" stroke-width="'+(s?2.5:1)+'" fill="'+color+'"><title>'+safe(r.name)+' · '+pct(r.recall)+' recall · '+fmt(x(r),2)+(key==='kb'?' KB':'% public ink lost')+'</title></circle>';
  }
  return html+'</svg>';
 }
 function compare(list){
  const r=process(selected),b=process(ref);
  el('point').value=selected;
  el('graphs').innerHTML=chart('kb','Weights (KB)',list)+chart('loss','Public ink lost (%)',list);
  const cfg=roster[r.id];
  el('detail').textContent=fmt(r.kb,1)+' KB · '+pct(r.recall)+' recall · '+fmt(r.loss,2)+'% public ink lost · '+delta(r.covered-b.covered)+' protected vs baseline · '+delta(r.alarms-b.alarms)+' alarms';
  el('recipe').textContent='Configuration '+r.id+'   '+Object.entries(cfg).filter(([k])=>k!=='bytes').map(([k,v])=>k+'='+v).join('   ');
 }
 const columns=[
  ['name','Model',safe],['kb','KB',x=>fmt(x,1)],['covered','Protected',(x,r)=>ratio(x,r.total)],['recall','Recall',pct],['regressions','New misses'],['leaks','RX leaks'],['alarms','Clean alarms',(x,r)=>ratio(x,r.clean)],['precision','Precision',pct],['loss','Ink lost',x=>fmt(x,2)+'%'],['full','Full masks'],['p95','p95 ms',x=>fmt(x,3)],['p99','p99 ms',x=>fmt(x,3)],['liveLeaks','Live leaks',(x,r)=>ratio(x,r.live.frames)],['bad','Unavailable']
 ];
 function draw(){
  const list=rows.map(({id})=>process(id));
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.set===suite)));
  el('note').textContent=note[suite];
  el('cards').innerHTML=card(process(ref))+card(process('adaptive'));
  compare(list);
  const shown=list.filter(r=>(r.name+' '+r.id).toLowerCase().includes(el('filter').value.toLowerCase().trim())&&(!el('preserve').checked||r.regressions===0));
  shown.sort((a,b)=>{
   const x=a[sort],y=b[sort];
   if(x==null||y==null)return Number(x==null)-Number(y==null);
   return (asc?1:-1)*(typeof x==='string'?x.localeCompare(y):x-y)||a.regressions-b.regressions||a.alarms-b.alarms||a.kb-b.kb;
  });
  el('count').textContent=shown.length+' of '+rows.length;
  el('head').innerHTML='<tr>'+columns.map(([key,title])=>'<th aria-sort="'+(key===sort?(asc?'ascending':'descending'):'none')+'"><button data-key="'+key+'">'+title+(key===sort?(asc?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr>';
  el('body').innerHTML=shown.map(r=>'<tr class="'+safe(r.id)+'">'+columns.map(([key,title,format])=>{
   const n=r[key],v=n==null?'—':format?format(n,r):fmt(n);
   return '<td class="'+((key==='regressions'||key==='bad')&&n>0?'warn':'')+'">'+(key==='name'?'<button data-model="'+safe(r.id)+'">'+v+'</button>':v)+'</td>';
  }).join('')+'</tr>').join('')||'<tr><td colspan="14">No matching configurations.</td></tr>';
 }
 function domTable(){
  const section=el('dom');
  const body=[];
  for(const [id,modes] of Object.entries(dom)){
   for(const [mode,info] of Object.entries(modes||{})){
    const s=info.summary,d=info.unpaced,l=info.replay;
    const values=[name(id),mode,ratio(s.leaks,s.private),ratio(s.cleanAlarms,s.frames-s.private),pct(s.publicInkLoss),ratio(d.leaks,d.private),ratio(l.leaks,l.private),fmt(l.missing),fmt(info.adapterP95ms,3)];
    body.push('<tr class="'+id+'">'+values.map(x=>'<td>'+safe(x)+'</td>').join('')+'</tr>');
   }
  }
  section.hidden=!body.length;
  el('domrows').innerHTML=body.join('');
 }
 function marked(t,labels,pred){
  const ends=[...new Set([0,t.length,...labels.concat(pred).flatMap(s=>[s.start,s.end])])].sort((a,b)=>a-b);
  return ends.slice(1).map((end,i)=>{
   const start=ends[i],contains=s=>s.start<=start&&s.end>=end;
   const secret=labels.some(contains),mask=pred.some(contains);
   const v=safe(t.slice(start,end));
   return secret||mask?'<mark class="'+(secret?(mask?'good':'miss'):'over')+'">'+v+'</mark>':v;
  }).join('');
 }
 function inspect(){
  const list=examples.filter(e=>!el('category').value||e.category===el('category').value);
  if(!list.length){el('examples').hidden=true;return}
  exampleIndex=(exampleIndex+list.length)%list.length;
  const e=list[exampleIndex];
  el('position').textContent=(exampleIndex+1)+' / '+list.length+' · '+e.app+' · '+e.category;
  for(const id of [ref,'adaptive'])el(id+'Sample').innerHTML=marked(e.text,e.spans,e[id]);
 }
 el('category').append(...[...new Set(examples.map(x=>x.category))].map(x=>new Option(x,x)));
 el('point').append(...rows.map(x=>new Option(name(x.id),x.id)));
 el('point').onchange=e=>{selected=e.target.value;compare(rows.map(r=>process(r.id)))};
 el('category').onchange=()=>{exampleIndex=0;inspect()};
 el('prev').onclick=()=>{exampleIndex--;inspect()};el('next').onclick=()=>{exampleIndex++;inspect()};
 document.addEventListener('click',e=>{
  const {set,key,model}=e.target.closest('button,circle')?.dataset||{};
  if(set){suite=set;draw()}
  if(key){asc=sort===key?!asc:!['recall','precision','covered'].includes(key);sort=key;draw()}
  if(model){selected=model;compare(rows.map(r=>process(r.id)));if(e.target.closest('table'))el('plots').scrollIntoView()}
 });
 el('filter').oninput=draw;el('preserve').onchange=draw;
 draw();domTable();inspect();
}
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>blurrr • Round 10 — Chrome research</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#122733;background:#f3f6f7;font:15px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}main{width:min(1480px,95vw);margin:2rem auto 5rem}header,.row,.card-title{display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap}
h1,h2,h3,p{margin:.35rem 0}h1{font-size:clamp(25px,3vw,42px);line-height:1.2;letter-spacing:-.04em}h2{font-size:21px;letter-spacing:-.02em}h3{font-size:18px}section{margin-top:1.35rem}
.tag{color:#00634e;font-size:12px;letter-spacing:.13em;font-weight:750}.flag{color:#893a10;background:#ffeacf;padding:.4rem .8rem;border-radius:.5rem;font-weight:600}
nav,.controls{display:flex;gap:.55rem;align-items:center;flex-wrap:wrap}nav{margin:1.4rem 0 .45rem}
button,input,select{font:inherit;background:white;color:inherit;border:1px solid #c5d3d8;border-radius:8px;padding:.42rem .75rem;max-width:100%}button,select,circle{cursor:pointer}button:hover{background:#edf5fb}button[aria-pressed=true]{color:white;background:#143648;border-color:#143648}
.sub,small,.metric span{color:#536878}.sub{font-size:14px}small,.metric span{font-size:13px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
.card,.panel{background:white;border:1px solid #d8e2e6;border-radius:15px;padding:1.05rem 1.3rem}
.card.baseline{border-top:4px solid #274fa3}.card.adaptive{border-top:4px solid #00735c}
.baseline h3,.blue{color:#274fa3}.adaptive h3,.green{color:#00735c}.card-title span{font-weight:600}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem;margin:.75rem 0}
.metric strong,.metric span{display:block}.metric strong{font-size:clamp(22px,2vw,32px);letter-spacing:-.035em}
.live{border-top:1px solid #e1eaec;padding-top:.7rem;font-size:14px}
svg{width:100%;max-height:300px}text{font:11px system-ui;fill:#415664}circle:hover{stroke:#172028;stroke-width:3}
#graphs{margin:.85rem 0}#detail{font-weight:600}#recipe{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 monospace;color:#536878}
.scroll{overflow:auto;max-height:70vh;margin:1rem 0;border:1px solid #d7e1e4;border-radius:9px}
table{width:100%;border-spacing:0;font-size:13px;text-align:right;white-space:nowrap}th,td{padding:10px 11px;background:white;border-bottom:1px solid #edf1f3}
th{position:sticky;top:0;background:#e8eff2;color:#234457;z-index:2}th:first-child,td:first-child{position:sticky;left:0;z-index:1;text-align:left}th:first-child{z-index:3}
td button,th button{border:none;background:transparent;font-weight:650;padding:0}
tr.baseline td{background:#edf3ff}tr.adaptive td{background:#e2f6ee}tr:hover td{background:#fff5e3}.warn{color:#a73518;font-weight:750}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f7f8;padding:1rem;border-radius:8px;line-height:1.8;min-height:96px;font-size:14px}
mark{border-radius:3px;padding:.08em 0;color:#142734}.miss{background:#ffbbb1}.good{background:#9ce2c6}.over{background:#ffe0a2}
@media(max-width:1120px){.metrics{grid-template-columns:1fr 1fr}}
@media(max-width:800px){.pair{grid-template-columns:minmax(0,1fr)}.panel,.card{padding:.75rem}main{margin-top:1rem}th:first-child,td:first-child{max-width:132px;white-space:normal}}
</style>
<main><header><div><div class="tag">blurrr &nbsp; / &nbsp; ROUND 10 &nbsp; / &nbsp; CHROME</div><h1>Credential protection and readability</h1></div><div class="flag">Synthetic research only</div></header>
<nav aria-label="Evaluation dataset"><button data-set="blind">Round 10 holdout</button><button data-set="previous">Round 9</button><button data-set="main">Round 7</button><button data-set="target">Targeted</button></nav>
<p class="sub" id="note"></p>
<section class="pair" id="cards"></section>
<section class="panel" id="plots"><div class="row"><h2>Size, recall and public ink loss</h2><label>Inspect <select id="point"></select></label></div>
<p class="sub"><b class="blue">● Hybrid 1M Additive</b> &nbsp; <b class="green">● Adaptive</b> &nbsp; ● Other variants &nbsp; · &nbsp; Select a point or use the menu where points overlap. Higher and farther left is better.</p>
<div class="pair" id="graphs"></div><p id="detail"></p><div id="recipe"></div></section>
<section class="panel"><div class="row"><h2>All configurations</h2><div class="controls"><input type="search" id="filter" aria-label="Search model names" placeholder="Find a model"><label><input id="preserve" type="checkbox"> Zero new misses only</label><small id="count"></small></div></div>
<p class="sub">Sort by a heading. Select any model name to inspect its chart position and settings. A dash means no measurement.</p>
<div class="scroll"><table><thead id="head"></thead><tbody id="body"></tbody></table></div>
<p class="sub"><b>Protected</b> counts credentials with full text coverage. <b>New misses</b> counts credentials the baseline fully protected but this model missed. <b>RX leaks</b> counts screens with any surviving credential ink after VP8 decoding. Identical predictions on a given screen share a static receiver measurement.</p>
<p class="sub"><b>Clean alarms</b> counts public screens with any mask. <b>Precision</b> measures annotated sensitive text within masked text. <b>Ink lost</b> measures missing public ink at the receiver. <b>Full masks</b> counts fully hidden screens. Weight sizes use decimal KB. Latency covers text inference after warmup.</p>
<p class="sub">Live results count leaking frames and unavailable frames separately. One exposure can span many frames. Blackouts and missing frames prevent a reliable safety claim.</p></section>
<section class="panel" id="examples"><div class="row"><h2>Inspect synthetic examples</h2><div class="controls"><select id="category" aria-label="Example category"><option value="">All categories</option></select><button id="prev">Previous</button><button id="next">Next</button></div></div>
<p class="sub">Separate holdout examples. Color highlights what the detector did on the source text. <mark class="good">Protected secret</mark> · <mark class="miss">Exposed secret</mark> · <mark class="over">Masked public content</mark></p>
<p id="position"></p><div class="pair"><div><b class="blue">Hybrid 1M Additive</b><pre id="baselineSample"></pre></div><div><b class="green">Adaptive</b><pre id="adaptiveSample"></pre></div></div></section>
<section class="panel" id="dom"><h2>Separate browser context experiment</h2>
<p class="sub">These controls use real field metadata and layout on synthetic pages. The receiver checks flattened text. Changing the dataset above does not change this experiment.</p>
<div class="scroll"><table><thead><tr><th>Detector</th><th>Context</th><th>Static leaks</th><th>Clean alarms</th><th>Ink lost</th><th>Unpaced leaks</th><th>Paced leaks</th><th>Unavailable</th><th>Adapter p95 ms</th></tr></thead><tbody id="domrows"></tbody></table></div>
<p class="sub">Leak denominators count private screens or private frames. Unavailable counts all missing or black frames in the paced run. Adapter latency excludes text inference and DOM extraction.</p></section>
<section class="sub">All examples are synthetic. Repeated layouts and reused episodes limit statistical independence. These experiments cannot certify safe capture of real tabs or third-party conference streams.</section></main>
<script>(${dashboard.toString()})(${JSON.stringify(data).replaceAll('<','\\u003c')});</script></html>`;
writeFileSync(path('comparison.html'),html);
