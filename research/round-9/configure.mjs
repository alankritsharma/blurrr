import {statSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
const path='next/round9/',read=p=>JSON.parse(readFileSync(path+p+'.json')),bytes=p=>existsSync(path+p)?statSync(path+p).size:0;
const {cuts}=read('curves'),v=read('verifier/sizes'),s=read('spans/sizes');
const common={verify:'nn',mode:'both'},h={...common,mini:'w48',context:true,cut:read('tuning')[0].cut};
const models={fixed:{},legacy48:{mini:'w48'},rules:{rules:true},treeOnly:{single:'tree7'},byteOnly:{single:'byte7'},raw:{single:'refit7'},candidate:{mode:'candidate'},boundary:{mode:'boundary'},span:{mode:'both'},lr:{verify:'lr'},treeVerifier:{verify:'tree'},nn:{verify:'nn'},tiny:common,
 miniDefault:{mini:'w48',standalone:true,cut:0},miniRules:{mini:'w48',standalone:true,cut:cuts.w48,structured:true},
 miniFusion:{mini:'w48',cut:cuts.w48},miniContext:{mini:'w48',context:true,cut:read('tuning')[0].cut},
 hybrid1m:h,always:{...h,always:true},noVerifier:{...h,verify:null},noContextGate:{...h,context:false,cut:cuts.w48},
 biggerGate:{gate:true},biggerTree:{tree:'tree'},medium:{...h,tree:'tree',gate:true},large:{...h,tree:'large',gate:true,mini:'w128',context:false,cut:cuts.w128},xl:{...h,tree:'large',gate:true,mini:'w192',context:false,cut:cuts.w192}};
for(const [mini,cut] of Object.entries(cuts))models[mini]={mini,cut,standalone:true};
for(const [id,m] of Object.entries(models)){
 let n=m.standalone||m.rules?0:m.single?read('../round7/fits/sizes')[m.single]:32552+(m.tree?bytes(m.tree+'.json'):207228)+(m.gate?bytes('gate.json'):59992);
 if(m.mini)n+=bytes((m.mini.includes('-')?'':'../round8/')+'mini/'+m.mini+'.bin');
 if(m.context)n+=bytes('context.json');
 if(m.mode&&m.mode!=='candidate')n+=s.boundary;
 if(m.verify)n+=v[m.verify];m.bytes=n;
}
writeFileSync(path+'config.json',JSON.stringify({models},null,2));
