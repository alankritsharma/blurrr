import {launch} from '../../chrome/host.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
const {browser,page}=await launch();
try{
 const rows=await page.evaluate(async ()=>(await import('./next/round10/browser/fixtures.mjs')).training());
 mkdirSync('next/round10/browser/.cache',{recursive:true});
 writeFileSync('next/round10/browser/.cache/train.json',JSON.stringify(rows));console.log(rows.length);
}finally{await browser.close()}
