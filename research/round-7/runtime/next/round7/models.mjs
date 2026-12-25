import {makeDetector as historical} from '../round6/models.mjs';
import {make as makeRecall} from '../round6/infer.mjs';
import {create as createFit} from './fits/models.mjs';
import {scorer,decode} from './mini/infer.mjs';
import {anchors,fusion} from './protect.mjs';
import {merge} from '../tree/parser.mjs';

export const arms=['plain','span','paired','distill'];
export const fitted=['gate7','tree7','byte7','refit7'];
export const variants=['anchors7','refit-anchors7','fusion7','fusion-wide7'];
export const added=[...fitted,...arms.map(a=>'mini-'+a),...variants];
export async function json(path){
 const u=new URL(path,import.meta.url);
 if(u.protocol==='file:'&&typeof process!=='undefined')
  return JSON.parse(await (await import('node:fs/promises')).readFile(u,'utf8'));
 const response=await fetch(u);
 if(!response.ok)throw Error('Missing local asset '+path);
 return response.json();
}
export async function makeDetector(id){
 if(fitted.includes(id))return createFit(id);
 if(id.startsWith('mini-')){
  const name=id.slice(5),model=await scorer(name),selection=await json('./mini/selection.json');
  return t=>merge(decode(model(t),selection[name].cut,name!=='plain'));
 }
 if(id==='anchors7')return anchors;
 if(variants.includes(id)){
  const base=await createFit('refit7');
  if(id==='refit-anchors7')return t=>merge([...base(t),...anchors(t)]);
  const {fusionArm}=await json('./mini/selection.json');
  const model=await scorer(fusionArm);
  return t=>fusion(t,base(t),model(t),id==='fusion-wide7'?'wide':'context');
 }
 if(id==='recall6'&&typeof process!=='undefined')
  return makeRecall(await json('../vinayak/varied/model.json'),await json('../round6/plus.json'),true);
 return historical(id);
}
