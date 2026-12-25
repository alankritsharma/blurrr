import {launch} from '../../chrome/host.mjs';
import {create} from './models.mjs';
import {rows,root} from './data.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {browser,page,meta}=await launch();
try{
 const sample=rows('dev').filter((_,i)=>i%20===0).map(r=>r.text);
 const checked={};
 for(const id of ['tree7','gate7','byte7','refit7']){
   const detect=await create(id);
   const expected=sample.map(detect);
   const actual=await page.evaluate(async({sample,id})=>{
     const {create}=await import('./next/round7/fits/models.mjs');
     const model=await create(id);
     return sample.map(model);
   },{sample,id});
   assert.deepEqual(actual,expected);
   checked[id]=actual.length;
 }
 writeFileSync(root+'chrome-check.json',JSON.stringify({chrome:meta.chrome,checked},null,2)+'\n');
 console.log('Chrome and Node intervals matched',checked);
}finally{await browser.close()}
