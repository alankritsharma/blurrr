import fs from 'node:fs';
fs.mkdirSync('bundle',{recursive:true});
for(const f of ['next','tiny.mjs'])fs.cpSync('../round9/additive/'+f,'bundle/'+f,{recursive:true});
for(const f of ['models.mjs','relations.mjs','roster.json','experts/index.mjs','experts/password.json','experts/otp.json','verifier/index.mjs','verifier/detector.json','verifier/review.json','verifier/calibration.json','../round9/verifier/features.mjs'])fs.cpSync(f,'bundle/next/round10/'+f);
fs.writeFileSync('bundle/model.mjs',"import {makeDetector} from './next/round10/models.mjs';export const create=()=>makeDetector('adaptive');\n");
