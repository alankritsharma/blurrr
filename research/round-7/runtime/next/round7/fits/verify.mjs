import {readFileSync,writeFileSync} from 'node:fs';
import {probability} from '../../../tiny.mjs';
import {rows,root,read} from './data.mjs';
import {loadScores,decode} from './cnn/infer.mjs';
import {metrics} from '../../vinayak/common.mjs';
import assert from 'node:assert/strict';
const report={};
function matrix(path,type){
 const b=readFileSync(root+path);
 return new type(b.buffer,b.byteOffset,b.byteLength/type.BYTES_PER_ELEMENT);
}
for(const head of ['gate','refit','tree']){
 const tree=head==='tree';
 const m=read(root+head+'.json');
 const folder=tree?'.cache/':'.cache/'+head+'/';
 const x=matrix(folder+'dev.bin',tree?Uint16Array:Float32Array);
 const y=matrix(tree?'.cache/dev.scores':'.cache/'+head+'-ref.bin',Float64Array);
 const width=x.length/y.length;
 assert.equal(width,tree?146:76);
 let err=0;
 for(let i=0;i<y.length;i++)err=Math.max(err,Math.abs(y[i]-probability(m,x.subarray(i*width+2,(i+1)*width))));
 assert(err<1e-12);
 report[head]={width,examples:y.length,maxError:err};
}
const dev=rows('dev'),ref=matrix('cnn/.cache/dev.f32',Float32Array);
const full=await loadScores('fp32'),compact=await loadScores('int8');
let i=0,maxError=0,changedRows=0;
const data=dev.map(r=>{
 const f=full(r.text),q=compact(r.text);
 for(const logit of f)maxError=Math.max(maxError,Math.abs(logit-ref[i++]));
 const output=decode(r.text,f,-3,4),int8=decode(r.text,q,-3,4);
 if(JSON.stringify(output)!==JSON.stringify(int8))changedRows++;
 return {...r,ms:0,output,int8};
});
assert.equal(i,ref.length);
assert(maxError<.001);
report.cnn={bytes:i,maxError,changedRows,fp32:metrics(data),int8:metrics(data.map(r=>({...r,output:r.int8})))};
writeFileSync(root+'verify.json',JSON.stringify(report,null,2)+'\n');
console.log(report.gate,report.refit,report.tree,report.cnn.maxError,changedRows);
