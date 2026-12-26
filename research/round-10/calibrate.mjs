import {scorer,decode} from './mini/infer.mjs';
import {rows} from '../round7/fits/data.mjs';
import {score} from '../round6/common.mjs';
import fs from 'node:fs';
const dev=[...rows('dev'),...fs.readFileSync('next/round10/experts/dev.jsonl','utf8').trim().split('\n').map(JSON.parse)];
const predict=await scorer('w48-1001'),tokens=dev.map(x=>predict(x.text));
const curve=[-3,-2,-1,0,.5,1,1.5,2,2.5,3,4,5].map(cut=>{
 const s=score(dev.map((r,i)=>({...r,ms:0,output:decode(tokens[i],cut,true)})));
 return {cut,coverage:s.critical,alarms:s.falseAlarms,loss:s.benignMasked,utility:s.critical.covered/s.critical.total-.3*s.falseAlarms/s.clean-1.5*s.benignMasked};
}).sort((a,b)=>b.utility-a.utility);
console.log(curve[0]);fs.writeFileSync('next/round10/mini/calibration.json',JSON.stringify(curve,null,2))
