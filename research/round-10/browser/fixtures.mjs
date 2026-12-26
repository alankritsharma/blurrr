import {snapshot,fields} from './context.mjs';
const types=[
 ['password','Password','Kennwort','Account password','Passwort'],
 ['otp','OTP','Einmalcode','One-time code','Bestätigungscode'],
 ['api_key','API key','API-Schlüssel','API-Key','API Schlüssel'],
 ['password','Recovery phrase','Wiederherstellung','Seed phrase','Geheimphrase'],
 ['otp','Security code','Sicherheitscode','Verification code','PIN'],
 ['bearer','Access token','Zugangstoken','Sign-in token','Anmeldung'],
 ['private_key','Private key','Privater Schlüssel','Private key','Geheimschlüssel'],
 ['otp','Second factor','TAN','Unlock code','Entsperrcode']
];
const names=['Wardrobe','Calendar','Console','Deck','Portfolio','Vault','Ledger','Terminal','Library','Support','Inbox','Hub'];
const publicNames=['Reference','Seriennummer','Batch','Order','Ticket','Version','Project','Zimmer','Release','Invoice','Postleitzahl','Sendung'];
const layouts=['autocomplete','aria','vertical','inline','below','right','explicit','assist','missing','vertical'];
function val(n,k){
 const key=String(n*139%999983).padStart(6,'0');
 return k===1||k===4||k===7?key.slice(0,3)+'-'+key.slice(3):k===3?'ash pine fern '+String.fromCharCode(97+n%26,97+Math.floor(n/26)%26,97+Math.floor(n/676)%26):'maple_'+key+'_w';
}
export function specs(split){
 const n={train:4000,test:1000,events:200}[split],start={train:11,test:10000,events:20000}[split],a=[];
 for(let i=0;i<n;i++){
  const group=i%10,k=(i+Math.floor(i/10))%types.length;
  const s={n:i+start,k,lang:Math.floor(i/10)%2,layout:layouts[group],flip:Math.floor(i/20)%2,split};
  const active=((i*3+Math.floor(i/20))%2);
  for(const side of split==='events'?[-1,active,1-active]:[active,-1])a.push({...s,side});
 }
 return a;
}
export function makePanel(){
 const root=document.body.appendChild(document.createElement('main'));
 Object.assign(root.style,{position:'relative',width:'1000px',height:'300px'});
 function add(tag){
  const n=root.appendChild(document.createElement(tag));
  Object.assign(n.style,{position:'absolute',boxSizing:'border-box',margin:'0',padding:'0',height:'27px'});
  return n;
 }
 const heading=add('h3'),labels=[add('label'),add('label')],inputs=[add('input'),add('input')];
 inputs.forEach((v,i)=>v.id='panel'+i);
 return s=>{
  const {n,side,layout,flip,k,lang,split}=s,train=split==='train',isMeta=['aria','autocomplete','missing','assist'].includes(layout);
  const role=types[k][1+lang+(train?0:2)];
  const width=train?165+n%35:215+n%23,gap=train?(6+n%14):(9+n%18);
  const inline=layout==='inline'||layout==='right',reverse=layout==='below'||layout==='right';
  const pub=publicNames[n%(train?6:5)+(train?0:6)];
  heading.textContent=names[n%(train?6:6)+(train?0:6)]+' '+n;
  for(const i of [0,1]){
   const input=inputs[i],label=labels[i];
   const sensitive=side===i;
   input.value=val(2*n+i,k);input.autocomplete='off';input.removeAttribute('aria-label');input.removeAttribute('aria-labelledby');
   label.htmlFor='';label.id='descriptor'+i;
   // Ambiguous rows have identical text and geometry to their paired public controls.
   const owner=i===0&&side!==-1?side:i===1&&side!==-1?1-side:i;
   label.textContent=isMeta?'Value '+(i+1):owner===side?role:pub;
   if(layout==='explicit')label.htmlFor=inputs[owner].id;
   if(layout==='aria'||layout==='assist')input.setAttribute('aria-label',sensitive?role:pub);
   if(layout==='autocomplete'){
    if(sensitive)input.autocomplete=types[k][0]==='otp'?'one-time-code':'current-password';
    else input.autocomplete='off';
   }
   function place(node,slot,isLabel){
    const row=(slot+flip)%2;
    const axis=Number(isLabel===reverse);
    const x=inline?axis*(width+gap):row*(width+50);
    const y=inline?row*95:axis*(27+gap);
    Object.assign(node.style,{left:x+'px',top:45+y+'px',width:width+'px'});
   }
   place(input,i,false);place(label,layout==='explicit'?1-owner:owner,true);
   input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const view=snapshot(root);
  const target=view.parts.find(p=>p.node===inputs[side]);
  const spans=target?[{start:target.start,end:target.end,label:types[k][0]}]:[];
  return {view,spans,inputs};
 };
}
export function training(){
 const mount=makePanel(),rows=[];
 for(const spec of specs('train')){
  const {view,inputs}=mount(spec);
  for(const {node,f,edges} of fields(view))rows.push([+(node===inputs[spec.side]),...f,...edges.flat()]);
 }
 return rows;
}
