import {makeDetector as prior,wrapped} from '../round8/models.mjs';
import {anchors} from '../round7/protect.mjs';
import {merge} from '../tree/parser.mjs';
import {makeDetector as r7,json} from '../round7/models.mjs';
import {makeProposals} from '../round7/fits/proposals.mjs';
import {refine} from '../round6/infer.mjs';
import {rank} from '../round3/gate.mjs';
import {gated} from './context.mjs';
import {scorer,decode} from './mini/infer.mjs';
const asset=p=>json('../round9/'+p+'.json');
const cue=/pass(?:word|wort|phrase|code)|kennwort|geheim|zugang|sicherheits|pin\b|\botp\b|t[aä]n\b|second factor|authentic|verif|bestätig|sign.in|log.in|einmal|anmeld|2fa|unlock|recovery|seed phrase|access code|token|secret|api.?key|bearer|freischalt|entsperr|code\b/iu;
const negative=/\b(?:placeholder|example|sample|demo|beispiel|policy|disabled|version|reference|invoice|tracking|order|ticket|postal|coupon|promo|release|public|öffentlich|rechnung|bestellung)\b/iu;
const overlaps=(x,y)=>x.end>y.start&&x.start<y.end;
async function scaled(tree,gate){
 const propose=await makeProposals(await asset(tree||'../round7/fits/tree'));
 const net=await asset(gate?'gate':'../round7/fits/refit');
 return text=>merge([...refine(text,rank(propose(text),net),true),...anchors(text),...wrapped(text)]);
}
export async function makeDetector(id,override){
 if(id==='fixed'||id==='legacy48')return prior(id==='fixed'?'fixed':'w48');
 const config=await asset('config'),spec=config.models[id];
 if(spec.rules)return t=>merge([...anchors(t),...wrapped(t)]);if(spec.single)return r7(spec.single);
 if(!spec)throw Error(id);
 const {mini,standalone,tree,gate,mode,verify,always,cut,structured}=spec;
 const raw=standalone?null:tree||gate?await scaled(tree,gate):await prior('fixed');
 const extend=mode==='candidate'?((fn)=>(t,b)=>[...b,...fn(t)])((await import('./spans/index.mjs')).candidates):mode?await (await import('./spans/index.mjs')).create():null;
 const check=verify?await (await import('./verifier/index.mjs')).create(verify):null;
 const context=spec.context?await asset("context"):null;
 const predict=mini?await scorer(mini):null;
 const stats={calls:0,routed:0,checked:0,removed:0,added:0};
 function detect(text){
  stats.calls++;
  let spans=raw?raw(text):[];
  if(check&&spans.length){
   stats.checked++;
   const filtered=check(text,spans.map(s=>({...s})));
   stats.removed+=spans.length-filtered.length;spans=filtered;
  }
  if(extend)spans=merge(extend(text,spans,mode));
  if(!predict)return spans;
  const signal=cue.test(text),route=always||standalone||signal||spans.some(s=>/\d/.test(text.slice(s.start,s.end)));
  if(!route)return spans;
  stats.routed++;
  const tokens=predict(text);
  const candidates=context?gated(text,tokens,spans,context,override??cut):decode(tokens,cut,true);
  if(standalone)return merge(structured?[...candidates,...wrapped(text),...anchors(text)]:candidates);
  const added=candidates.filter(s=>{
   const linked=spans.some(t=>overlaps(s,t)),v=text.slice(s.start,s.end);
   if(!context&&!linked&&(!signal||negative.test(text)))return false;
   if(v.length>.8*text.length||v.length>120||/\n.*\n/.test(v))return false;
   return !spans.some(t=>t.start<=s.start&&t.end>=s.end);
  });
  stats.added+=added.length;
  return merge([...spans,...added]);
 }
 detect.stats=stats;return detect;
}
