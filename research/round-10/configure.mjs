import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p+'.json'));
const size=p=>fs.statSync(p).size;
const base='noVerifier',expert='both',extra='all',cut=read('mini/calibration')[0].cut;
const spec={baseline:{base},fixed:{base:'fixed'},span:{base:'span'},large:{base:'large'},legacyWide:{base:'noContextGate'},legacyXL:{base:'xl'},
 specialist:{expert},words:{base,expert:'password'},otp:{base,expert:'otp'},rules:{base,expert:'rules'},paired:{base,expert},grammar:{base,extra},tech:{base,extra:'tech'},phrases:{base,extra:'words'},tiny:{base:'fixed',expert,extra},compact:{base:'span',expert,extra},adaptive:{base,expert,extra,review:true},mini:{mini:'always',cut},newMini:{base:'span',expert,extra,mini:'cue',cut},edge:{base,expert,extra,mini:'edge',cut},plus:{base,expert,extra,mini:'cue',cut},pro:{base:'large',expert,extra},xl:{base:'xl',expert,extra},wide:{base:'noContextGate',expert,extra},medium:{base:'medium',expert,extra},always:{base,expert,extra,mini:'always',cut}};
const e=read('experts/sizes'),r=read('../round9/config').models;
for(const m of Object.values(spec)){
 m.bytes=(m.base?r[m.base].bytes:0)+(m.expert?e[m.expert]:0)+(m.mini?size('mini/w48-1001.bin'):0)+(m.review?size('verifier/detector.json')+size('verifier/review.json')+size('verifier/calibration.json'):0);
}
fs.writeFileSync('roster.json',JSON.stringify(spec,null,2));console.log(spec.adaptive)
