import {create} from './model.mjs';
import {decide} from './policy.mjs';
const detector=await create(), weights=(await (await fetch('./policy.json')).json()).weights;
// Only cache text analysis. The graph and accessibility checks are always rerun.
const cache=new Map();
self.onmessage=({data:{revision,texts,message}})=>{
 const rows=texts.map(text=>{
  if(cache.has(text))return cache.get(text);
  const detail=typeof detector.explain==='function'?detector.explain(text):null;
  const hits=detail?detail.map(({start,end})=>({start,end})):detector(text);
  const result={hits,detail:detail??[]};
  if(cache.size>=20)cache.delete(cache.keys().next().value);
  cache.set(text,result);return result;
 });
 const note=decide(message,weights,detector);
 self.postMessage({revision,rows,note});
};
self.postMessage({ready:true});
