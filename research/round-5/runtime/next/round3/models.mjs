import {make,union} from '../chrome/models.mjs';
import {varied} from '../vinayak/varied/infer.mjs';
import {makeHybrid,evidence} from './infer.mjs';

export const added=['refined','guard','balanced','slots'];
const fetchJSON=path=>fetch('/next/'+path).then(r=>r.json());
export async function makeDetector(id){
 if(id==='slots')return async text=>evidence(text,[]).required;
 if(added.includes(id)){
  const tree=await fetchJSON('vinayak/varied/model.json');
  const gate=await fetchJSON('round3/gate.json');
  const threshold=await fetchJSON('round3/threshold.json');
  return makeHybrid(tree,gate,id==='balanced'?.75:threshold.selected,id==='guard');
 }
 if(id.startsWith('varied')){
  const model=await fetchJSON('vinayak/varied/model.json');
  const byte=id.includes('+')?await (await import('../vinayak/both/infer.mjs')).loadByte('int8'):null;
  return async text=>union(varied(text,model).concat(byte?byte(text):[]));
 }
 if(/^(?:v3\+)?(?:one|both)-/.test(id)){
  const [name,version]=id.replace('v3+','').split('-');
  const byte=await (await import('../vinayak/'+name+'/infer.mjs')).loadByte(version);
  const tree=id.startsWith('v3+')?await make('v3'):null;
  return tree?async text=>union((await tree(text)).concat(byte(text))):async text=>byte(text);
 }
 return make(id);
}
