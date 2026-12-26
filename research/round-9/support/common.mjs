import {score as base} from '../../benchmarks/metrics.mjs';
import {critical} from '../round7/fits/data.mjs';
export function score(rows){
 const s=base(rows), c={covered:0,total:0};
 for(const [label,x] of Object.entries(s.labels))if(critical({label})){c.covered+=x.covered;c.total+=x.total}
 return {...s,critical:c};
}
