import {makeDetector as prior} from '../round5/models.mjs';
import {make} from './infer.mjs';
export const added=['control6','plus6','recall6'];
export async function makeDetector(id){
 if(!added.includes(id))return prior(id);
 const json=async path=>(await fetch(new URL(path,import.meta.url))).json();
 return make(await json('../vinayak/varied/model.json'),await json(id==='control6'?'control.json':'plus.json'),id==='recall6');
}
