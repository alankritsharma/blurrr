import {kernel} from './infer.mjs';
import fs from 'node:fs';
for(const arm of process.argv.slice(2)){
 const predict=await kernel(arm);
 const [x,y]=JSON.parse(fs.readFileSync('.cache/'+arm+'-ref.json'));
 let max=0,changed=0,total=0;
 x.forEach((v,i)=>{
   const a=v.filter(ids=>ids[0]),out=predict(a);
   a.forEach((_,j)=>{max=Math.max(max,Math.abs(out[j*4]-y[i][j][0]));changed+=Number((out[j*4]>0)!=(y[i][j][0]>0));total++})
 });
 console.log(arm,{max,changed,total});if(changed/total>.05||!Number.isFinite(max))throw Error('export mismatch')
}
