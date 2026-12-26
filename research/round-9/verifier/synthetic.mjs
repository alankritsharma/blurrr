import {makeDetector} from '../../round8/models.mjs';
import fs from 'node:fs';
const detect=await makeDetector('fixed');
for(const split of ['train','dev']){
 const rows=[],dev=split==='dev';
 for(let i=0;i<(dev?96:600);i++){
  const n=String((dev?6700:1300)+i),v=[n,n+'-'+(9100-i),'Berry!'+n,'Stern '+n+' Kamm','v'+n+'.3.0',n+'09'][i%6];
  const [yes,no]=dev?[
   ['Access PIN','Building code'],['Temporary password','Coupon code'],['Einmalcode','Bestellnummer'],['Zugangscode','Postleitzahl'],['One-time code','Discount code']
  ][i%5]:[
   ['Sign-in code','Reference code'],['Password','Release version'],['OTP','Order code'],['Kennwort','Rechnungsnummer'],['Verification code','Tracking code'],['PIN','Room'],['Passwort','Projektcode']
  ][i%7];
  for(const secret of [true,false]){
   const label=secret?yes:no;
   const body=[label+': '+v,label+'\n'+v,v+' | '+label,v+' is the '+label+' for today',label+' → '+v][Math.floor(i/6)%5];
   const header=dev?'Review details':'Account settings';
   const text=header+'\n'+body+'\n'+(i%2?'Password reset policy':'Updated yesterday');
   const start=text.indexOf(v);
   rows.push({source:'synthetic',text,spans:secret?[{start,end:start+v.length,label:'password'}]:[],p:detect(text)});
  }
 }
 fs.writeFileSync('.cache/pairs-'+split+'.json',JSON.stringify(rows));console.log(split,rows.length);
}
