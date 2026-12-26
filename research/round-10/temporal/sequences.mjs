const labels={
 train:{public:['Product ID','Ticket','Order reference','Tracking number','Project name','Flight'],private:['Login code','Verification code','Passphrase','One-time password','New password','Access PIN']},
 test:{public:['Shipping reference','Inventory','Route number','Artikelnummer','Bestellnummer','Öffentliche Referenz'],private:['Device confirmation','Unlock code','Secret phrase','Bestätigungscode','Zugangswort','Einmalcode']}
};
const hints={train:['Security','Delivery','Portal','Overview'],test:['Account safety','Shipment','Overview','Panel']};
function value(id,test){
 const a=String(100000+(id*1879+(test?311:0))%890000);
 const words=(test?'quartz rose clay reed moon peach dusk shore moss torch':'tree raven seed gull vine mud gold sun bird thyme').split(' ');
 return [a,a.slice(0,3)+'-'+a.slice(3),words[id%10]+' '+words[(id+3)%10]+' '+words[(id+5)%10],a.slice(0,2)+'Z-'+a.slice(3),'P'+a+'!x',a.slice(0,4)][id%6];
}
export function event(id,privateRole,split='train'){
 const idx=id%6, v=value(id,split==='test');
 const role=privateRole?'private':'public';
 // Some origins are predictive, some intentionally indistinguishable and some misleading.
 const h=id%5===0?2:id%5===1?3:(privateRole?0:1)^(id%17===0?1:0);
 const cue=hints[split][h];
 const title=labels[split][role][idx];
 return {id,role,v,cue,title,delay:1+(id%5),future:privateRole?'protect':'preserve'};
}
export function features({v,cue}){
 return [1,+/security|safety/i.test(cue),+/delivery|shipment/i.test(cue),+/^\d+$/.test(v),+/ /.test(v),+/-/.test(v),+v.includes('!')];
}
export function risk(e,m){return 1/(1+Math.exp(-features(e).reduce((s,f,i)=>s+f*m.w[i],0)))}
export function plan(s){
 const transitions=[];
 // A block is a paired sequence of changing roles with the exact same value.
 for(let j=0;j<20;j++){
  const id=8000+20*s+j,first=(s+j)%2===0;
  for(const secret of [first,!first]){
   const {cue,title,v,delay}=event(id,secret,'test');
   const ticks=22+(+secret);
   for(let f=0;f<ticks;f++){
    const known=f>=delay;
    const label=known?title:'…';
    const top=(j*31+s*3+(f>=12?71:0))%120;
    const text=cue+'\n'+label+'\n'+v;
    const start=text.length-v.length;
    transitions.push({v,cue,label,top,text,start,known,secret,session:s,block:j,step:f});
   }
  }
 }
 return transitions;
}
