import fs from 'node:fs';
import {options} from './index.mjs';
export function rows(split){
 return ['','-round2','-round3','-round4'].flatMap(s=>fs.readFileSync('../../round7/v3/data/'+split+s+'.jsonl','utf8').trim().split('\n').map(JSON.parse));
}
export function generate(split){
 const out=[],terms='silver mint bicycle red lemon terra atlas reef garden pepper radish maple linden berg wald ampel see ozean punkt segel'.split(' ');
 const train=split==='train';
 const pair=(v,a,b,label)=>{
  for(const [text,privateValue] of [[a,true],[b,false]]){
   const start=text.indexOf(v);
   out.push({text,spans:privateValue?[{label,start,end:start+v.length}]:[]});
  }
 };
 for(let i=0;i<(train?600:100);i++){
  const n=i+(train?0:900);
  const number=String(1000+n*7)+[' ','-',''][i%3]+String(9999-n*3);
  const v=Array.from({length:2+i%4},(_,j)=>terms[(n+7*j)%terms.length]).join(' ')+(i%3?'':n);
  if(train){
   pair(number,'Type '+number+' to sign in','Order '+number+' to ship','otp');
   pair(number,number+'\nFür die Anmeldung verwenden',number+'\nFür die Bestellung verwenden','otp');
   pair(v,'Inbox opened. '+v+' is your new password','Inbox opened. '+v+' is a public title','password');
   pair(v,v+' is your password',v+' is your public title','password');
   pair(v,'Zugang\n'+v+'\nAls Passwort verwenden','Produkt\n'+v+'\nAls Titel verwenden','password');
  }else{
   pair(number,'Login approval\n'+number,'Tracking number\n'+number,'otp');
   pair(number,number+'\nVerify your account',number+'\nConfirm shipping status','otp');
   pair(v,'🔒\n'+v+'\nYour passphrase','🔒\n'+v+'\nYour product title','password');
   pair(v,'Updates posted! '+v+' is the guest password','Updates posted! '+v+' is the public title','password');
   pair(v,'Kennwort:\n'+v,'Projekttitel:\n'+v,'password');
  }
 }
 return out;
}
