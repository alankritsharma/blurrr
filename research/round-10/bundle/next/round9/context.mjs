import {password,otp,other,publicRole} from '../round7/fits/proposals.mjs';
import {probability} from '../../tiny.mjs';
import {decode} from './mini/infer.mjs';
const features=(text,s,tokens,base)=>{
 const v=text.slice(s.start,s.end),l=text.slice(Math.max(0,s.start-50),s.start),r=text.slice(s.end,s.end+50);
 const logits=tokens.filter(t=>t.start<s.end&&t.end>s.start).map(t=>t.z);
 const ov=base.reduce((n,b)=>n+Math.max(0,Math.min(s.end,b.end)-Math.max(s.start,b.start)),0);
 return [v.length,text.length,v.length/text.length,s.start,text.length-s.end,ov,ov/v.length,base.length,Math.min(...logits),Math.max(...logits),logits.reduce((a,b)=>a+b)/logits.length,
 ...[l,r,v,text].flatMap(x=>[password,otp,other,publicRole,/\d/,/[!?@#]/,/\n/,/[:=]/,/\s/,/\b(?:example|sample|demo|beispiel|policy|never|share)/i].map(re=>+re.test(x)))];
};
export function propose(text,tokens,base){
 return decode(tokens,-2.5,true).filter(s=>!base.some(b=>b.start<=s.start&&b.end>=s.end)).map(s=>({...s,f:features(text,s,tokens,base)}));
}
export function gated(text,tokens,base,net,cut){
 return propose(text,tokens,base).filter(p=>probability(net,p.f)>=cut).map(({start,end})=>({start,end}));
}
