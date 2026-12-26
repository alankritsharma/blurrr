import fs from 'node:fs';
import {rows,generate} from './data.mjs';
import {options} from './index.mjs';
fs.mkdirSync('.cache',{recursive:true});
const gen=generate('train');
fs.writeFileSync('.cache/train-pairs.jsonl',gen.map(x=>JSON.stringify(x)).join('\n'));
const fd=fs.openSync('.cache/train.bin','w');
let positives=0,n=0;
for(const {text,spans} of [...rows('train'),...gen]){
 const buf=[];
 for(const {start,end,f} of options(text)){
  const y=+spans.some(s=>s.start===start&&s.end===end);
  buf.push(y,...f);positives+=y;n++;
 }
 if(buf.length)fs.writeSync(fd,new Float32Array(buf));
}
fs.closeSync(fd);
console.log({positives,n});
