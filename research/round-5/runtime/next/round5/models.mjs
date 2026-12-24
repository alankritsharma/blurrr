import {makeDetector as previous} from '../round4/models.mjs';
import {makeContextual} from './context.mjs';
export const added=['contextual'];
export async function makeDetector(id){
 if(!added.includes(id))return previous(id);
 const json=async path=>(await fetch(new URL(path,import.meta.url))).json();
 return makeContextual(await json('../vinayak/varied/model.json'),await json('../round3/gate.json'));
}
