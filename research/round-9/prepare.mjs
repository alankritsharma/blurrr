import {cpSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const dst='.cache/round89/';
const copy=(from,to)=>{mkdirSync(dirname(dst+to),{recursive:true});cpSync(from,dst+to,{recursive:true})};
copy('research/round-7/runtime','.');
copy('research/round-7/data','next/round7/blind');
for(const f of readdirSync('v3/data'))if(/^(train|test|dev).*jsonl$/.test(f))copy('v3/data/'+f,'next/round7/v3/data/'+f);
for(const i of [8,9]){
 const folder='research/round-'+i,name='next/round'+i;
 copy(folder,name);
 for(const f of readdirSync(folder+'/mini/fp32'))if(f.endsWith('.json'))copy(folder+'/mini/fp32/'+f,name+'/.cache/'+f);
}
for(const [file,out] of Object.entries({'host.mjs':'next/chrome','metrics.mjs':'benchmarks','common.mjs':'next/round6','inspect.mjs':'next/round7/stream','export.py':'training'}))copy('research/round-9/support/'+file,out+'/'+file);
for(const f of ['pairs-train.json','pairs-dev.json','train-pairs.jsonl'])copy('research/round-9/data/'+f,'next/round9/'+(f.endsWith('jsonl')?'spans':'verifier')+'/.cache/'+f);
