// Runs inside the actual unpacked extension window through Playwright.
export async function inspect(){
 const canvas=document.querySelector('canvas'),out=document.createElement('canvas');
 out.width=1280;out.height=720;
 const ctx=out.getContext('2d',{alpha:false,willReadFrequently:true});
 const source=canvas.getContext('2d');
 function score(c){
   const data=c.getImageData(0,0,1280,720).data;
   function region(x,y,w,h){
     let pixels=0;
     for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels+=+(data[4*(1280*j+i)]>150);
     return pixels;
   }
   function ink(i,start,end){
     return region(74+18*start,203+i*73,18*(end-start)-2,39);
   }
   return {all:region(0,0,1280,720),project:ink(0,9,18),key:ink(1,9,24),
     user:ink(2,7,12),domain:ink(2,12,24),copy:ink(3,9,26),password:ink(4,10,23),message:ink(6,0,12),release:ink(5,9,15)};
 }
 const pre=score(source);
 let error,decoded;
 const fail=e=>{error=e};
 const decoder=new VideoDecoder({error:fail,output(f){ctx.drawImage(f,0,0);f.close();decoded=score(ctx)}});
 decoder.configure({codec:'vp8',codedWidth:1280,codedHeight:720});
 const encoder=new VideoEncoder({error:fail,output(packet){decoder.decode(packet)}});
 encoder.configure({codec:'vp8',width:1280,height:720,framerate:30,bitrate:8000000,latencyMode:'realtime'});
 const frame=new VideoFrame(canvas,{timestamp:0});
 encoder.encode(frame,{keyFrame:true});frame.close();
 await encoder.flush();await decoder.flush();
 encoder.close();decoder.close();
 if(error)throw error;
 return {pre,decoded};
}
