import {create} from './extension/challenger/model.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const detect=await create(),read=f=>readFileSync(new URL(f,import.meta.url));
for(const key of ['blind','confirm']){
 const rows=read(key+'/test.jsonl').toString().trim().split('\n').map(JSON.parse);
 const {pred}=JSON.parse(gunzipSync(read('results/broad-'+key+'-followup.gz')));
 assert.equal(pred.length,rows.length);
 for(const [i,row] of rows.entries())assert.deepEqual(detect(row.text),pred[i].output,key+' row '+i);
 console.log('Language extension parity',key,rows.length);
}
