import {layout,paint,width,height,step,line} from '../../extension/paint.mjs';

const now=()=>performance.now();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function surface(w=width,h=height){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d',{alpha:false,willReadFrequently:true});
}
function stamp(data){
 let n=0;
 for(let j=0;j<16;j++)if(data[4*(124*width+10*j+4)]>128)n|=1<<j;
 return n;
}
// Locate the actual bright stroke pixels on a separate unredacted reference.
// A single surviving bright sample counts as a leak, regardless of readability.
function truth(ctx,cells,spans){
 paint(ctx,cells,[]);
 const data=ctx.getImageData(0,0,width,height).data,secret=[],publicInk=[],criticalInk=[],targetInk=[];
 for(const c of cells){
   const span=spans.find(s=>s.start<c.end && s.end>c.start);
   const target=span?secret:publicInk;
   const focused=span?.label==='password'||span?.label==='otp';
   for(let y=c.y;y<c.y+line;y++){
     for(let i=4*(width*y+c.x),end=i+4*step;i<end;i+=4) if(data[i]>150){target.push(i);if(focused)targetInk.push(i);if(focused||['api_key','cookie','link','bearer','connection','private_key'].includes(span?.label))criticalInk.push(i)}
   }
 }
 if(spans.length && !secret.length)throw Error('Missing reference ink');
 return {secret,publicInk,targetInk,criticalInk};
}
function visible(data,indices){
 let count=0;for(let i=0;i<indices.length;i++) if(data[indices[i]]>128)count++;
 return count;
}
export async function video({rows,sequence,dynamic=false,control='model'}){
 const w=dynamic?1920:width,h=dynamic?1080:height;
 const source=surface(),output=surface(w,h),ref=surface(),decoded=surface();
 const records=[],pending=new Map();
 let fatal,bytes=0;
 const error=e=>{fatal=e};
 const decoder=new VideoDecoder({error,output(frame){
   try{
     const {record,ink}=pending.get(frame.timestamp);
     pending.delete(frame.timestamp);
     record.arrival=now()-start;
     decoded.drawImage(frame,0,0);
     const data=decoded.getImageData(0,0,width,height).data;
     record.stamp=stamp(data);
     record.rxInk=visible(data,ink.secret);
     record.rxCritical=visible(data,ink.criticalInk);record.rxTarget=visible(data,ink.targetInk);
     record.rxPublic=visible(data,ink.publicInk);
   }catch(e){fatal=e}finally{frame.close()}
 }});
 decoder.configure({codec:'vp8',codedWidth:w,codedHeight:h});
 const encoder=new VideoEncoder({error,output(chunk){
   bytes+=chunk.byteLength;
   try{decoder.decode(chunk)}catch(e){fatal=e}
 }});
 encoder.configure({codec:'vp8',width:w,height:h,bitrate:dynamic?12e6:6e6,framerate:30,latencyMode:'realtime'});
 const cache=new Map();
 function prepare(i){
   const row=rows[i],cells=layout(row.text);
   return {cells,ink:truth(ref,cells,row.spans)};
 }
 if(dynamic)for(const i of new Set(sequence))cache.set(i,prepare(i));
 output.fillStyle='#101828';output.fillRect(0,0,w,h);
 let prev=[],last=0;
 const start=now();
 for(const [f,i] of sequence.entries()){
   const row=rows[i],target=f*1000/30;
   if(dynamic && start+target>now())await sleep(start+target-now());
   const t=now();
   if(dynamic && t-start-target>100 && records.at(-1)?.black){
     records.push({f,i,scheduled:target,begin:t-start,black:true,skipped:true});continue;
   }
   const {cells,ink}=cache.get(i)??prepare(i);
   const record={f,i,scheduled:dynamic?target:t-start,begin:t-start,goldInk:ink.secret.length,publicInk:ink.publicInk.length};
   records.push(record);
   const out=control==='oracle'?row.spans:control==='sample'?
      ((f+3)%6===0?prev=row.spans:prev):dynamic?await window.detect(row.observation):row.output;
   paint(source,cells,out,f);
   if(dynamic && now()-start-target>100){
     record.black=true;output.fillStyle='black';output.fillRect(0,0,w,h);
    }else {
     if(records.at(-2)?.black){output.fillStyle='#101828';output.fillRect(0,0,w,h)}
     output.drawImage(source.canvas,0,0);
   }
   record.release=now()-start;
   const data=output.getImageData(0,0,width,height).data;
   record.preInk=visible(data,ink.secret);
   record.preCritical=visible(data,ink.criticalInk);record.preTarget=visible(data,ink.targetInk);
   record.prePublic=visible(data,ink.publicInk);
   const timestamp=Math.round(target*1000);
   const frame=new VideoFrame(output.canvas,{timestamp});
   pending.set(timestamp,{record,ink});
   encoder.encode(frame,{keyFrame:f%60===0});frame.close();
   if(encoder.encodeQueueSize>3 || f-last>=32){
     await encoder.flush();last=f;
   }
   if(fatal)throw fatal;
 }
 await encoder.flush();await decoder.flush();
 if(fatal)throw fatal;
 encoder.close();decoder.close();
 return {w,h,control,bytes,elapsed:now()-start,records};
}
