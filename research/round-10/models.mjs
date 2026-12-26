import {makeDetector as previous} from '../round9/models.mjs';
import {merge} from '../tree/parser.mjs';
import {relations} from './relations.mjs';
import {reviewer} from './verifier/index.mjs';
const join=(a,b)=>a.start<b.end&&a.end>b.start;
export async function makeDetector(id){
 if(id==='baseline')return previous('noVerifier');
 const u=new URL('roster.json',import.meta.url);
 const spec=(u.protocol==='file:'?JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8')):await (await fetch(u)).json())[id];
 if(!spec)throw Error(id);
 const {base,expert,extra,mini,review,cut}=spec;
 const raw=base?await previous(base):()=>[];
 const propose=expert?await (await import('./experts/index.mjs')).create(expert):null;
 const check=review?await reviewer():null;
 const nn=mini?await import('./mini/infer.mjs'):null;
 const predict=mini?await nn.scorer('w48-1001'):null;
 function explain(text){
  const pool=[];
  const add=(a,source)=>a.forEach(({start,end})=>pool.push({start,end,source}));
  add(raw(text),'incumbent');
  if(propose)add(propose(text,[],expert),expert==='both'?'relation specialist':expert);
  if(extra)add(relations(text,extra),'structured extraction');
  if(mini&&(mini==='always'||/pass|otp|unlock|öffne|secret|confirm|verif|sign.in|anmeld|code|pin\b|key|token|kennwort|geheim|authent|tresor|einmal|zugang|bestätig/iu.test(text))){
   const hits=nn.decode(predict(text),cut,true);
   add(mini==='always'?hits:hits.filter(s=>s.end-s.start<=120&&(s.end-s.start)<.8*text.length&&(mini!=='edge'||pool.some(t=>join(t,s)))),'multitask Mini');
  }
  const spans=merge(pool.map(({start,end})=>({start,end}))).map(s=>({...s,sources:[...new Set(pool.filter(p=>join(p,s)).map(p=>p.source))],level:'mandatory'}));
  return check?check(text,spans):spans;
 }
 const detector=text=>explain(text).map(({start,end})=>({start,end}));
 detector.explain=explain;
 return detector;
}
