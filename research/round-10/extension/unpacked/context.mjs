// Inputs are visible DOM nodes inside the caller's synthetic panel. Never
// cache decisions on the basis of text alone: accessible names and geometry
// can both change independently of the visible text.
const risk=/password|passwort|kennwort|private key|privater schlüssel|geheim|api[ _-]?(?:key|schlüssel)|security code|sicherheitscode|verif(?:y|ication)|bestätigung|einmal(?:code|pass)|one[ _-]?time|authentic|zugang|access token|recovery|wiederherstell|unlock|entsperr|second factor|\b(?:otp|pin|totp|tan)\b|einlogg|sign[ -]?in|2fa|seed phrase|anmeld/iu;
const pub=/invoice|order|auftrag|bestellung|referen|ticket|postal|postleitzahl|serial|serien|beispiel|example|release|room|zimmer|batch|version|status|sample|demo|tracking|project|projekt|public|öffentlich|sendung/iu;
const role=s=>[+risk.test(s),+pub.test(s)];
export function snapshot(root){
 const parts=[];let text='';
 for(const node of root.querySelectorAll('h2,h3,label,dt,input,textarea,output,code,[role="textbox"]')){
  if(!node.getClientRects().length||getComputedStyle(node).visibility!=='visible')continue;
  const content=node.value??node.textContent;
  if(!content.trim())continue;
  if(text)text+='\n';const start=text.length;text+=content;
  parts.push({node,content,start,end:text.length,rect:node.getBoundingClientRect()});
 }
 return {text,parts};
}
function extract(p,labels){
 const n=p.node, r=p.rect;
 const names=[n.name,n.title,n.placeholder,n.getAttribute('aria-label'),
  ...Array.from(n.labels||[],l=>l.textContent),
  ...(n.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>n.ownerDocument.getElementById(id)?.textContent)].join(' ');
 const lock=n.type==='password'||/\b(?:current-password|new-password|one-time-code)\b/i.test(n.autocomplete)||risk.test(names);
 const f=[+lock,+pub.test(names),+/^\d[\d-]+$/.test(p.content),+p.content.includes(' '),+n.matches('input,textarea')];
 const edges=labels.map(l=>{
  const b=l.rect,left=Math.abs(r.left-b.left),top=Math.abs(r.top-b.top);
  const x=(r.left+r.right-b.left-b.right)/2, y=(r.top+r.bottom-b.top-b.bottom)/2;
  const gapX=Math.max(0,Math.abs(x)-(b.width+r.width)/2),gapY=Math.max(0,Math.abs(y)-(b.height+r.height)/2);
  return [...role(l.content),+!!l.node.control,+(l.node.control===n),+(l.node.parentElement===n.parentElement),
   +(x>0),+(y>0),+(left<10),+(top<10),Math.min(2,gapX/80),Math.min(2,gapY/80),
   Math.min(2,Math.abs(x)/200),Math.min(2,Math.abs(y)/100)];
 }).sort((a,b)=>a[9]+a[10]-b[9]-b[10]||a[11]+a[12]-b[11]-b[12]).slice(0,2);
 while(edges.length<2)edges.push(new Array(13).fill(0));
 return {f,edges};
}
export function fields(view){
 const labels=view.parts.filter(p=>p.node.matches('label,dt'));
 return view.parts.filter(p=>p.node.matches('input,textarea,output,code,[role="textbox"]')).map(p=>({...p,...extract(p,labels)}));
}
function layer({w,b},x){return w.map((row,i)=>row.reduce((s,a,j)=>s+a*x[j],b[i]))}
function graph(m,f,edges){
 const msg=edges.map(edge=>layer(m.message,edge).map(v=>Math.max(0,v)));
 const pooled=msg[0].map((v,i)=>v+msg[1][i]);
 const h=layer(m.mix,[...f,...pooled]).map(v=>Math.max(0,v));
 return layer(m.out,h)[0];
}
function tree(m,x){
 let z=m.bias;
 for(const t of m.trees){
  let n=t[0];
  while(n.length>1)n=t[x[n[0]]<=n[1]?n[2]:n[3]];
  z+=n[0];
 }
 return z;
}
export async function create(mode='graph'){
 if(!['text','metadata','layout','tree','graph'].includes(mode))throw Error('Unknown browser mode');
 const model=['tree','graph'].includes(mode)?await (await fetch(new URL(mode+'.json',import.meta.url))).json():null;
 return (view,base=[])=>{
  if(mode==='text')return base;
  const spans=base.map(({start,end})=>({start,end}));
  for(const {start,end,f,edges} of fields(view)){
   const near=edges[0];
   const spatial=near[0]&&(!near[2]||near[3])&&((near[6]&&near[7]&&near[10]<.6)||(near[5]&&near[8]&&near[9]<.6));
   if(f[0]||(mode==='layout'&&spatial)||(mode==='tree'&&tree(model,[...f,...edges.flat()])>=0)||(mode==='graph'&&graph(model,f,edges)>=0))spans.push({start,end});
  }
  const out=[];
  for(const s of spans.sort((a,b)=>a.start-b.start)){
   if(out.length&&out.at(-1).end>=s.start)out.at(-1).end=Math.max(s.end,out.at(-1).end);
   else out.push(s);
  }
  return out;
 };
}
