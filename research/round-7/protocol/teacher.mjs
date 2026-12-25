import {createRedactor} from '@newmean-ai/pii';
import fs from 'node:fs';
import {score} from '../round3/common.mjs';
process.chdir('next/round7');const m=await createRedactor({size:'large',variant:'q4e',cache:false,fetch:async url=>new Response(fs.readFileSync('../../.cache/teacher7/'+String(url).split('/').pop()))});
if(!m.info.verified)throw Error('Teacher checksum');
const reports={};
for(const split of ['dev-round4','dev-round3','train-round4','train','train-round2','train-round3']){
 const rows=fs.readFileSync('v3/data/'+split+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
 const a={};const scored=[];
 for(const [i,r] of rows.entries()){
   if(split.startsWith('train')&&i%Math.ceil(rows.length/700))continue;
   const out=(await m.detect(r.text)).map(({start,end})=>({start,end}));
   a[r.id]=out;scored.push({...r,output:out,ms:0});
 }
 fs.writeFileSync('.cache/teacher-'+split+'.json',JSON.stringify(a));
 const s=score(scored);reports[split]=s;
 console.log(split,s.critical,s.falseAlarms,s.clean);fs.writeFileSync('results/teacher.json',JSON.stringify(reports,null,2))
}
