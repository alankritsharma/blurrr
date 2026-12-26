import {snapshot,create} from './context.mjs';
import {readField} from './policy.mjs';
let branch=0;
import {layout,paint} from './paint.mjs';

const $=id=>document.getElementById(id);
const preview=$('preview').getContext('2d',{alpha:false});
const buffer=new OffscreenCanvas(1280,720),ctx=buffer.getContext('2d',{alpha:false});
const strip=new OffscreenCanvas(1536,128),line=strip.getContext('2d',{alpha:false});
const projects=[['atlas-247','mock_violet.74!','mira','DemoSpruce!74'],['summit-318','mock_indigo.39!','laura','DemoWillow!38']];
let model,project=0,fields=[],bus,seq=0,mode='offline',context,ack=-1;
function status(s){$('status').textContent=s}
let worker,graph,revision=0,scanTimer,otp=false,busy=false;
function defaults(){
 const [slug,key,owner,pw]=projects[project];
 fields=['Project: '+slug,'API key: '+key,'Owner: '+owner+'@example.test','Billing: '+owner+'@example.test','Password: '+pw,'Release: v2.4.1']
   .map((text,index)=>({text,start:text.indexOf(': ')+2,end:text.length,auto:[],edits:[],risk:index===1||index===4||index===5&&otp}));
 scan();
}
function messageInput(){
 const step=Number($('update').value);
 const el=$('entry');
 el.value=['Blue','Blue Hill','Blue Hill 43','Blue Hill 43'][step-1];
 const suffix=step===4?[' is the password.',' is the project title.',''][branch]:'';
 el.setAttribute('aria-description',suffix);
 el.setAttribute('aria-busy',String(!suffix));
 $('step').textContent=step+' of 4';
 for(const b of document.querySelectorAll('[data-branch]')) b.setAttribute('aria-pressed',String(+b.dataset.branch===branch));
 return readField(el);
}
function disable(){
 ++revision;clearTimeout(scanTimer);busy=false;worker?.terminate();model=null;fields=[];pause();
 status('Analysis unavailable · Blacked out. Reload to restart.');
}
function scan(){
 if(!model)return;
 clear();closeMenu();busy=true;revision++;
 status('Checking fields · Audience blacked out');
 for(const field of fields)field.edits=field.edits.filter(edit=>!edit.show);
 const message=messageInput();
 fields[6]={text:message.value+message.role,start:0,end:message.value.length,auto:[{start:0,end:message.value.length}],edits:[],risk:true,action:'HOLD'};
 privateView();buttonState();
 const views=Array.from(document.querySelectorAll('#fields .value')).slice(0,6).map(snapshot);
 if(views.length!==6||views.some((v,i)=>v.parts.length!==2||v.text.replace('\n',' ')!==fields[i].text))return disable();
 const texts=views.map(v=>v.text.replace('\n',' '));
 clearTimeout(scanTimer);scanTimer=setTimeout(disable,2250);
 worker.postMessage({revision,texts,message});
}
function finish({revision:r,rows,note}){
 if(r!==revision||!busy)return;
 clearTimeout(scanTimer);
 const nodes=document.querySelectorAll('#fields .value');
 if(rows.length!==6)return disable();
 rows.forEach(({hits,detail},i)=>{
  const v=snapshot(nodes[i]),field=fields[i];
  if(v.parts.length!==2||v.text.replace('\n',' ')!==field.text)throw Error('Stale snapshot');
  const augmented=graph(v,hits);
  const detected=hits.some(h=>h.start<field.end&&h.end>field.start);
  const graphHit=augmented.some(s=>s.start<field.end&&s.end>field.start);
  const explicit=v.parts[1].node.getAttribute('aria-label')==='One-time code';
  const sources=[...new Set(detail.flatMap(h=>h.sources||[]))].join(', ');
  field.why=explicit?'The browser identifies this field as a one-time code.':detected?'Local detector flagged the field'+(sources?' ('+sources+')':'')+'.':graphHit?'Browser metadata or spatial relationships identified a sensitive field.':'No sensitive cue found. Check the preview.';
  field.auto=graphHit||explicit?[{start:field.start,end:field.end}]:[];
 });
 const {action,out}=note;
 fields[6].auto=out;fields[6].action=action;
 fields[6].why=$('reason').textContent={HOLD:'Waiting for context. The changing value stays covered.',MASK:'A credential cue or detector hit keeps the value covered.',SHOW:'The policy permits this value. Check the outgoing preview.'}[action];
 busy=false;render();
 if(mode==='offline')status('Ready for a synthetic rehearsal');
 if(mode==='paused')status('Blacked out · Reveals cleared');
}
$('role').onclick=()=>{otp=!otp;defaults()};
function change(){scan()}
$('update').oninput=change;
for(const b of document.querySelectorAll('[data-branch]'))b.onclick=()=>{
 branch=+b.dataset.branch;$('update').value=4;change();
};
function setEnabled(on){
 $('role').disabled=$('update').disabled=!on;
 for(const b of document.querySelectorAll('[data-branch]'))b.disabled=!on;
}
function policy(field){
 const state=new Uint8Array(field.text.length);
 for(const {start,end} of field.auto)state.fill(1,start,end);
 for(const {start,end,show} of field.edits)state.fill(show?2:1,start,end);
 const runs=[];
 for(let i=0;i<state.length;){
   const start=i,kind=state[i];
   while(i<state.length && state[i]===kind)i++;
   runs.push({start,end:i,kind});
 }
 return runs;
}
function privateView(){
 $('entry').classList.toggle('protected',!!fields[6]&&policy(fields[6]).some(r=>r.kind===1&&r.start<fields[6].end));
 $('scene').textContent='Project '+(project+1)+' of 2';
 $('role-state').textContent=otp?'OTP metadata':'Release metadata';
 $('role').textContent=otp?'Restore release metadata':'Use release value as OTP';
 $('fields').replaceChildren(...fields.map((field,i)=>{
   const div=document.createElement('div'),code=document.createElement('div'),tag=document.createElement('span');
   div.className='field';div.tabIndex=0;
   code.className='value';
   const output=document.createElement('output');
   output.id='value-'+i;
   if(i<6){
     const label=document.createElement('label');
     label.htmlFor=output.id;label.textContent=field.text.slice(0,field.start-1);
     if(i===5&&otp)output.setAttribute('aria-label','One-time code');
     code.append(label,' ');
   }
   code.append(output);
   const runs=policy(field);
   for(const run of runs){
     const n=document.createElement(run.kind?'mark':'samp');
     if(run.end<=field.start)continue;
     n.textContent=field.text.slice(Math.max(run.start,field.start),run.end);
     if(run.kind===2)n.className='shown';
     output.append(n);
   }
   tag.textContent=runs.some(r=>r.kind===2)?'Revealed':field.action&&!field.edits.length?field.action:runs.some(r=>r.kind===1)?'Masked':'Public';
   div.append(code,tag);
   div.oncontextmenu=e=>{e.preventDefault();menu(e,i,code)};
   div.onkeydown=e=>{if(e.shiftKey && e.key==='F10'){e.preventDefault();menu(e,i,code)}};
   return div;
 }));
}
function menu(e,i,code){
 if(busy)return;
 $('why').textContent=fields[i].why;
 const s=getSelection(),rect=code.getBoundingClientRect();
 let range;
 if(!s.isCollapsed && s.rangeCount && code.contains(s.getRangeAt(0).commonAncestorContainer)){
   const r=s.getRangeAt(0),p=document.createRange();p.selectNodeContents(code);
   p.setEnd(r.startContainer,r.startOffset);
   const start=p.toString().length;
   range={start,end:start+r.toString().length};
 }
 const m=$('menu');m.hidden=false;
 context={i,range,field:fields[i]};
 for(const b of m.querySelectorAll('button')){
   b.disabled=(['hide','show'].includes(b.dataset.do)&&!range) || (['show','reveal','temporary'].includes(b.dataset.do)&&mode!=='live');
 }
 m.style.left=Math.max(0,Math.min(innerWidth-m.offsetWidth-8,e.clientX||rect.left))+'px';
 m.style.top=Math.max(0,Math.min(innerHeight-m.offsetHeight-8,e.clientY||rect.bottom))+'px';
 if(e.type==='keydown')m.querySelector('button:enabled').focus();
}
$('menu').onclick=e=>{
 const op=e.target.dataset.do;
 if(!op||!context)return;
 const {field,i,range}=context;
 closeMenu();
 if(fields[i]!==field)return;
 const show=op==='reveal'||op==='temporary'||op==='show';
 if(show && (mode!=='live' || (field.risk && !confirm('Reveal this synthetic credential to the audience?'))))return;
 if(op==='auto')field.edits=[];
 else {
   const area=['show','hide'].includes(op)?range:op==='whole'?{start:0,end:field.text.length}:{start:field.start,end:field.end};
   if(area){
     const edit={...area,show};
     field.edits.push(edit);
     if(op==='temporary')setTimeout(()=>{
      if(fields[i]!==field||!field.edits.includes(edit))return;
      field.edits=field.edits.filter(e=>e!==edit);render();
     },5000);
   }
 }
 render();
};
function closeMenu(){$('menu').hidden=true;context=null}
document.addEventListener('pointerdown',e=>{if(!$('menu').contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();pause()}});
function buttonState(){
 setEnabled(!!model&&!busy);$('next').disabled=$('reset').disabled=busy||!model;
 $('start').hidden=mode==='live';
 $('start').disabled=busy||!model||!['card','paused'].includes(mode) || (mode==='card' && seq!==ack);
 $('start').textContent=mode==='paused'?'Resume with masks':'I see the test card · Start';
 $('open').disabled=!!bus || busy || !model;
 $('pause').disabled=!['live','card'].includes(mode);
}
function clear(){
 ack=-1;seq++;bus?.postMessage({kind:'blank',seq});
 preview.fillStyle='black';preview.fillRect(0,0,1280,720);
}
function pause(){
 closeMenu();clear();
 if(bus)mode='paused';
 for(const f of fields)f.edits=f.edits.filter(edit=>!edit.show);
 privateView();buttonState();status(bus?'Blacked out · Reveals cleared':'Audience disconnected');
}
function draw(){
 ctx.fillStyle='#101828';ctx.fillRect(0,0,1280,720);
 ctx.fillStyle='#66e1c3';ctx.font='bold 24px system-ui';ctx.fillText('blurrr    /    SYNTHETIC DEMO',72,80);
 ctx.fillStyle='white';ctx.font='bold 52px system-ui';
 if(mode==='card'){
   ctx.fillText('Audience window',72,310);
   ctx.font='30px system-ui';ctx.fillText('Confirm this card in your sharing preview.',72,385);
   for(const [i,c] of ['#66e1c3','#a7bffb','#fac998'].entries()){
     ctx.fillStyle=c;ctx.fillRect(72+i*136,466,122,16);
   }
   return;
 }
 ctx.fillText('Project settings',72,148);
 fields.forEach((f,i)=>{
   const y=185+i*73;
   ctx.fillStyle='#283649';ctx.fillRect(72,y,1136,1);
   paint(line,layout(f.text),policy(f).filter(r=>r.kind===1));
   ctx.drawImage(strip,0,0,960,24,64,y+18,1152,39);
 });
}
function render(){
 closeMenu();clear();
 try{
   privateView();buttonState();
   if(busy||!['live','card'].includes(mode))return;
   status('Waiting for the audience window…');
   draw();
   const bitmap=buffer.transferToImageBitmap();
   preview.drawImage(bitmap,0,0);
   bus.postMessage({kind:'frame',seq,bitmap,sent:Date.now()});bitmap.close();
 }catch{pause();status('Rendering failed · Blacked out')}
}
function disconnect(){
 clear();bus?.close();bus=null;mode='offline';pause();
}
$('open').onclick=async()=>{
 if(bus || !model)return;
 const id=crypto.randomUUID();
 const session=bus=new BroadcastChannel(id);
 buttonState();status('Opening test card…');
 session.onmessage=({data})=>{
   if(bus!==session)return;
   if(data.kind==='ready'){
     mode='card';defaults();
   }else if(data.kind==='ack' && data.seq===seq){
     ack=seq;buttonState();
     status(mode==='card'?'Test card displayed':fields.some(f=>policy(f).some(s=>s.kind===2))?'Live · Includes a reveal':'Live · Masks active');
   }else if(data.kind==='closed')disconnect();
   else if(data.kind==='timeout')pause();
 };
 try{
   await chrome.windows.create({url:chrome.runtime.getURL('audience.html#'+id),type:'popup',width:1000,height:620});
 }catch{disconnect()}
};
$('start').onclick=()=>{
 if(!model||busy||mode==='card' && ack!==seq)return;
 mode='live';render();
};
$('pause').onclick=pause;
$('next').onclick=()=>{clear();project=1-project;defaults()};
$('reset').onclick=()=>{defaults()};
document.addEventListener('freeze',pause);
addEventListener('pagehide',disconnect);
addEventListener('error',pause);
addEventListener('unhandledrejection',pause);
setInterval(()=>{if(bus && ack===seq)bus.postMessage({kind:'beat',seq,sent:Date.now()})},350);
try{
 setEnabled(false);buttonState();
 graph=await create('graph');
 worker=new Worker('./worker.mjs',{type:'module'});
 worker.onerror=disable;
 worker.onmessageerror=disable;
 worker.onmessage=({data})=>{
  try{if(data.ready){model=true;defaults()}else finish(data)}catch(error){console.error(error);disable()}
 };
 scanTimer=setTimeout(disable,10000);
}catch{disable()}
