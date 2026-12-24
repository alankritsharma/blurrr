export const files = {
  v1:'models/blurrr-tiny.json',v2:'models/blurrr-tiny-v2.json',
  ...Object.fromEntries(['compact','standard','subset'].map(id=>[id,'publication/github/v2/models/candidates/'+id+'.json'])),
  nano:'.cache/nano/model_q4.onnx',v3:'next/tree/tiny-v3.json',
  fp32:'next/byte/fp32.bin',int8:'next/byte/int8.bin',
};
export const base=['rules','parser2','v1','compact','subset','standard','v2','nano'];
export const newModels=['parser3','v3','fp32','int8','parser3+int8','v3+int8','parser3+nano','v3+selective'];
export const models=[...base,...newModels];
export const components=id=>id.split('+').map(k=>k==='selective'?'nano':k);

export function union(spans){
 const out=[];
 for(const {start,end} of spans.sort((a,b)=>a.start-b.start)){
   if(out.length && out.at(-1).end>=start) out.at(-1).end=Math.max(end,out.at(-1).end);
   else out.push({start,end});
 }
 return out;
}

async function part(id){
 if(id==='rules') return (await import('./rules.mjs')).rules;
 if(id==='nano'){
   const {createRedactor}=await import('/node_modules/@newmean-ai/pii/dist/index.js');
   const nano=await createRedactor({size:'nano',variant:'q4',engine:'builtin',
     fetch:url=>fetch('/.cache/nano/'+new URL(url).pathname.split('/').pop())});
   if(!nano.info.verified) throw Error('Nano checksum failure');
   return text=>nano.detect(text);
 }
 if(['fp32','int8'].includes(id)) return (await import('../byte/infer.mjs')).loadByte(id);
 const mod=id==='v1'?await import('../../tiny.mjs'):['v3','parser3'].includes(id)?
  await import('../tree/infer.mjs'):await import('../../tiny-v2.mjs');
 if(id.startsWith('parser'))return mod.structured;
 const model=await fetch('/'+files[id]).then(r=>r.json());
 return text=>mod.detect(text,model);
}

export async function make(id){
 if(!models.includes(id))throw Error(id);
 const [first,second]=await Promise.all(components(id).map(part));
 return async text=>{
   let spans=await first(text);
   if(second && (!id.endsWith('selective') || !spans.length || /customer|address|name|phone|kontakt|kunde|anschrift|street|straße/i.test(text)))
     spans=spans.concat(await second(text));
   return union(spans);
 };
}
