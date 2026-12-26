import {units} from './token.mjs';
import fs from 'node:fs';
const overlaps=(x,y)=>x.end>y.start&&y.end>x.start;
for(const s of ['train','dev']){
 const rows=[];
 for(const suffix of ['','-round2','-round3','-round4']){
 const file=s+suffix, path='.cache/teacher-'+file+'.json';
 const teacher=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{};
 for(const r of fs.readFileSync('v3/data/'+file+'.jsonl','utf8').trim().split('\n').map(JSON.parse)){
  const ts=units(r.text);
  const a=ts.map((t,i)=>{
    const g=r.spans.find(x=>overlaps(x,t)),risk=g&&['password','api_key','cookie','otp','bearer','connection','link','private_key'].includes(g.label)
    return [...t.ids,+!!g,+(!!g&&t.start<=g.start),+(!!g&&t.end>=g.end),risk?r.spans.indexOf(g)+1:0,teacher[r.id]?+teacher[r.id].some(x=>overlaps(t,x)):-1];
  });
  const ends=Array.from(new Set([0,...Array.from({length:Math.max(0,Math.ceil((a.length-128)/96))},(_,j)=>Math.min(a.length-128,96*(j+1)))]));
  for(const start of ends)rows.push([file,r.pair||'',a.slice(start,start+128)])
 }
 }
 fs.writeFileSync('.cache/'+s+'.json',JSON.stringify(rows));console.log(s,rows.length);
}
