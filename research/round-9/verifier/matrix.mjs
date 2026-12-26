import fs from 'node:fs';
import {describe} from './features.mjs';
for(const split of ['dev','train']){
 const rows=[split,'pairs-'+split].flatMap(name=>JSON.parse(fs.readFileSync('.cache/'+name+'.json')));
 const matrix=[];
 for(const {text,spans,p} of rows)for(const s of p){
  const {f,locked}=describe(text,s,p.length);
  matrix.push([+spans.some(g=>s.start<g.end&&s.end>g.start),+locked,...f]);
 }
 console.log(split,rows.length,matrix.length);
 fs.writeFileSync('.cache/'+split+'-matrix.json',JSON.stringify(matrix));
}
