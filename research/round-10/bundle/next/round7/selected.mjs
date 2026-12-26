import {create as createFit} from './fits/models.mjs';
import {anchors} from './protect.mjs';
import {merge} from '../tree/parser.mjs';

export async function create(){
 const detect=await createFit('refit7');
 return text=>merge([...detect(text),...anchors(text)]);
}
