import {gunzipSync} from 'node:zlib';
import fs from 'node:fs';
import {makeProposals} from '../round7/fits/proposals.mjs';
import {candidates} from '../round9/spans/index.mjs';
import {scorer,decode} from '../round9/mini/infer.mjs';
const a=fs.readFileSync('../round9/blind/test.jsonl','utf8').trim().split('\n').map(JSON.parse);
const run=id=>JSON.parse(gunzipSync(fs.readFileSync('../round9/results/'+id+'.gz'))).blind;
const base=run('noVerifier'),fixed=run('fixed'),span=run('span');
const gen=await makeProposals(JSON.parse(fs.readFileSync('../round7/fits/tree.json'))),model=await scorer('w48');
const errors=[],summary={};
for(const [i,r] of a.entries()){
 let issue;const g=r.spans[0],out=base[i].output;
 if(!g&&out.length)issue=fixed[i].output.length?'inherited alarm':span[i].output.length?'span alarm':'context alarm';
 if(g){
 const overlap=s=>s.start<g.end&&s.end>g.start, covers=s=>s.start<=g.start&&s.end>=g.end;
 if(out.some(covers))continue;
 const pool=[...gen(r.text),...candidates(r.text),...decode(model(r.text),-2.5,true)];
 issue=out.some(overlap)?'incomplete mask':pool.some(covers)?'unselected complete proposal':pool.some(overlap)?'partial proposal only':'no overlapping proposal';
 }
 if(issue){summary[issue]=(summary[issue]||0)+1;errors.push({...r,issue,out})}
}
console.log(summary);fs.writeFileSync('results/forensics.json',JSON.stringify({summary,errors}));
