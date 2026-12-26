import {units} from '../../round8/mini/token.mjs';
async function asset(file){
 const url=new URL(file,import.meta.url);
 if(url.protocol==='file:'&&typeof process!=='undefined'){
  const b=await (await import('node:fs/promises')).readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 }
 const r=await fetch(url);if(!r.ok)throw Error(file);return r.arrayBuffer();
}
export async function kernel(arm){
 const W=parseInt(arm.slice(1)); const {instance:{exports:e}}=await WebAssembly.instantiate(await asset('../../round8/mini/w'+W+'.wasm'));
 const data=await asset((arm.includes('-')?'':'../../round8/mini/')+arm+'.bin'),mem=e.memory.buffer,w=new Float32Array(mem,e.weights());
 let i=0,k=0;
 function unpack(n,d){
   const f=new Float32Array(data,i,n);i+=n*4;
   const a=new Int8Array(data,i,n*d);i+=a.length;
   for(let j=0;j<a.length;j++)w[k++]=a[j]*f[Math.floor(j/d)];
 }
 unpack(9473,W);
 for(let l=0;l<5;l++){unpack(3*W,W);unpack(1,W)}
 for(const d of [3*W,W,4]){unpack(W,d);unpack(1,d)}
 if(i!==data.byteLength)throw Error('truncated Mini');
 const input=new Uint16Array(mem,e.input(),512),out=new Float32Array(mem,e.output(),512);
 return arr=>{let j=0;for(const ids of arr)for(const id of ids)input[j++]=id;e.predict(arr.length);return out.slice(0,4*arr.length)};
}
export async function scorer(arm){
 const predict=await kernel(arm);
 return text=>{
   const a=units(text);
   for(let i=0;i<a.length;i+=96){
     const chunk=a.slice(i,i+128),out=predict(chunk.map(t=>t.ids));
     chunk.forEach((t,j)=>{
       const edge=Math.min(j,chunk.length-1-j);
       if(t.edge==null||edge>t.edge)Object.assign(t,{edge,z:out[4*j],left:out[4*j+1],right:out[4*j+2]});
     });
     if(i+128>=a.length)break;
   }
   return a
 }
}
export function decode(a,cut=0,edges=true){
 const out=[];
 for(let i=0;i<a.length;){
  if(a[i].z<cut||!a[i].v.trim()){i++;continue}
  let l=i,r=i;
  while(r+1<a.length&&(a[r+1].z>=cut||(!a[r+1].v.trim()&&a[r+2]?.z>=cut)))r++;
  while(r>i&&!a[r].v.trim())r--;
  if(edges){
   for(let j=1;j<=3&&l-j>=0;j++)if(a[l-j].left>0&&a[l-j].z>cut-3){l-=j;break}
   for(let j=1;j<=3&&r+j<a.length;j++)if(a[r+j].right>0&&a[r+j].z>cut-3){r+=j;break}
  }
  out.push({start:a[l].start,end:a[r].end});i=r+1;
 }
 return out;
}
