import {makeDetector as previous} from '../round3/models.mjs';
import {makeAligned} from './align.mjs';
export const added=['aligned','wide','layout'];
export async function makeDetector(id){
 if(!added.includes(id))return previous(id);
 if(id==='layout')return makeAligned(null,null,id);
 const json=async path=>{
   const r=await fetch(new URL(path,import.meta.url));
   if(!r.ok)throw Error('Missing local weights '+path);
   return r.json();
 };
 return makeAligned(await json('../vinayak/varied/model.json'),await json('../round3/gate.json'),id);
}
