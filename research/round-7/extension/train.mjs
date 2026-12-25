import {features,actions,probs} from './src/policy.mjs';
import {writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(dirname(fileURLToPath(import.meta.url)));
// Paired examples share values. Only observable disambiguation permits release.
// Incl. public examples while still editing and unknown cases after commit.
const scenarios=[
 ['HOLD','','','text',''],['HOLD','Memo',' is a','text',''],['HOLD','Notiz',' gehört zu','text',''],
 ['HOLD','',' for this page','text',''],['HOLD','Information',' in diesem Formular','text',''],
 ['MASK','Project','','password',''],['MASK','Public','','text','one-time-code'],
 ['MASK','Login','','text','new-password'],['MASK','Passphrase','','text',''],
 ['MASK','Security code','','text',''],['MASK','Token','','text',''],['MASK','Einmalcode','','text',''],
 ['MASK','Memo',' is my credential','text',''],['MASK','',' ist mein Kennwort','text',''],
 ['MASK','Memo',' is a secret','text',''],['MASK','',' is the password for the project','text',''],
 ['MASK','Referenz',' ist ein Geheimcode','text',''],['MASK','',' is the pin','text',''],
 ['SHOW','Public','','text',''],['SHOW','Invoice','','text',''],['SHOW','Beleg','','text',''],
 ['SHOW','Projekt','','text',''],['SHOW','',' is the reference','text',''],['SHOW','Memo',' is the order','text',''],
 ['SHOW','Notiz',' ist ein Titel','text',''],['SHOW','',' is the tracking number','text',''],
 ['SHOW','',' ist die Referenz zum Dokument','text','']
];
const samples=[];
for(const value of ['Citrus Nine','Alpha','Rose4','Star Run 39','881097','506 137','Grün','Birne 481'])
 for(const [action,label,role,type,autocomplete] of scenarios)
 for(const complete of [true,false]){
   const x={value,label,role,type,autocomplete,complete};
   samples.push({x,y:actions.indexOf(action),z:features(x)});
 }
const weights=actions.map(()=>Array(samples[0].z.length).fill(0));
for(let epoch=0;epoch<1500;epoch++){
 const grad=weights.map(row=>row.map(()=>0));
 for(const {z,y} of samples){
   const p=probs(weights,z);
   for(let c=0;c<weights.length;c++) for(let i=0;i<z.length;i++)grad[c][i]+=(p[c]-(c===y))*z[i];
 }
 weights.forEach((w,c)=>w.forEach((v,i)=>w[i]-=.65*(grad[c][i]/samples.length+0.00015*v)));
}
const correct=samples.filter(({z,y})=>{const p=probs(weights,z);return p[y]===Math.max(...p)}).length;
const fit={weights,actions,epochs:1500,trainRows:samples.length,templates:scenarios.length,trainCorrect:correct};
writeFileSync('src/policy.json',JSON.stringify(fit,null,2)+'\n');
console.log(fit);
