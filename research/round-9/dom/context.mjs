import {merge} from '../../tree/parser.mjs';

// Adapter for a synthetic two-column panel. All returned ranges index the
// flattened text. A browser integration also needs a DOM range to pixel map.
const sensitive=/\b(?:password|passwort|kennwort|verification code|bestätigungscode|security code|sicherheitscode|api key|api.schlüssel|access token|zugangstoken|private key|privater schlüssel|one.time code|einmalcode|recovery phrase|wiederherstellungsphrase|pin)\b/iu;

export function snapshot(root){
 const parts=[];
 let text='';
 for(const node of root.querySelectorAll('h3,label,input,output,code')){
  if(!node.getClientRects().length)continue;
  const content=node.value??node.textContent;
  if(text)text+='\n';
  const start=text.length;
  text+=content;
  parts.push({node,content,start,end:text.length});
 }
 return {text,parts};
}
function metadata(node){
 const name=[node.name,node.getAttribute('aria-label'),node.title,
  ...Array.from(node.labels??[],n=>n.textContent),
  ...(node.getAttribute('aria-labelledby')??'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent)].join(' ');
 return node.type==='password'||/\b(?:current-password|new-password|one-time-code)\b/i.test(node.autocomplete)||sensitive.test(name);
}
function adjacent(node,labels){
 const r=node.getBoundingClientRect();
 return labels.some(({node:l,content})=>{
  const b=l.getBoundingClientRect(),gap=r.top-b.bottom;
  return sensitive.test(content)&&gap>=-1&&gap<36&&Math.min(b.right,r.right)-Math.max(b.left,r.left)>.5*Math.min(b.width,r.width);
 });
}
export function augment(view,base,mode){
 if(mode==='text')return base;
 const labels=view.parts.filter(p=>p.node.matches('label'));
 const extra=[];
 for(const {node,start,end,content} of view.parts){
  if(!node.matches('input,output,code')||!content.trim()||/^[•*]+$/u.test(content))continue;
  if(metadata(node)||(mode==='layout'&&adjacent(node,labels)))extra.push({start,end});
 }
 return merge([...base,...extra]);
}
