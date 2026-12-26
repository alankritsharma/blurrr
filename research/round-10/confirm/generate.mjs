import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {layout} from '../../extension/paint.mjs'
let seed=937121
function pick(a){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a[Math.floor(seed*a.length/4294967296)]}
const words=[
['Amber Quiet Ancient Pale Scarlet Hidden Silver Tiny Painted Velvet Golden Distant Soft Frozen Wild Bright','Kites Gardens Lanterns Rivers Towers Meadows Feathers Shells Foxes Owls Islands Bells Orchards Mirrors Swans Hills','Beyond Below Above Behind Beneath Near','Dawn Midnight Rain Snow Fog Thunder Twilight Clouds Stars Ice Moonlight Water'],
['Alte Kleine Leise Wilde Bunte Helle Stille Blaue Freie Grüne Ferne Goldene Weiße Rote Graue Sanfte','Füchse Wiesen Wellen Türme Gärten Sterne Boote Wolken Eulen Blumen Berge Lichter Dächer Vögel Wege Inseln','im vor_dem hinter_dem unter_dem über_dem neben_dem','Nebel Regen Wind Schnee Wald Sturm Tal Eis Licht Mond Park Schatten']
].map(xs=>xs.map(x=>x.split(' ')))
const seen=new Set(),rows=[],replays=[]
function value(i,l){
 for(;;){
 const v=i<20?words[l].map(pick).join(' ').replace('_',' '):Array.from({length:i<33?6:20},()=>pick(i<33?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789')).join('')
 if(!seen.has(v)){seen.add(v);return v}
 }
}
const data=readFileSync(new URL('cases.txt',import.meta.url),'utf8').trim().split('\n')
assert.equal(data.length,40)
for(const [i,line] of data.entries()){
 const [app,...templates]=line.replaceAll('\\n','\n').split('|')
 assert.equal(templates.length,4)
 for(let j=0;j<25;j++){
 const l=(i+j)%2,v=value(i,l),pair='p'+(1000+i*25+j),label=i<20?'password':i<33?'otp':'api_key'
 const frame={frames:3}
 for(const clean of pick([[false,true],[true,false]])){
 const t=templates[l*2+Number(clean)],start=t.indexOf('@'),end=start+v.length,text=t.replace('@',v)
 assert(start>=0&&start===t.lastIndexOf('@')&&text.slice(start,end)===v&&text.lastIndexOf(v)===start)
 const cells=layout(text)
 assert.equal(cells.filter(c=>c.start>=start&&c.end<=end).map(c=>c.g).join(''),v)
 frame[clean?'clean':'sensitive']=rows.length
 rows.push({id:'r'+(10000+rows.length),pair,app,lang:l?'de':'en',text,spans:clean?[]:[{label,start,end}]})
 }
 if(i%2===0&&j===(i/2)%25)replays.push(frame)
 }
}
assert.equal(new Set(rows.map(r=>r.text)).size,2000)
assert.equal(replays.length,20)
for(const {sensitive:s,clean:c} of replays)assert(rows[s].pair===rows[c].pair&&rows[s].spans.length===1&&!rows[c].spans.length)
for(const [name,content] of [['test.jsonl',rows.map(r=>JSON.stringify(r)).join('\n')],['test-replay.json',JSON.stringify(replays,null,2)]])writeFileSync(new URL(name,import.meta.url),content+'\n')
