import {makeDetector} from '../models.mjs';
import {video} from '../../round6/video.mjs';
import {snapshot,augment} from './context.mjs';

// name, English and German field labels, credential type, displayed synthetic values
const apps=[
 ['Login','Password','Passwort','password','Mango-Blue-41','River-Lake-99'],
 ['Developer','API key','API-Schlüssel','api_key','dev_tulip_72581','dev_stone_34217'],
 ['Cloud','Access token','Zugangstoken','bearer','abc_x59_snow','xyz_x40_wind'],
 ['Mailbox','Verification code','Bestätigungscode','otp','421-997','810-236'],
 ['Authenticator','One-time code','Einmalcode','otp','730014','105627'],
 ['Vault','Recovery phrase','Wiederherstellungsphrase','password','fern sail leaf owl','boat cat hill day'],
 ['Banking','PIN','PIN','otp','3145','6857'],
 ['Docs','Private key','Privater Schlüssel','private_key','mint_wolf_700a','leaf_snow_604a'],
 ['Order','Security code','Sicherheitscode','otp','4280-76','1748-50'],
 ['Terminal','Access token','Zugangstoken','bearer','s34_xfd_92','p81_brt_52']
];
const root=document.createElement('main');
document.body.append(root);
Object.assign(root.style,{display:'grid',gridTemplateColumns:'260px 260px',gap:'8px',width:'528px'});
const make=(tag)=>root.appendChild(document.createElement(tag));
const heading=make('h3'),labels=[make('label'),make('label')],fields=[make('input'),make('input')],action=make('button');
heading.style.gridColumn='1 / span 2';
action.textContent='Refresh';
action.type='button';
let pending=null;
action.onclick=()=>{
 const {app,lang,source,active,revision}=pending;
 const spec=apps[app],role=spec[1+lang],ordinary=lang?'Referenz':'Reference';
 heading.textContent=spec[0];
 for(const [j,node] of fields.entries()){
  const isSecret=active===j;
  node.value=spec[4+((j+revision)%2)];
  node.autocomplete='off';
  node.removeAttribute('aria-label');
  labels[j].textContent=ordinary;
  labels[j].style.gridColumn=String(j+1);labels[j].style.gridRow='2';
  if(source==='geometry'){
   // Label order is constant in the flattened text. Only visual position changes.
   labels[j].textContent=j===0&&active>=0?role:ordinary;
   labels[j].style.gridColumn=String(active===1?2-j:j+1);
  }else if(source==='visible')labels[j].textContent=isSecret?role:ordinary;
  else if(source==='metadata'){
   if(isSecret&&['otp','password'].includes(spec[3]))node.autocomplete=spec[3]==='otp'?'one-time-code':'current-password';
   else node.setAttribute('aria-label',isSecret?role:ordinary);
  }
  node.dispatchEvent(new Event('input',{bubbles:true}));
 }
};
function mount(spec){
 pending=spec;action.click();
 return snapshot(root);
}
function oracle(spec){
 const view=mount(spec),spans=[];
 if(spec.active>=0){
  const {start,end}=view.parts.find(p=>p.node===fields[spec.active]);
  spans.push({start,end,label:apps[spec.app][3]});
 }
 return {text:view.text,spans};
}
function summarize(rows,frames){
 const sum=k=>frames.reduce((n,f)=>n+(f[k]??0),0);
 const missing=frames.filter(f=>f.black||f.stamp!==32768+f.f).length;
 return {frames:frames.length,private:frames.filter(f=>rows[f.i].spans.length).length,leaks:frames.filter(f=>f.rxCritical>0).length,
  cleanAlarms:frames.filter(f=>!rows[f.i].spans.length&&rows[f.i].output?.length).length,
  missing,publicInkLoss:1-sum('rxPublic')/sum('publicInk')};
}
export async function run(id){
 const detect=await makeDetector(id),cases=[],events=[];
 for(let app=0;app<apps.length;app++){
  for(const lang of [0,1])for(const source of ['metadata','geometry','visible','missing'])for(const active of [-1,0,1])cases.push({app,lang,source,active,revision:0});
  // Reuse live inputs and swap semantics without necessarily changing their text.
  for(const [source,active,revision] of [['metadata',-1,0],['metadata',1,0],['metadata',0,0],['geometry',0,1],['geometry',1,1],['geometry',-1,1]])events.push({app,lang:app%2,source,active,revision});
 }
 const data={cases,events,modes:{}};
 for(const mode of ['text','metadata','layout']){
  const rows=cases.map(oracle);
  for(const [i,spec] of cases.entries()){
   const view=mount(spec);
   if(rows[i].text!==view.text)throw Error('Flattening changed');
   rows[i].output=augment(view,await detect(view.text),mode);
  }
  const stat=await video({rows,sequence:cases.map((_,i)=>i)});
  const liveRows=events.map(oracle);
  // The historical video driver may skip late frames. Track the actual
  // requested row through its text getter, independent of any labels.
  let frame=-1;
  const replayRows=liveRows.map(({text,spans},i)=>({spans,get text(){frame=i;return text}}));
  window.detect=async text=>{
   const i=frame,view=mount(events[i]);
   if(view.text!==text)throw Error('Frame synchronization failed');
   return liveRows[i].output=augment(view,await detect(view.text),mode);
  };
  const sequence=events.map((_,i)=>i);
  // Synchronous transitions independent of realtime delivery. Re-mount each
  // phase immediately before detection, including identical-text role changes.
  const transitions=[];
  for(const i of sequence){
   const text=replayRows[i].text;
   transitions.push({...liveRows[i],output:await window.detect(text)});
  }
  const offline=await video({rows:transitions,sequence});
  for(const row of liveRows)delete row.output;
  const live=await video({rows:replayRows,sequence,dynamic:true});

  const bySource={};
  for(const source of new Set(cases.map(s=>s.source)))bySource[source]=summarize(rows,stat.records.filter(f=>cases[f.i].source===source));
  data.modes[mode]={summary:summarize(rows,stat.records),bySource,replay:summarize(liveRows,live.records),unpaced:summarize(transitions,offline.records),rows,stat,liveRows,live,transitions,offline};
 }
 return data;
}
