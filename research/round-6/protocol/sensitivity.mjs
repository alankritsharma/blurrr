import {readFileSync,writeFileSync} from 'node:fs';
import {pr,root} from './common.mjs';
import {critical} from '../vinayak/common.mjs';
const norm=x=>x.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const key=x=>/^[\d\s-]+[.…#]*$/u.test(x)?x.replace(/\D/g,''):norm(x);
const inputs=['data/train','data/v2/train','data/v2/documents-train','next/data/train','next/vinayak/v3/data/train','next/vinayak/v3/data/train-round2','next/round6/pr/v3/data/train-round3'];
const diagnostics=['data/dev','data/test','data/v2/dev','data/v2/test','data/nemotron','data/screenleak','data/v2/nemotron-fresh','data/v2/documents-dev','next/data/dev','next/data/test','next/round3/data/dev',...[3,4,5].map(i=>'next/round'+i+'/data/test'),...['dev','test'].flatMap(s=>['','-round2'].map(k=>'next/vinayak/v3/data/'+s+k))];
function index(paths){
 const texts=new Set(),values=new Set();
 for(const path of paths){
   for(const line of readFileSync(path+'.jsonl','utf8').trim().split('\n')){
     const r=JSON.parse(line);
     texts.add(norm(r.text??r.window));
     for(const s of r.spans??[])values.add(key(r.text.slice(s.start,s.end)));
     for(const s of r.pii??[])values.add(key(s.text));
   }
 }
 return {texts,values};
}
const training=index(inputs),history=index(diagnostics);
const test=pr('test');
const mask=(set,rows)=>rows.map(r=>r.spans.map(s=>set.values.has(key(r.text.slice(s.start,s.end)))));
const report={inputs,diagnostics,training:mask(training,test),diagnostic:mask(history,test)};
for(const [name,set] of [['training',training],['diagnostic',history]]){
 const labels={};let repeated=0;
 for(const [i,r] of test.entries())for(const [j,s] of r.spans.entries())if(report[name][i][j]){
   labels[s.label]=(labels[s.label]||0)+1;
   if(critical(s))repeated++;
 }
 report[name+'Overlap']={rows:test.filter(r=>set.texts.has(norm(r.text))).length,labels,critical:repeated};
 console.log(name,report[name+'Overlap']);
}
const old=index(inputs.slice(0,-1));
report.repeatedTrainingRows=pr('train').filter(r=>old.texts.has(norm(r.text))).map(r=>r.id);
console.log('Repeated training',report.repeatedTrainingRows);
writeFileSync(root+'sensitivity.json',JSON.stringify(report,null,2)+'\n');
