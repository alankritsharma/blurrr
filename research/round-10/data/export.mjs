import {specs} from '../browser/fixtures.mjs';
import {plan} from '../temporal/sequences.mjs';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const save=(name,rows)=>writeFileSync(new URL(name+'.jsonl.gz',import.meta.url),gzipSync(rows.map(x=>JSON.stringify(x)).join('\n')+'\n'));
for(const set of ['train','test','events'])save('browser-'+set,specs(set));
save('sessions',Array.from({length:20},(_,i)=>plan(i)).flat());
