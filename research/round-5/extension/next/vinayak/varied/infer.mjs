import {detect} from '../../tree/infer.mjs';
import {merge} from '../../tree/parser.mjs';
// Multiline PEM bodies can be displayed without the surrounding markers.
// Include real and escaped newlines within the one protected region.
export function privateBodies(text){
 return [...text.matchAll(/(?<![A-Za-z0-9+/])(?:[A-Za-z0-9+/]{64}(?:\r?\n|\\n)){1,}[A-Za-z0-9+/]{16,64}={0,2}(?![A-Za-z0-9+/=])/g)]
   .map(m=>({start:m.index,end:m.index+m[0].length}));
}
export const varied=(text,model)=>merge([...detect(text,model),...privateBodies(text)]);
