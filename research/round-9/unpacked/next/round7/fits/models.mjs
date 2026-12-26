import {make,refine} from '../../round6/infer.mjs';
import {varied} from '../../vinayak/varied/infer.mjs';
import {rank} from '../../round3/gate.mjs';

async function asset(path) {
  const url = new URL(path,import.meta.url);
  if(url.protocol==='file:' && typeof process !== 'undefined') {
    const {readFile}=await import('node:fs/promises');
    return JSON.parse(await readFile(url,'utf8'));
  }
  const response=await fetch(url);
  if(!response.ok) throw Error('Cannot read '+path);
  return response.json();
}

export async function create(id) {
  if(id==='gate7') return make(await asset('../../vinayak/varied/model.json'),await asset('gate.json'),true);
  if(id==='byte7') {
    const {loadScores,decode}=await import('./cnn/infer.mjs');
    const score=await loadScores('int8');
    return text=>decode(text,score(text),-3,4);
  }
  const tree=await asset('tree.json');
  if(id==='tree7') return text=>varied(text,tree);
  if(id!=='refit7') throw Error('Unknown controlled fit '+id);
  const {makeProposals}=await import('./proposals.mjs');
  const gen=await makeProposals(tree), gate=await asset('refit.json');
  return text=>refine(text,rank(gen(text),gate),true);
}
