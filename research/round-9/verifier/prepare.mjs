import {makeDetector} from '../../round8/models.mjs';
import fs from 'node:fs';
const detect=await makeDetector('fixed');
fs.mkdirSync('.cache',{recursive:true});
const seen=new Set();
for(const split of ['dev','train']){
 const rows=[];
 for(const suffix of ['','-round2','-round3','-round4']){
  const data=fs.readFileSync('../../round7/v3/data/'+split+suffix+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  for(const {text,spans} of data){
   if(split==='train'&&seen.has(text))continue;
   if(split==='dev')seen.add(text);
   rows.push({text,spans,p:detect(text),source:'v3'+suffix});
  }
 }
 fs.writeFileSync('.cache/'+split+'.json',JSON.stringify(rows));console.log(split,rows.length);
}
