import {readFileSync,writeFileSync} from 'node:fs';
import {digest} from '../chrome/host.mjs';
import assert from 'node:assert/strict';
const root='next/round6/pr/v3/data/',read=f=>readFileSync(f+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const norm=x=>x.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const key=x=>/^[\d\s-]+[.…#]*$/u.test(x)?x.replace(/\D/g,''):norm(x);
const sets={},audit={splits:{},overlap:{}};
function scan(name,rows){
 const text=new Set(),values=new Set(),apps=new Set(),screens=new Set(),sources=new Set(),labels={},parts={},partLabels={};
 let duplicate=0;
 for(const r of rows){
 const t=norm(r.text);if(text.has(t))duplicate++;text.add(t);
 apps.add(r.app);screens.add(r.screen);if(r.origin&&r.origin!=='gitlab')sources.add(r.origin);
 if(name!=='history')assert(r.origin&&r.screen&&r.app);
 parts[r.part]=(parts[r.part]||0)+1;
 let end=0;
 for(const s of r.spans){
 const v=r.text.slice(s.start,s.end);
 assert(s.start>=end&&s.end<=r.text.length&&v&&v.trim()===v);end=s.end;
 values.add(key(v));labels[s.label]=(labels[s.label]||0)+1;
 const k=r.part+'/'+s.label;partLabels[k]=(partLabels[k]||0)+1;
 }}
 const group={text,values,apps,screens,sources};
 for(const [prior,p] of Object.entries(sets))audit.overlap[prior+'-'+name]=Object.fromEntries(Object.entries(group).map(([k,a])=>[k,[...a].filter(v=>p[k].has(v)).length]));
 sets[name]=group;
 if(name!=='history')audit.splits[name]={sha256:digest(root+name+'-round3.jsonl'),rows:rows.length,duplicate,labels,parts,partLabels,clean:rows.filter(r=>!r.spans.length).length};
}
scan('history',[...['train','dev','test'].flatMap(s=>['','-round2'].map(x=>root+s+x)),...['train','dev','test'].map(s=>'next/data/'+s),'next/round3/data/dev',...[3,4,5].map(i=>'next/round'+i+'/data/test'),'data/train','data/v2/train'].flatMap(read));
for(const s of ['train','dev','test'])scan(s,read(root+s+'-round3'));
console.log(audit.overlap,audit.splits.train.labels);
writeFileSync('next/round6/audit.json',JSON.stringify(audit,null,2)+'\n');
