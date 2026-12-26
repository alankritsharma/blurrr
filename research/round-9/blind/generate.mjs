import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {layout} from '../../extension/paint.mjs';

// Each family has one sensitive role and one explicitly public role. No runtime model dependencies.
// @ = same synthetic payload, # = shared distractor, ^ = separator, ~ = paired title.
const families=[];
function family(label,kind,app,en,publicEn,de,publicDe){
 families.push({label,kind,app,en:[en,publicEn],de:[de,publicDe]});
}
const otp=(...args)=>family('otp',...args),pw=(...args)=>family('password',...args);
otp('digits','dock','~\nAccess PIN^@\nPier #','~\nPostal code^@\nPier #','~\nZugangs-PIN^@\nKai #','~\nPostleitzahl^@\nKai #');
otp('groups','printing','Tray #\n“@” confirms your sign-in.','Tray #\n“@” identifies the print job.','Fach #\n„@“ bestätigt deine Anmeldung.','Fach #\n„@“ bezeichnet den Druckauftrag.');
otp('letters','stargazer','~ / #\n@\nType this code to pair your device.','~ / #\n@\nDevice model listed in our catalog.','~ / #\n@\nDiesen Code zur Kopplung eingeben.','~ / #\n@\nGerätemodell aus dem Katalog.');
otp('groups','passage','Lane #  |  One-time code^@  |  45 s','Lane #  |  Route number^@  |  45 s','Spur #  |  Einmalcode^@  |  45 s','Spur #  |  Liniennummer^@  |  45 s');
otp('digits','relay','~\nFor the second factor enter @ before the timer ends.','~\nFor the meeting quote @ from the public agenda.','~\nAls zweiten Faktor bitte @ vor Ablauf eingeben.','~\nFür die Sitzung bitte @ aus der Tagesordnung nennen.');
otp('groups','freight','~\nConfirm device\n@\nValid for 2 minutes • do not share','~\nTracking number\n@\nPublic archive • share freely','~\nGerät bestätigen\n@\n2 Minuten gültig • geheim halten','~\nSendungsnummer\n@\nÖffentliches Archiv • frei teilen');
otp('digits','gallery','Exhibit #\nSMS verification code^@\n[Resend]','Exhibit #\nPublic SMS service number^@\n[Info]','Exponat #\nSMS Bestätigungscode^@\n[Erneut senden]','Exponat #\nÖffentliche SMS Servicenummer^@\n[Info]');
otp('letters','bikes','Use @ to unlock locker #.','Use @ to find rack # on the map.','Schrank # mit @ entsperren.','Ständer # mit @ auf der Karte finden.');
otp('digits','kiosk','~\n# / @ / OTP for login','~\n# / @ / Ticket for OTP help desk','~\n# / @ / OTP für Login','~\n# / @ / Ticket für OTP-Support');
otp('groups','bulletin','@\nSign-in verification\nNever forward this code.','@\nSign-in instructions\nPublic bulletin reference.','@\nAnmeldung bestätigen\nDiesen Code nie weitergeben.','@\nAnleitung zur Anmeldung\nÖffentliche Dokumentnummer.');
pw('mixed','dispatch','~\nPassword^@  [Copy]','~\nPublic label^@  [Copy]','~\nPasswort^@  [Kopieren]','~\nÖffentlicher Titel^@  [Kopieren]');
pw('phrase','studio','~\nUse “@” as your password.','~\nUse “@” as the workshop title.','~\n„@“ ist dein Kennwort.','~\n„@“ ist der Kurstitel.');
pw('phrase','briefing','@\nYour passphrase for channel #','@\nOur slogan for channel #','@\nDeine Passphrase für Kanal #','@\nUnser Motto für Kanal #');
pw('mixed','radio','Station #\nGuest Wi-Fi password^@','Station #\nGuest Wi-Fi network name^@','Sender #\nWLAN Gastpasswort^@','Sender #\nWLAN Netzwerkname^@');
pw('mixed','vaultdesk','~ #\nTemporary password\n@\nChange after sign-in','~ #\nPassword reset ticket\n@\nPublished in help center','~ #\nVorläufiges Passwort\n@\nNach Anmeldung ändern','~ #\nPasswort-Hilfeticket\n@\nIm Hilfecenter veröffentlicht');
pw('phrase','quarry','~\nWhen asked for the secret phrase, type @.','~\nWhen asked for the exhibit name, type @.','~\nAls Geheimphrase bitte @ eingeben.','~\nAls Ausstellungsname bitte @ eingeben.');
pw('mixed','bus','@  ←  password for line #','@  ←  public timetable ID, line #','@  ←  Passwort für Linie #','@  ←  öffentliche Fahrplan-ID, Linie #');
pw('phrase','music-stand','~\nUnlock with the words\n@\n[Open]','~\nSong starts with the words\n@\n[Open]','~\nMit diesen Wörtern entsperren\n@\n[Öffnen]','~\nLied beginnt mit diesen Wörtern\n@\n[Öffnen]');
pw('mixed','transcript','Room # › Your password is @. Keep it safe.','Room # › Our public build is @. Share it.','Raum # › Dein Passwort ist @. Geheim halten.','Raum # › Der öffentliche Build ist @. Bitte teilen.');
pw('phrase','caption','~\n#   |   @   |   Login passphrase','~\n#   |   @   |   Login page headline','~\n#   |   @   |   Login Passphrase','~\n#   |   @   |   Titel der Anmeldeseite');
pw('recovery','seed-sheet','Recovery words • store offline\n@','Reading drill • class #\n@','Wiederherstellungswörter • offline sichern\n@','Leseübung • Klasse #\n@');
pw('recovery','seed-shelf','@\nPrivate wallet backup phrase','@\nPublic spelling list','@\nPrivate Wiederherstellungsphrase','@\nÖffentliche Wortliste');
family('api_key','token','toolkit','~\nAPI_KEY=@','~\nPUBLIC_RELEASE_ID=@','~\nAPI-Schlüssel^@','~\nÖffentliche Versions-ID^@');
family('api_key','token','station','Service #\n@\nAPI key • never share','Service #\n@\nAPI documentation revision','Dienst #\n@\nAPI-Schlüssel • geheim halten','Dienst #\n@\nVersion der API-Dokumentation');
family('api_key','token','labware','~\n{ "api_key": "@" }','~\n{ "public_id": "@" }','~ / Dienst\n{ "api_key": "@" }','~ / Katalog\n{ "public_id": "@" }');
family('bearer','token','proxy','Request #\nAuthorization: Bearer @','Request #\nPublic trace ID: @','Anfrage #\nAuthorization: Bearer @','Anfrage #\nÖffentliche Ablauf-ID: @');
family('bearer','token','rover','~\nBearer token^@','~\nPublic checksum^@','~\nBearer-Token^@','~\nÖffentliche Prüfsumme^@');
family('cookie','session','workbench','~\nCookie: @','~\nPublic simulation argument: @','~\nCookie: @','~\nÖffentlicher Simulationsparameter: @');
family('link','token','archive','~\nReset password\nhttps://arc.test/open?token=@','~\nHelp article\nhttps://arc.test/open?article=@','~\nPasswort zurücksetzen\nhttps://arc.test/open?token=@','~\nHilfeartikel\nhttps://arc.test/open?article=@');
family('connection','token','bridge','Connect privately\nssh://guest:@@bridge.test','Public release\nhttps://bridge.test/release/@','Private Verbindung\nssh://guest:@@bridge.test','Öffentliche Version\nhttps://bridge.test/release/@');
assert.equal(families.length,30);
let seed=0x9cae713b;
function int(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const pick=a=>a[int(a.length)],chars=(n,pool='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789')=>Array.from({length:n},()=>pick(pool)).join(''),digits=n=>chars(n,'0123456789');
const words={
 en:'acorn alder apple arc badger beach bell berry bramble cabin cable canoe clay cloud coral crane creek dawn dune elm fern field fire flame frost gate glass grain grove hill jade lake leaf light lime marsh mill moon nest north ocean olive pine quartz rain reed ridge river rock sand shell silver sky snow star sun teal thorn tide tree wave wind wood'.split(' '),
 de:'Ahorn Apfel Ast Bach Berg Blatt Blitz Blume Boden Brücke Dach Düne Eiche Eis Falke Feld Feuer Fisch Fluss Fuchs Garten Glas Gold Gras Hafen Hand Haus Himmel Holz Hügel Insel Kalk Kies Kran Licht Mond Moos Nacht Nebel Nord Obst Pfad Regen Ring Rose Sand Schnee See Sonne Stern Stein Strand Tal Tanne Tau Tor Turm Ufer Vogel Wald Wasser Weg Wind Wiese Wolke Zeit'.split(' ')
};
function make(kind,lang){
 const word=()=>pick(words[lang]),token=()=>chars(17+int(9));
 if(kind==='digits')return digits(pick([5,6,7,8]));
 if(kind==='groups')return digits(3+int(2))+pick(['-',' ','·'])+digits(3+int(2));
 if(kind==='letters')return chars(3,'ABCDEFGHKLMPQSTWZ')+'-'+digits(3+int(2));
 if(kind==='mixed')return word()+pick(['!','_','+','~','%'])+digits(3)+word();
 if(kind==='phrase')return Array.from({length:2+int(4)},word).join(' ');
 if(kind==='recovery')return Array.from({length:pick([2,3])},()=>Array.from({length:6},word).join(' ')).join('\n');
 if(kind==='session')return 'sid='+token();
 return token();
}
const rows=[],episodes=[],values=new Set();
for(const [i,f] of families.entries())for(let j=0;j<100;j++){
 const lang=j%2?'de':'en',pair='r9-'+String(i*100+j).padStart(4,'0'),serial=digits(3);
 let v;do{v=make(f.kind,lang)}while(values.has(v));values.add(v);
 const title=pick(['◇ ','','📎 ','[+] ','→ '])+pick(words[lang])+' '+serial;
 const sep=pick([': ','  →  ',' = ','\n','  |  ']);
 for(const [role,t] of f[lang].entries()){
  const body=t.replace('~',title).replace('#',serial).replace('^',sep);
  const start=body.indexOf('@'),text=body.replace('@',v);
  assert(start>=0&&text.slice(start,start+v.length)===v);
  rows.push({id:pair+(role?'-public':'-private'),pair,lang,app:f.app,screen:'r9-'+f.app+'-'+lang,text,spans:role?[]:[{label:f.label,start,end:start+v.length}]});
 }
}
for(let i=rows.length-1;i>0;i--){const j=int(i+1);[rows[i],rows[j]]=[rows[j],rows[i]]}
for(const [k,i] of [0,1,2,4,5,7,8,9,10,11,12,14,15,19,20,21,22,25,27,28].entries()){
 const app=families[i].app,sensitive=rows.findIndex(r=>r.app===app&&r.lang===(k%2?'de':'en')&&r.spans.length),clean=rows.findIndex(r=>r.pair===rows[sensitive].pair&&!r.spans.length);
 episodes.push({sensitive,clean,frames:[1,2,3,6,30][k%5]});
}
assert.equal(new Set(rows.map(r=>r.text)).size,6000);
for(const r of rows){
 const cells=layout(r.text);
 assert(r.text.split('\n').length<=5);
 for(const s of r.spans){
  assert(cells.some(c=>c.start===s.start)&&cells.some(c=>c.end===s.end));
  assert(values.has(r.text.slice(s.start,s.end)));
 }
}
const files={'test.jsonl':rows.map(r=>JSON.stringify(r)).join('\n')+'\n','test-replay.json':JSON.stringify(episodes,null,2)+'\n'};
let sums='';
for(const [file,data] of Object.entries(files)){
 fs.writeFileSync(new URL(file,import.meta.url),data);
 sums+=createHash('sha256').update(data).digest('hex')+'  '+file+'\n';
}
fs.writeFileSync(new URL('SHA256SUMS',import.meta.url),sums);
console.log(sums);
