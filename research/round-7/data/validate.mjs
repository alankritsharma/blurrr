// Validation uses no detector modules. Run from the project root.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const norm=text=>text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const key=v=>/^[\d\s-]+[.…#]*$/u.test(v)?v.replace(/\D/g,''):norm(v);
const raw=file=>readFileSync(new URL(file,import.meta.url),'utf8');

function archived(path){
 if(path.startsWith('next/round7/v3/')||path.startsWith('next/round6/pr/v3/')||path.startsWith('next/vinayak/v3/')){
   const file=path.slice(path.indexOf('/v3/')+1);
   return raw('../../../'+file+'.jsonl');
 }
 if(path==='next/round6/data/test')return raw('../../round-6/data/test.jsonl');
 if(path==='next/round5/data/test')return raw('../../round-5/data/test.jsonl');
 if(path.startsWith('next/')){
   return gunzipSync(readFileSync(new URL('../../round-5/history/'+path.slice(5)+'.jsonl.gz',import.meta.url))).toString();
 }
 const file=path.startsWith('data/v2/')?'v2/data/'+path.slice(8):
   (['data/screenleak','data/nemotron'].includes(path)?'shared/':'v1/')+path;
 return raw('../../../'+file+'.jsonl');
}

export function history(){
 const strings=new Set(),values=new Set(),apps=new Set();
 const sources=['data/train','data/dev','data/test','data/screenleak','data/nemotron',
   'data/v2/train','data/v2/dev','data/v2/test','data/v2/documents-train','data/v2/documents-dev','data/v2/nemotron-fresh',
   'next/data/train','next/data/dev','next/data/test','next/round3/data/dev','next/round3/data/test','next/round4/data/test','next/round5/data/test','next/round6/data/test',
   ...['train','dev','test'].flatMap(s=>['','-round2','-round3','-round4'].map(x=>'next/round7/v3/data/'+s+x)),
   ...['train','dev','test'].flatMap(s=>['','-round2','-round3'].map(x=>'next/round6/pr/v3/data/'+s+x)),
   ...['train','dev','test'].flatMap(s=>['','-round2'].map(x=>'next/vinayak/v3/data/'+s+x))];
 for(const path of sources){
   for(const line of archived(path).trimEnd().split('\n')){
     const r=JSON.parse(line);
     strings.add(norm(r.text??r.window));
     if(r.app)apps.add(r.app);
     for(const span of r.spans??[])values.add(key(r.text.slice(span.start,span.end)));
     for(const p of r.pii??[])values.add(key(p.text));
   }
 }
 const sameSlot=r=>r.spans.every(s=>{const v=r.text.slice(s.start,s.end);
    return !values.has(key(v));});
 return {
   ok:pair=>pair.every(r=>!strings.has(norm(r.text))&&sameSlot(r)),
   add:pair=>{
     for(const r of pair){
       assert(!apps.has(r.app));assert(!strings.has(norm(r.text)));strings.add(norm(r.text));
       for(const span of r.spans){
         const v=key(r.text.slice(span.start,span.end));
         assert(v&&!values.has(v));
         values.add(v);
       }
     }
   }
 };
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const checks=raw('SHA256SUMS').trim().split('\n');
 assert.equal(checks.length,2);
 for(const line of checks){
   const [hash,file]=line.split(/ +/);
   assert.equal(createHash('sha256').update(raw(file)).digest('hex'),hash);
 }
 const rows=raw('test.jsonl').trimEnd().split('\n').map(JSON.parse);
 const replay=JSON.parse(raw('test-replay.json'));
 check(rows,replay);
}
export function check(rows,replay){
 const groups=Map.groupBy(rows,r=>r.pair);
 const seg=new Intl.Segmenter('und',{granularity:'grapheme'});
 const prior=history();
 assert.equal(groups.size,640);
 assert.equal(rows.length,1280);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 for(const pair of groups.values()){
   assert.equal(pair.length,2);
   const [s,c]=pair.sort((a,b)=>b.spans.length-a.spans.length);
   assert(s.spans.length>0&&c.spans.length===0);
   for(const k of ['lang','app','screen'])assert.equal(s[k],c[k]);
   assert(prior.ok(pair));prior.add(pair);
 }
 const count={};
 const clusters=new Set();
 for(const {text,lang,spans,app,screen} of rows){
   clusters.add(app+'|'+screen);
   assert(text.trim()===text&&text.isWellFormed()&&!/[\x00-\x09]/.test(text));
   assert(Buffer.byteLength(text)<512);
   assert(text.split('\n').length<=4 && text.split('\n').every(l=>[...seg.segment(l)].length<=80));
   const graphemes=seg.segment(text);
   let pos=0;
   for(const s of spans){
     const {start,end,label}=s;
     assert(pos<=start);
     assert(start<end&&end<=text.length);
     assert.equal(graphemes.containing(start).index,start);
     if(end<text.length)assert.equal(graphemes.containing(end).index,end);
     const v=text.slice(start,end);
     assert.equal(v,v.trim());
     if(label==='otp')assert(/^[\dA-Z#\s-]+$/u.test(v));
     if(label==='email')assert(/^[a-z.]+\d+@example\.test$/.test(v));
     if(label==='private_key')assert(/^[a-zA-Z0-9+/]{64}\n[a-zA-Z0-9+/]{42}==$/.test(v));
     pos=end;
     count[label+'-'+lang]=(count[label+'-'+lang]??0)+1;
   }
 }
 for(const lang of ['en','de']){
   assert.equal(rows.filter(r=>r.lang===lang).length,640);
   assert.equal(count['password-'+lang],120);assert.equal(count['otp-'+lang],80);
   assert.equal(count['email-'+lang],30);
 }
 assert.equal(rows.filter(r=>r.spans.length>1).length,40);
 assert.equal(clusters.size,34);
 for(const l of ['username','address','finance','phone','person','cookie','link','bearer','connection','api_key','private_key'])
   for(const lang of ['en','de'])assert.equal(count[l+'-'+lang],10);
 assert.equal(replay.length,20);
 assert.equal(new Set(replay.map(p=>rows[p.sensitive].screen)).size,20);
 for(const p of replay){
   const s=rows[p.sensitive],c=rows[p.clean];
   assert.equal(s.pair,c.pair);
   assert.equal(s.spans.length,1);assert.equal(c.spans.length,0);
 }
 for(const label of ['otp','password'])for(const frames of [1,2,3,6,30]){
   const sites=replay.filter(p=>p.frames===frames&&rows[p.sensitive].spans[0].label===label);
   assert.equal(sites.length,2);
   assert.equal(new Set(sites.map(p=>rows[p.sensitive].lang)).size,2);
 }
 console.log('Verified',rows.length,'rows,',groups.size,'pairs,',replay.length,'episodes.');
}
