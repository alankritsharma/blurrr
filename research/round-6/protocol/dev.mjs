import {readFileSync} from 'node:fs';
import {read} from '../chrome/host.mjs';
import {rows,critical} from '../vinayak/common.mjs';
import {score} from '../round3/common.mjs';
import {makeProposals,rank} from '../round3/gate.mjs';
import {refine} from './infer.mjs';
const gen=await makeProposals(read('next/vinayak/varied/model.json'));
const root='next/round6/';
const load=f=>readFileSync(f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const models=['control','plus'].map(k=>read(root+k+'.json'));
for(const [split,data] of [['pr',load(root+'pr/v3/data/dev-round3')],['orig',rows('dev')],...([5,4,3].map(n=>['R'+n,load('next/round'+n+'/data/test')]))]){
 const all=data.map(r=>gen(r.text));
 for(const [id,m] of models.entries()){
 const preds=all.map(p=>rank(p,m));
 if(split==='orig'){
 const buf=readFileSync(root+'.cache/'+(id?'plus':'control')+'-ref.bin'),ref=new Float64Array(buf.buffer,buf.byteOffset,buf.byteLength/8);
 const err=Math.max(...preds.flat().map((p,i)=>Math.abs(p.score-ref[i])));if(!(err<1e-10))throw Error('parity');console.log('parity',id,err);
 }
 for(const wide of id?[false,true]:[false]){
 const set=data.map((r,i)=>({...r,ms:0,output:refine(r.text,preds[i],wide)}));
 const s=score(set);
 console.log(split,id,wide,s.target,s.critical,s.covered,s.falseAlarms,s.clean,s.benignMasked);
 if(id&&!wide){
 const seen=new Set();
 for(const r of set){
 const miss=r.spans.find(s=>critical(s)&&!r.output.some(o=>o.start<=s.start&&o.end>=s.end));
 if(miss&&!seen.has(r.screen)){seen.add(r.screen);console.log('miss',miss.label,r.text.slice(0,160).replaceAll('\n',' / '),r.output.map(o=>r.text.slice(o.start,o.end)).join('|').slice(0,80))}
 }
 }
 }
 }
}
