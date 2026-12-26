import {rows} from '../round7/fits/data.mjs';
import {makeDetector} from '../round8/models.mjs';
import {scorer} from './mini/infer.mjs';
import {propose} from './context.mjs';
import {writeFileSync} from 'node:fs';
const raw=await makeDetector('fixed'),mini=await scorer('w48'),data=[];
for(const r of rows('train')){
 const b=raw(r.text);
 for(const p of propose(r.text,mini(r.text),b)){
  let pos=0,neg=0;
  for(let i=p.start;i<p.end;i++)if(r.text[i].trim()&&!b.some(s=>s.start<=i&&i<s.end)){
   if(r.spans.some(s=>s.start<=i&&i<s.end))pos++;else neg++;
  }
  data.push([+(pos>0&&pos>=neg),...p.f]);
 }
}
writeFileSync('next/round9/.cache/context.json',JSON.stringify(data));console.log(data.length);
