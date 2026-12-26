import {readFileSync,writeFileSync} from 'node:fs';
const path='next/round9/';
const data=JSON.parse(readFileSync(path+'results/summary.json','utf8'));
if(!Array.isArray(data)||!data.length)throw Error('Missing results');
const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>blurrr · Round 9 | Chrome comparison</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f7;color:#152436;font:15px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{width:min(1550px,96%);margin:2rem auto 4rem}small,.hint{color:#516479}header,section,details{margin:1rem 0}h1,h2,p{margin:.4rem 0}h1{font-size:clamp(24px,4vw,36px);letter-spacing:-.04em}h2{font-size:19px}
.eyebrow{letter-spacing:.13em;text-transform:uppercase;font-size:12px;color:#226561;font-weight:750}
nav,.controls{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-top:1rem}button,input{font:inherit;border:1px solid #ccd5de;border-radius:8px;background:white;padding:.48rem .8rem;color:inherit}button,summary{cursor:pointer}button:hover{background:#e8f4fa}button[aria-pressed=true]{color:white;background:#19394e;border-color:#19394e}
#cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,325px),1fr));gap:1rem}.card,details,.panel{background:white;border:1px solid #d5dee6;border-radius:13px;overflow:hidden}.card,details{padding:1rem 1.2rem}.card strong{display:block;font-size:1.75rem;line-height:1.3;letter-spacing:-.04em}.card.fixed{border-top:4px solid #4671a0}.card.hybrid1m{border-top:4px solid #007768}
.panel{max-height:70vh;overflow:auto}table{width:100%;border-spacing:0;font-size:13px;text-align:right;white-space:nowrap}th,td{border-bottom:1px solid #e6eaed;padding:.7rem}th{position:sticky;top:0;background:#e6edf2;z-index:2}th button{border:0;background:transparent;padding:.1rem;font-weight:650}td:first-child,th:first-child{text-align:left;position:sticky;left:0;z-index:1;font-weight:650}th:first-child{z-index:3}
tbody tr{background:white}td:first-child{background:inherit}tr.fixed{background:#e9f1fb;color:#204e85}tr.hybrid1m{background:#dff7ef;color:#075d51}tbody tr:hover{background:#fff5da}.warning{color:#b0381c;font-weight:680}.dim{color:#667586}summary{font-weight:650}li{margin:.4rem 0}label{display:flex;align-items:center;gap:.4rem}#count{margin-left:auto}
</style>
<main><header><div class="eyebrow">blurrr &nbsp; / &nbsp; round 9 &nbsp; / &nbsp; Chrome</div>
<h1>Credential protection and readability</h1>
<p>Compare each model with Round 8 Fixed. Check for newly exposed credentials, then compare how much public content stays visible.</p></header>
<nav aria-label="Dataset"><button data-set="blind">New synthetic holdout</button><button data-set="main">Round 7 regression</button><button data-set="target">Vinayak’s targeted set</button><button data-set="live">Live replay</button></nav>
<p class="hint" id="note"></p>
<section id="cards" aria-live="polite"></section>
<div class="controls"><input type="search" id="search" aria-label="Filter models" placeholder="Find a model"><label><input id="focus" type="checkbox">Fixed and both Hybrid 1M variants</label><span id="count" class="hint"></span></div>
<section class="panel" tabindex="0" aria-label="Results table"><table><thead id="head"></thead><tbody id="body"></tbody></table></section>
<p class="hint">Select a heading to sort. A dash means no measurement. Red counts flag regressions or unavailable frames.</p>
<details open><summary>How to read these measurements</summary><ul>
<li><b>Protected</b> counts credentials fully covered by text predictions. Recall divides that count by the number of credentials. <b>New misses</b> counts credentials protected by Fixed that this model missed. Gains on other credentials cannot cancel them.</li>
<li><b>Receiver leaks</b> counts static screens with visible credential pixels after video decoding. A dash means the receiver was not evaluated for that entry. Static measurements are shared when a screen has identical masks across models. The live replay separately counts leaking frames and unavailable frames. A blank frame can hide a credential while interrupting a presentation.</li>
<li><b>Alarms</b> counts clean screens with any mask. <b>Precision</b> describes how much predicted masking overlaps annotated private content. <b>Public loss</b> measures public content obscured. <b>Fully masked</b> counts screens with all content hidden.</li>
<li><b>p95</b> is the text processing time at the 95th percentile. Frame delivery also depends on rendering, capture and encoding. Weights use decimal units. <b>Activation</b> is the reported share of calls routed to the contextual model across the measured run.</li>
<li>The additive variant keeps every original mask. Automatic verification removed two credentials on this holdout. All datasets are synthetic. Repeated layouts limit independence. These scores cannot certify protection on live websites.</li>
</ul></details></main>
<script>
const data=${JSON.stringify(data).replaceAll('<','\\u003c')};
const $=id=>document.getElementById(id);
const names={fixed:'Round 8 Fixed',hybrid1m:'Hybrid 1M',noVerifier:'Hybrid 1M additive'};
const name=r=>names[r.id]||r.id;
const note={blind:'New paired examples reserved for final evaluation. Similar layouts may share failure modes.',main:'These earlier examples informed development. Use them to detect regressions.',target:'Targeted credential examples and public counterparts from the earlier dataset.',live:'Decoded replay frames. Several consecutive leaking frames can belong to a single credential event. The noContextGate, large and xl replays were added after seeing text scores.'};
let set='blind',key='covered',direction=-1;
const fmt=(x,n=0)=>x==null?'—':x.toLocaleString('en-US',{maximumFractionDigits:n});
const pct=x=>x==null?'—':fmt(100*x,2)+'%';
const ratio=(x,y)=>x==null||!y?'—':fmt(x)+' / '+fmt(y);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function view(r){const s=r[set]||{};return {...s,id:r.id,model:name(r),bytes:r.bytes,activation:r.activation,recall:s.total?s.covered/s.total:null}}
function draw(){
 const live=set==='live';
 document.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(set===b.dataset.set)));
 $('note').textContent=note[set];
 const all=data.map(view);
 $('cards').innerHTML=['fixed','hybrid1m','noVerifier'].map(id=>{
  const r=all.find(x=>x.id===id);if(!r)return '';
  return '<article class="card '+id+'"><div class="eyebrow">'+names[id]+'</div><strong>'+
   (live?ratio(r.leaks,r.frames)+' leaking frames':ratio(r.covered,r.total)+' protected')+'</strong><p>'+
   (live?fmt(r.bad)+' unavailable frames':pct(r.recall)+' recall · '+fmt(r.regressions)+' new misses · '+fmt(r.leaks)+' receiver leaks')+
   '</p><small>'+fmt(r.bytes/1000,1)+' KB'+(live?'':' · '+ratio(r.alarms,r.clean)+' clean screens masked')+'</small></article>';
 }).join('');
 const cols=[['model','Model',esc],['bytes','KB',x=>fmt(x/1000,1)],...(live?[['frames','Frames'],['leaks','Leaking frames'],['bad','Unavailable']]:[
  ['covered','Protected',(x,r)=>ratio(x,r.total)],['recall','Recall',pct],['regressions','New misses'],['leaks','Receiver leaks'],['alarms','Alarms',(x,r)=>ratio(x,r.clean)],['precision','Precision',pct],['loss','Public loss',x=>fmt(x,2)+'%'],['full','Fully masked'],['p95','p95 ms',x=>fmt(x,3)]
 ]),['activation','Activation',pct]];
 $('head').innerHTML='<tr>'+cols.map(([k,label])=>'<th scope="col" aria-sort="'+(key===k?(direction===1?'ascending':'descending'):'none')+'"><button data-key="'+k+'">'+label+(key===k?(direction===1?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr>';
 const list=all.filter(r=>(!$('focus').checked||Object.hasOwn(names,r.id))&&(r.id+' '+r.model).toLowerCase().includes($('search').value.toLowerCase().trim()));
 list.sort((a,b)=>{
 const x=a[key],y=b[key];if(x==null||y==null)return Number(x==null)-Number(y==null);
 return direction*(typeof x==='string'?x.localeCompare(y):x-y)||(a.regressions??0)-(b.regressions??0)||(a.loss??0)-(b.loss??0)||a.bytes-b.bytes;
 });
 $('count').textContent=list.length+' of '+data.length+' models';
 $('body').innerHTML=list.map(r=>'<tr class="'+(Object.hasOwn(names,r.id)?r.id:'')+'">'+cols.map(([k,,f])=>{
  const x=r[k];return '<td class="'+(x==null?'dim':(k==='regressions'||k==='bad')&&x>0?'warning':'')+'">'+(x==null?'—':f?f(x,r):fmt(x))+'</td>';
 }).join('')+'</tr>').join('');
}
document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{set=b.dataset.set;key=set==='live'?'leaks':'covered';direction=set==='live'?1:-1;draw()});
$('head').onclick=e=>{const k=e.target.dataset.key;if(!k)return;direction=k===key?-direction:['covered','precision','recall'].includes(k)?-1:1;key=k;draw()};
$('focus').onchange=draw;$('search').oninput=draw;draw();
</script></html>`;
writeFileSync(path+'comparison.html',html);
