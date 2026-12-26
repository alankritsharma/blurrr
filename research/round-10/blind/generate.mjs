import {families} from './templates.mjs';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {layout} from '../../extension/paint.mjs';
let seed=903315;
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
function pick(a){return a[rand(a.length)]}
const words=[
'paper pearl warm tulip blue guava bass note lime sage cloud photo tiny field item rose tulip pine now here green stone arrow clock note arch bolt fall silver steel root chalk point mint new red glass wild seed ocean desk trip silk flea cable apple zero shape frost dark water soft cap bow ring gold goldfish mouse cat dog lake wire skirt beach dogberry lawn door plum fire table bird heat hill mirror rail window goat hair boot',
'Kran Blume Fluss Erde Seil Wind Ofen Fisch Birne Kiwi Feld Uhr Netz Gans Wald Blau Kreis Blatt Gold Herbst Winter Wind Tuch Buch Bett Herd Nadel Berg Birke Frost Lehm Punkt Maß Boot Welt Brot Mut Kopf Stein Blick Salz Tisch Wolke Mond Zug Säge Licht Sand Korn Rast Baum Damm Holz Eisen Bank See Nacht Glück Rot Dach Hut Rand Frau Decke Pfad Hund Gras Elefant Ruhe Milch Straße Höhe Rohr Wald Ende Fuß Hof'
].map(x=>x.split(' '));
const chars=(n,a)=>Array.from({length:n},()=>pick(a)).join('');
const abc='ABCDEFGHJKLMNPQRSTUVWXYZ',num='0123456789',all=abc+abc.toLowerCase()+num;
function value(fmt,l){
 if(fmt.startsWith('word')){
  const n=Number(fmt.slice(4)),arr=Array.from({length:n},()=>pick(words[l]));
  if(n===12)return [0,4,8].map(i=>arr.slice(i,i+4).join(' ')).join('\n');
  return arr.join(' ');
 }
 switch(fmt){
 case 'mixed':return chars(2,abc)+chars(5,all)+'_'+chars(3,num);
 case 'digits':return chars(6+rand(3),num);
 case 'alpha':return chars(3,abc)+'-'+chars(4,num);
 case 'split':return chars(3+rand(2),num)+pick(['-','–','·'])+chars(3+rand(2),num);
 case 'gap':return [2,2,2].map(n=>chars(n,num)).join(pick([' ','\u2009','\u00a0']));
 case 'key':return chars(20+rand(8),all+'_-');
 case 'cookie':return pick(['session','sid','auth'])+'='+chars(16,all);
 default:throw Error(fmt);
 }
}
const rows=[],episodes=[],used=new Set();
assert.equal(families.length,50);
for(const [i,t] of families.entries()){
 assert.equal(t.length,7);
 const [app,label,fmt]=t;
 for(const l of [0,1]) for(let j=0;j<50;j++){
  const pair='r10-'+(100*i+50*l+j),lang=l?'de':'en';
  let v;do{v=value(fmt,l)}while(used.has(v));used.add(v);
  const title=pick(l?['🧩 Raum','✉️ Post','Bereich','Akten','Notiz','Büro','Fenster']:['🧩 Room','✉️ Mail','Panel','Records','Memo','Office','Window']);
  const prefix=pick(['',title+' '+(1+rand(990))+'\n',title+' · '+chars(3,abc)+'\n']);
  for(const kind of ['private','public']){
   const pattern=t[3+2*l+(kind==='public'?1:0)];assert.equal(pattern.split('¤').length,2);
   const text=prefix+pattern.replace('¤',v),start=prefix.length+pattern.indexOf('¤'),end=start+v.length;
   assert.equal(text.slice(start,end),v);
   const cells=layout(text);
   assert(cells.some(c=>c.start===start)&&cells.some(c=>c.end===end));
   rows.push({id:pair+'-'+kind,pair,app,lang,screen:'r10-'+app+'-'+lang,text,spans:kind==='public'?[]:[{label,start,end}]});
  }
  if(j===8||j===34)episodes.push({pair,frames:[1,2,3,6,30][(i+l+(j===8?0:2))%5]});
 }
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}}
shuffle(rows);shuffle(episodes);
assert.equal(new Set(rows.map(r=>r.text)).size,10000);
const index=new Map(rows.map((x,i)=>[x.id,i]));
const replay=episodes.map(({pair,frames})=>({clean:index.get(pair+'-public'),sensitive:index.get(pair+'-private'),frames}));
assert.equal(replay.length,200);assert(replay.every(e=>rows[e.clean].pair===rows[e.sensitive].pair));
const hashes=[];
function save(file,content){writeFileSync(new URL(file,import.meta.url),content);hashes.push(createHash('sha256').update(content).digest('hex')+'  '+file)}
save('test.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')+'\n');
save('test-replay.json',JSON.stringify(replay,null,2)+'\n');
console.log(rows.length,replay.length,replay.reduce((n,r)=>n+3+r.frames,0),hashes);
writeFileSync(new URL('SHA256SUMS',import.meta.url),hashes.join('\n')+'\n');
