import {make} from './next/round6/infer.mjs';
export async function create(){
 const read=path=>fetch(path).then(r=>r.json());
 return make(await read('next/vinayak/varied/model.json'),await read('next/round6/plus.json'),true);
}
