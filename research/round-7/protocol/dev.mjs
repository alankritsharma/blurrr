import fs from 'node:fs';
import {score} from '../round3/common.mjs';
import {scorer,decode} from './mini/infer.mjs';
import {merge} from '../tree/parser.mjs';
import {arms,added,makeDetector} from './models.mjs';
const root='next/round7/';
const rows=[...['','-round2','-round3','-round4'].flatMap(s=>fs.readFileSync(root+'v3/data/dev'+s+'.jsonl','utf8').trim().split('\n').map(l=>({...JSON.parse(l),four:s==='-round4'})))];
const assess=items=>{
 const a=score(items),b=score(items.filter(r=>r.four));
 return {pooled:a,targeted:b};
};
const utility=({pooled:a,targeted:b})=>b.critical.covered/b.critical.total-.25*b.falseAlarms/b.clean-1.25*b.benignMasked+.35*(a.critical.covered/a.critical.total-.20*a.falseAlarms/a.clean-a.benignMasked);
const calibration={},grids={};
for(const arm of arms){
 const predict=await scorer(arm);
 const units=rows.map(r=>predict(r.text));
 const sweep=Array.from({length:11},(_,i)=>-3+i*.5).map(cut=>{
   const m=assess(rows.map((r,j)=>({...r,ms:0,output:merge(decode(units[j],cut,arm!=='plain'))})));
   return {cut,utility:utility(m),...m}
 }).sort((a,b)=>b.utility-a.utility);
 grids[arm]=sweep;calibration[arm]={cut:sweep[0].cut,utility:sweep[0].utility};
}
calibration.fusionArm=arms.slice().sort((a,b)=>calibration[b].utility-calibration[a].utility)[0];
fs.writeFileSync(root+'mini/selection.json',JSON.stringify(calibration,null,2));
fs.writeFileSync(root+'results/development-thresholds.json',JSON.stringify(grids,null,2));
const roster=[];
for(const id of ['recall6',...added]){
 const detect=await makeDetector(id);
 const m=assess(rows.map(r=>{
  const begin=performance.now(),output=detect(r.text);
  return {...r,output,ms:performance.now()-begin}
 }));
 roster.push({id,...m,utility:utility(m)});
 console.log(id,m.targeted.critical.covered,m.targeted.falseAlarms,m.targeted.labels.password.covered,m.pooled.critical.covered,m.pooled.falseAlarms,m.utility)
}
// Privacy first, then false masking. Development suites intentionally overweight targeted credentials.
const choose=roster.filter(m=>added.includes(m.id)).sort((a,b)=>
 b.targeted.critical.covered-a.targeted.critical.covered||b.pooled.critical.covered-a.pooled.critical.covered||
 a.targeted.falseAlarms-b.targeted.falseAlarms||a.pooled.benignMasked-b.pooled.benignMasked||a.pooled.p95-b.pooled.p95);
fs.writeFileSync(root+'results/development.json',JSON.stringify({selected:choose[0].id,calibration,roster},null,2));
console.log('Development selection',choose[0].id);
