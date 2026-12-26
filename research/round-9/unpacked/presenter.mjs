import {create} from './model.mjs';
import {decide,readField} from './policy.mjs';
let weights,branch=0;
import {layout,paint} from './paint.mjs';

const $=id=>document.getElementById(id);
const preview=$('preview').getContext('2d',{alpha:false});
const buffer=new OffscreenCanvas(1280,720),ctx=buffer.getContext('2d',{alpha:false});
const strip=new OffscreenCanvas(1536,128),line=strip.getContext('2d',{alpha:false});
const projects=[['atlas-247','mock_violet.74!','mira','DemoSpruce!74'],['summit-318','mock_indigo.39!','laura','DemoWillow!38']];
let model,project=0,fields=[],bus,seq=0,mode='offline',context,ack=-1;
function status(s){$('status').textContent=s}
function defaults(){
 const [slug,key,owner,pw]=projects[project];
 fields=['Project: '+slug,'API key: '+key,'Owner: '+owner+'@example.test','Billing: '+owner+'@example.test','Password: '+pw,'Release: v2.4.1']
   .map((text,index)=>{
     const start=text.indexOf(': ')+2,end=text.length;
     // Static demo controls isolate rendering from detector quality.
     const auto=index>0&&index<5?[{start,end}]:[];
     return {text,start,end,auto,edits:[],risk:index===1||index===4};
   });
 updateMessage();
}
function updateMessage(){
 const step=Number($('update').value);
 const el=$('entry');
 el.value=['Blue','Blue Hill','Blue Hill 43','Blue Hill 43'][step-1];
 const suffix=step===4?[' is the password.',' is the project title.',''][branch]:'';
 el.setAttribute('aria-description',suffix);
 el.setAttribute('aria-busy',String(!suffix));
 $('step').textContent=step+' of 4';
 for(const b of document.querySelectorAll('[data-branch]')) b.setAttribute('aria-pressed',String(+b.dataset.branch===branch));
 const x=readField(el), {action,out}=decide(x,weights,model);
 const text=x.value+x.role;
 fields[6]={text,start:0,end:x.value.length,auto:out,edits:[],risk:true,action};
 $('reason').textContent={HOLD:'Waiting for context. The changing value stays covered.',MASK:'A credential cue or detector hit keeps the value covered.',SHOW:'The policy permits this value. Check the outgoing preview.'}[action];
}
function change(){
 clear();updateMessage();render();
}
$('update').oninput=change;
for(const b of document.querySelectorAll('[data-branch]'))b.onclick=()=>{
 branch=+b.dataset.branch;$('update').value=4;change();
};
function setEnabled(on){
 $('update').disabled=!on;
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
 $('fields').replaceChildren(...fields.map((field,i)=>{
   const div=document.createElement('div'),code=document.createElement('code'),tag=document.createElement('span');
   div.className='field';div.tabIndex=0;
   const runs=policy(field);
   for(const run of runs){
     const n=document.createElement(run.kind?'mark':'samp');
     n.textContent=field.text.slice(run.start,run.end);
     if(run.kind===2)n.className='shown';
     code.append(n);
   }
   tag.textContent=runs.some(r=>r.kind===2)?'Revealed':field.action&&!field.edits.length?field.action:runs.some(r=>r.kind===1)?'Masked':'Public';
   div.append(code,tag);
   div.oncontextmenu=e=>{e.preventDefault();menu(e,i,code)};
   div.onkeydown=e=>{if(e.shiftKey && e.key==='F10'){e.preventDefault();menu(e,i,code)}};
   return div;
 }));
}
function menu(e,i,code){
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
   b.disabled=(['hide','show'].includes(b.dataset.do)&&!range) || (['show','reveal'].includes(b.dataset.do)&&mode!=='live');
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
 const show=op==='reveal'||op==='show';
 if(show && (mode!=='live' || (field.risk && !confirm('Reveal this synthetic credential to the audience?'))))return;
 if(op==='auto')field.edits=[];
 else {
   const area=['show','hide'].includes(op)?range:op==='whole'?{start:0,end:field.text.length}:{start:field.start,end:field.end};
   if(area)field.edits.push({...area,show});
 }
 render();
};
function closeMenu(){$('menu').hidden=true;context=null}
document.addEventListener('pointerdown',e=>{if(!$('menu').contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();pause()}});
function buttonState(){
 setEnabled(!!model);$('next').disabled=$('reset').disabled=!model;
 $('start').hidden=mode==='live';
 $('start').disabled=!['card','paused'].includes(mode) || (mode==='card' && seq!==ack);
 $('start').textContent=mode==='paused'?'Resume with masks':'I see the test card · Start';
 $('open').disabled=!!bus || !model;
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
   if(!['live','card'].includes(mode))return;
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
     defaults();mode='card';render();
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
 if(mode==='card' && ack!==seq)return;
 mode='live';render();
};
$('pause').onclick=pause;
$('next').onclick=()=>{clear();project=1-project;defaults();render()};
$('reset').onclick=()=>{defaults();render()};
document.addEventListener('freeze',pause);
addEventListener('pagehide',disconnect);
addEventListener('error',pause);
addEventListener('unhandledrejection',pause);
setInterval(()=>{if(bus && ack===seq)bus.postMessage({kind:'beat',seq,sent:Date.now()})},350);
try{
 setEnabled(false);buttonState();
 weights=(await fetch('./policy.json').then(r=>r.json())).weights;
 model=await create();
 defaults();render();status('Ready for a synthetic rehearsal');
}catch{model=null;pause();status('Model unavailable · Output disabled')}
