import {readFileSync,writeFileSync} from 'node:fs';
const {table}=JSON.parse(readFileSync(new URL('./results/summary.json',import.meta.url)));
writeFileSync(new URL('./comparison.html',import.meta.url),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>blurrr • Round 8</title>
<style>body{margin:5% auto;padding:0 3%;max-width:1070px;background:#f4f6f7;color:#152436;font:16px/1.6 system-ui}h1{line-height:1.15}b{color:#226561}section{overflow:auto}table{width:100%;background:white;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #dfe5e6;padding:14px}td:first-child,th:first-child{text-align:left}tr.fixed{background:#d6f1e7}button,select{font:inherit;background:white;border:1px solid #acc1c6;border-radius:6px;padding:6px;cursor:pointer}th button{border:none;font-weight:bold}p{max-width:78ch}</style>
<b>blurrr / ROUND 8 / CHROME 158 · APPLE M2</b><h1>What did the extra weights buy?</h1>
<p>Cross-line recovery cut leaks from 39 to 19 with the same weights. Width 192 hid a third of public ink. All 47 extra protections on the targeted set came from hiding whole screens.</p>
<label>Benchmark <select id="suite"><option>Regression · 1,280 screens</option><option>Targeted · 800 screens</option><option>Wrapped stress · 144 screens</option><option>Live replay · 228 frames</option></select></label>
<p>Click a heading to sort. Green marks Round 8 Fixed.</p><section><table><thead></thead><tbody></tbody></table></section>
<p id="note"></p><p>All examples are synthetic. Download the file and open it locally. No configuration is cleared for real secrets.</p>
<script>
const rows=${JSON.stringify(table)},names={original:'Round 7',fixed:'Round 8 Fixed',w48:'Fixed + 48',w128:'Fixed + 128',w192:'Fixed + 192'};
const fields=[{covered:'Protected /520',rx:'Receiver leaks',alarms:'Alarms /640',loss:'Public loss %',p95:'Text p95 ms'},{target:'Protected /400',targetFP:'Alarms /400'},{stressLeaks:'Receiver leaks /72',stressFP:'Alarms /72',stressLoss:'Public loss %'},{liveLeaks:'Leak frames',unavailable:'Unavailable'}];
const notes=['A leak is a screen with visible credential pixels after VP8 decoding.','Text predictions only. No video measurement for this set in Round 8.','These matched cases were designed for the cross-line rule.','The same private event can leak over several consecutive frames.'];
const menu=document.querySelector('select');let key='bytes',dir=1;
function render(){
 const i=menu.selectedIndex,cols={id:'Model',bytes:'Bytes',...fields[i]};
 document.querySelector('#note').textContent=notes[i];
 document.querySelector('thead').innerHTML='<tr>'+Object.entries(cols).map(([k,v])=>'<th><button data-key="'+k+'">'+v+(k===key?(dir===1?' ↑':' ↓'):'')+'</button></th>').join('')+'</tr>';
 document.querySelector('tbody').innerHTML=rows.sort((a,b)=>dir*(key==='id'?a.id.localeCompare(b.id):a[key]-b[key])).map(r=>'<tr class="'+r.id+'">'+Object.keys(cols).map(k=>'<td>'+(k==='id'?names[r.id]:r[k])+'</td>').join('')+'</tr>').join('');
}
menu.onchange=()=>{key='bytes';dir=1;render()};
document.querySelector('thead').onclick=e=>{const k=e.target.dataset.key;if(k){dir=k===key?-dir:1;key=k;render()}};render();
</script></html>`);
