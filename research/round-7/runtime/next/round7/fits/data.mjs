import {readFileSync} from 'node:fs';
export const critical=s=>['api_key','password','otp','cookie','bearer','connection','link','private_key'].includes(s.label);
export const root='next/round7/fits/';
export const read=file=>JSON.parse(readFileSync(file,'utf8'));
export const rows=split=>['','-round2','-round3','-round4'].flatMap(suffix=>readFileSync(root+'../v3/data/'+split+suffix+'.jsonl','utf8').trim().split('\n').map(JSON.parse));
