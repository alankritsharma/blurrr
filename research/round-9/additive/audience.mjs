// The receiver has no model, source DOM, exception list or raw strings.
const target=document.querySelector('canvas'),ctx=target.getContext('2d',{alpha:false});
let expiry=0,rev=-1;
function black(){ctx.fillStyle='black';ctx.fillRect(0,0,target.width,target.height);expiry=0}
black();
if(location.hash.length===37){
 const bus=new BroadcastChannel(location.hash.slice(1));
 bus.onmessage=({data})=>{
   const {kind,seq,bitmap}=data;
   if(seq<rev){bitmap?.close();return}
   if(kind==='blank'){rev=seq;black()}
   if(kind==='frame'){
     rev=seq;
     try{
       if(Date.now()-data.sent>1500) return black();
       ctx.drawImage(bitmap,0,0);expiry=data.sent+1500;
       bus.postMessage({kind:'ack',seq});
     }catch{black()}finally{bitmap.close()}
   }
   if(kind==='beat' && rev===seq && expiry>Date.now() && Date.now()-data.sent<1000)expiry=data.sent+1500;
 };
 function stop(){black();bus.postMessage({kind:'timeout'})}
 setInterval(()=>{if(expiry && Date.now()>expiry)stop()},150);
 document.addEventListener('freeze',stop);
 addEventListener('pagehide',()=>{black();bus.postMessage({kind:'closed'});bus.close()});
 bus.postMessage({kind:'ready'});
}
