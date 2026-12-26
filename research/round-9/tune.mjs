import {makeDetector} from './models.mjs';
import {rows} from '../round7/fits/data.mjs';
import {score} from '../round6/common.mjs';
import {writeFileSync} from 'node:fs';
const dev=rows('dev'),curve=[];
for(const cut of [.05,.1,.2,.3,.4,.5,.65,.8,.9,.95,.99]){
 const d=await makeDetector('hybrid1m',cut);
 const m=score(dev.map(r=>({...r,ms:0,output:d(r.text)})));
 curve.push({cut,covered:m.critical.covered,alarms:m.falseAlarms,loss:m.benignMasked});
}
curve.sort((a,b)=>b.covered-a.covered||a.loss-b.loss||a.alarms-b.alarms||b.cut-a.cut);
console.table(curve);writeFileSync('next/round9/tuning.json',JSON.stringify(curve,null,2))
