import {describe} from '../../round9/verifier/features.mjs';
import {probability} from '../../../tiny.mjs';
export async function reviewer(){
 const [first,second,cal]=await Promise.all(['detector','review','calibration'].map(async k=>{
  const u=new URL(k+'.json',import.meta.url);
  return u.protocol==='file:'?JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8')):(await fetch(u)).json();
 }));
 return (text,regions)=>regions.map(r=>{
  const {f,locked}=describe(text,r,regions.length);
  const score=probability(second,[...f,probability(first,f)]);
  const mandatory=locked||r.sources.some(x=>x!=='incumbent')||/\b(?:otp|pin|password|passphrase|secret|token|passwort|kennwort|schlüssel|bearer|cookie|recovery)\b/iu.test(text);
  return {...r,score,level:mandatory?'mandatory':score<cal.cut?'review':'probable'};
 });
}
