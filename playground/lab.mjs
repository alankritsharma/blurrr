import {createDetector} from '../core/index.mjs';
const examples=['Account: alice@example.test\nPassword: Maple!4427\nVerification code: 123456','Project: Orchid\nAPI_KEY=fictional_test_A7Y3P9L2K6\nBuild 2026.12','Projekt: Mondlicht\nPasswort: Winter-Sonne_42\nBestätigungscode: 371942','The public release number is 123456.\nProject title: Winter-Sonne_42'];
const source=document.querySelector('textarea'),cards=document.querySelector('#cards'),buttons=[...document.querySelectorAll('nav button')],pool=new Map();
let rev=0,timer;
function schedule(){
 const id=++rev;clearTimeout(timer);cards.textContent='Checking locally…';timer=setTimeout(()=>run(id),250);
}
async function run(id){
 const text=source.value;cards.replaceChildren();
 for(const [model,size] of [['small','300 KB'],['medium','1.11 MB'],['large','23.19 MB']]){
  if(id!==rev)return;
  const card=document.createElement('article');cards.append(card);
  const title=document.createElement('b');title.textContent=model[0].toUpperCase()+model.slice(1)+' · '+size;card.append(title);
  const body=document.createElement('div');body.textContent='Loading…';card.append(body);
  try{
   if(!pool.has(model))pool.set(model,createDetector({model}));
   const d=await pool.get(model);if(id!==rev)return;
   const t=performance.now(),hits=await d.detect(text),ms=performance.now()-t;
   body.replaceChildren();let j=0;
   for(const {start,end} of hits){
    body.append(text.slice(j,start));const mark=document.createElement('mark');mark.textContent='████';mark.ariaLabel='redacted';body.append(mark);j=end;
   }
   body.append(text.slice(j));const label=document.createElement('span');label.textContent=hits.length+' spans · '+ms.toFixed(2)+' ms';card.append(label);
  }catch{pool.delete(model);body.textContent='Model unavailable. Check the local server and model files.'}
 }
}
buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));source.value=examples[i];schedule()});
source.oninput=()=>{buttons.forEach(x=>x.removeAttribute('aria-pressed'));schedule()};
document.querySelector('#run').onclick=schedule;buttons[0].click();
