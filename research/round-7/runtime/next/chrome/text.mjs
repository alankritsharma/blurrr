import {make} from './models.mjs';
export async function setup({id,warm}){
 const start=performance.now();
 window.detect=await make(id);
 const loadMs=performance.now()-start;
 for(const text of warm) await window.detect(text);
 return {loadMs,heap:performance.memory?.usedJSHeapSize};
}
export async function batch(rows){
 const out=[];
 for(const text of rows){
   const t=performance.now(), spans=await window.detect(text);
   const ms=performance.now()-t;
   out.push({ms,output:spans});
 }
 return out;
}
