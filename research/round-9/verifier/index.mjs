import {describe} from './features.mjs';
export function probability(m,f){
 let v;
 if(m.trees){
  v=m.bias;
  for(const tree of m.trees){
   let node=tree[0];
   while(node.length>1)node=tree[f[node[0]]<=node[1]?node[2]:node[3]];
   v+=node[0];
  }
 }else{
  let x=f.map((a,i)=>(a-m.mean[i])/m.scale[i]);
  for(const [j,l] of m.layers.entries())x=l.w.map((w,i)=>{
   let z=l.b[i];
   for(let q=0;q<x.length;q++)z+=w[q]*x[q];
   return j<m.layers.length-1?Math.max(0,z):z;
  });
  v=x[0];
 }
 return 1/(1+Math.exp(-v));
}
export async function create(kind){
 if(!['lr','tree','nn'].includes(kind))throw Error('Unknown verifier');
 const url=new URL(kind+'.json',import.meta.url);
 const m=url.protocol==='file:'&&typeof process!=='undefined'?
 JSON.parse(await (await import('node:fs/promises')).readFile(url,'utf8')):
 await (await fetch(url)).json();
 return (text,spans)=>spans.filter(s=>{
  if(s.locked||s.protected)return true;
  const {f,locked}=describe(text,s,spans.length);
  return locked||!(probability(m,f)<m.cut);
 });
}
