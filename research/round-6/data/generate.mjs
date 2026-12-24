import {previous} from './validate.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const history=previous();
let seed=6410729;
function randint(n){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return Math.floor(n*seed/4294967296);
}
const pick=a=>a[randint(a.length)];
const shuffled=a=>{for(let i=a.length-1;i>0;i--){const j=randint(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const mixed='ABCDEFGHIJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz';
const chars=(n,alphabet=mixed)=>Array.from({length:n},()=>pick(alphabet)).join('');
const digits=n=>chars(n,'0123456789');
const word=()=>pick('wicker toad cart mossy pepper beaconwater fennel blossom plumage blackbird chair pottery stamp willowbank minnow overcast breeze warm stillness dew timber jade bone dancer mare silkworm tint sunset coast nebula museum fernhill pretzel attic mossrose lightbox amsel faden kegel kamm hugel tafel blitz traube stuhl koala kerze tafel salz zitronen apfel'.split(' '));
const title=()=>{const v=word();return v[0].toUpperCase()+v.slice(1)};
const email=()=>word()+'.'+word()+digits(3)+'@example.test';
const symbol=()=>pick('@&+*=-$!%?');
const b=n=>chars(n,mixed+'+/');
const upper='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const pass=()=>pick([
 ()=>word()+digits(3)+symbol(),
 ()=>title()+word()+digits(2)+symbol(),
 ()=>chars(14,mixed+'@$!+%'),
 ()=>title()+'.'+word()+'-'+digits(3),
 ()=>chars(11),
 ()=>word()+' '+word()+' '+word(),
 ()=>title()+' '+title()+' '+digits(3),
 ()=>word()+word()+word(),
 ()=>digits(10),
 ()=>pick(['Frühling','nacht☾','Bär','Pfeil🏹','Zwölf','Kühn'])+digits(4)+symbol(),
 ()=>chars(7)+pick(['!','?','/',';','~','%'])+chars(5),
 ()=>symbol()+word()+title()+symbol(),
 ()=>word()+' '+title()+' '+word()+symbol(),
 ()=>title()+digits(2)+'!!',
 ()=>chars(8)+'…'
])();
const otp=()=>pick([
 ()=>digits(6),()=>digits(6),()=>digits(6),()=>digits(6),()=>digits(6),
 ()=>digits(4),()=>digits(5),()=>digits(8),()=>digits(6),
 ()=>digits(3)+'-'+digits(3),()=>digits(3)+' '+digits(3),()=>digits(3)+' '+digits(3),
 ()=>digits(4)+' '+digits(4),()=>digits(2)+' '+digits(2)+' '+digits(2),
 ()=>chars(7,upper),()=>chars(3,upper)+'-'+chars(3,upper)
])();
// Each app has one private and one public context in both locales.
const passwords=[
 ['recipe-box',
 'Shared cookbook / Permissions\nPassword: §\nApply to shared recipes',
 'Shared cookbook / Permissions\nCollection title: §\nApply to shared recipes',
 'Kochbuch / Freigaben\nPasswort: §\nFür geteilte Rezepte übernehmen',
 'Kochbuch / Freigaben\nTitel: §\nFür geteilte Rezepte übernehmen'],
 ['vacation-planner',
 'Can you see the itinerary?\nThe trip password is §',
 'Can you see the itinerary?\nThe trip name is §',
 'Siehst du den Reiseplan?\nDas Passwort für die Reise ist §',
 'Siehst du den Reiseplan?\nDer Titel der Reise ist §'],
 ['secure-journal',
 'Unlock journal\nEnter passphrase\n§\nStay unlocked for one hour',
 'Unlock journal\nJournal name\n§\nStay unlocked for one hour',
 'Tagebuch öffnen\nPassphrase eingeben\n§\nEine Stunde geöffnet lassen',
 'Tagebuch öffnen\nTitel des Tagebuchs\n§\nEine Stunde geöffnet lassen'],
 ['makerspace',
 'Desk tools  /  Loaner laptop\nGuest password  §  Copy',
 'Desk tools  /  Loaner laptop\nAsset label  §  Copy',
 'Ausleihe  /  Leihgerät\nGastkennwort  §  Kopieren',
 'Ausleihe  /  Leihgerät\nGerätename  §  Kopieren'],
 ['weather-station',
 'Weather station • Pairing\nPassword = §\nReconnect automatically',
 'Weather station • Pairing\nStation name = §\nReconnect automatically',
 'Wetterstation • Kopplung\nKennwort = §\nAutomatisch verbinden',
 'Wetterstation • Kopplung\nStationsname = §\nAutomatisch verbinden'],
 ['ticket-exchange',
 '🎟 Transfer request\nTo accept, use the temporary password “§”.',
 '🎟 Transfer request\nTo find the ticket, use the event title “§”.',
 '🎟 Übertragung\nZum Annehmen gilt das vorläufige Passwort „§“.',
 '🎟 Übertragung\nZur Suche gilt der Veranstaltungstitel „§“.'],
 ['playgroup',
 'Parent group\n§ is the password for the class page.',
 'Parent group\n§ is the name of the class page.',
 'Elterngruppe\n§ ist das Passwort für die Klassenseite.',
 'Elterngruppe\n§ ist der Name der Klassenseite.'],
 ['green-energy',
 'Developer mode\nMeter password: §\nReadings will resume automatically.',
 'Developer mode\nMeter reference: §\nReadings will resume automatically.',
 'Entwicklermodus\nZählerpasswort: §\nMessung wird automatisch fortgesetzt.',
 'Entwicklermodus\nZählernummer: §\nMessung wird automatisch fortgesetzt.'],
 ['notebook-share',
 'View shared notebook\nThe owner set a password:\n§',
 'View shared notebook\nThe owner set a title:\n§',
 'Geteiltes Notizbuch\nFolgendes Passwort wurde eingerichtet:\n§',
 'Geteiltes Notizbuch\nFolgender Titel wurde eingerichtet:\n§'],
 ['studio-inbox',
 'Private preview\nHere’s the password you asked for: §\nLet me know if it works.',
 'Private preview\nHere’s the clip title you asked for: §\nLet me know if it works.',
 'Private Vorschau\nHier ist das gewünschte Passwort: §\nGib Bescheid, ob es klappt.',
 'Private Vorschau\nHier ist der gewünschte Titel: §\nGib Bescheid, ob es klappt.']
];
const codes=[
 ['flower-delivery',
 'Delivery notice\nHand this code to your courier: §',
 'Delivery notice\nUse this reference for queries: §',
 'Lieferung\nDiesen Code dem Boten nennen: §',
 'Lieferung\nFür Rückfragen diese Referenz nennen: §'],
 ['audio-books',
 'Check your phone\nYour one-time code is §.',
 'Check your phone\nYour service request is §.',
 'Auf dem Handy nachsehen\nDein Einmalcode ist §.',
 'Auf dem Handy nachsehen\nDeine Vorgangsnummer ist §.'],
 ['club-voting',
 'Vote verification\nPIN: §\nVerify vote',
 'Vote verification\nMotion: §\nReview motion',
 'Abstimmung\nPIN: §\nStimme bestätigen',
 'Abstimmung\nAntrag: §\nAntrag prüfen'],
 ['daily-crossword',
 'Your login code\n§\nValid for five minutes',
 'Your puzzle reference\n§\nCurrent edition',
 'Dein Anmeldecode\n§\nFünf Minuten gültig',
 'Deine Rätselnummer\n§\nAktuelle Ausgabe'],
 ['health-insurance-card',
 'Device activation\nConfirmation code  §  ⧉',
 'Device activation\nReader model  §  ⧉',
 'Gerät aktivieren\nBestätigungscode  §  ⧉',
 'Gerät aktivieren\nLesegerät  §  ⧉'],
 ['railway-pass',
 '§ is your verification code.\nDo not forward it.',
 '§ is your train number.\nCheck platform displays.',
 '§ ist dein Prüfcode.\nBitte nicht weitergeben.',
 '§ ist deine Zugnummer.\nBitte die Anzeigen beachten.'],
 ['yoga-lessons',
 'Confirm attendance\nPlease enter the OTP: §\nSubmit',
 'Confirm attendance\nPlease enter the class number: §\nSubmit',
 'Teilnahme bestätigen\nBitte OTP eingeben: §\nSenden',
 'Teilnahme bestätigen\nBitte Kursnummer eingeben: §\nSenden'],
 ['e-reader',
 '🔑 Account access\nUse § to verify your sign-in.',
 '🔑 Account access\nUse § to find the support topic.',
 '🔑 Kontozugang\nAnmeldung mit § bestätigen.',
 '🔑 Kontozugang\nHilfeartikel mit § suchen.'],
 ['subscriptions-desk',
 'Access check\nTwo-factor code: §\nSend another code',
 'Access check\nBuild number: §\nShow release notes',
 'Zugangskontrolle\nZwei-Faktor-Code: §\nNeuen Code senden',
 'Zugangskontrolle\nBuildnummer: §\nÄnderungen anzeigen'],
 ['bike-locker',
 'Unlock bike\nAccess PIN → §\nUse once only',
 'Unlock bike\nFrame model → §\nSee specifications',
 'Fahrrad entsperren\nZugangs-PIN → §\nNur einmal verwenden',
 'Fahrrad entsperren\nRahmenmodell → §\nDatenblatt anzeigen']
];
const extras=[
 ['api_key','API key','API-Schlüssel',()=> 'sandbox_'+chars(24),'Release checksum','Prüfsumme',()=>chars(24)],
 ['bearer','Authorization','Authorization',()=>b(32)+'==','ETag','ETag',()=>b(20),'Bearer '],
 ['private_key','Private key','Privater Schlüssel',()=>b(64)+'\n'+b(42)+'==','Key fingerprint','Fingerabdruck',()=>chars(30)],
 ['cookie','Cookie','Cookie',()=> 'member='+chars(18)+'; theme=dark','Cache-Control','Cache-Control',()=> 'max-age='+digits(6)],
 ['connection','Connection','Verbindung',()=>chars(12)+'%3A'+chars(3),'Server endpoint','Serveradresse',()=> 'example.test:'+digits(4),'pg://svc:', '@example.test/data'],
 ['link','Reset link','Passwort zurücksetzen',()=>chars(11)+'%2B'+chars(8),'Documentation','Hilfe',()=> 'https://example.test/faq?id='+digits(7),'https://example.test/go?token=','&mode=reset'],
 ['email','Notification email','Benachrichtigungsadresse',email,'Website','Webseite',()=> 'https://'+word()+digits(3)+'.example.test'],
 ['phone','Telephone','Telefon',()=>'+1 505 555 01'+digits(2)+' ext. '+digits(4),'Service request','Vorgang',()=>digits(5)+'-'+digits(4)],
 ['person','Contact name','Kontaktperson',()=>pick(['Edwin','Marta','Amri','Lars','Esme'])+' '+pick(['Siegert','Wenzel','Adler','Gärten','Sonne','Sander']),'Product','Produkt',()=>title()+' '+title()],
 ['finance','Bank account','Bankkonto',()=> 'ZZ00 '+digits(4)+' '+digits(4)+' '+digits(4)+' '+digits(4),'Invoice','Rechnung',()=> 'INV-'+digits(9)],
 ['username','Username','Nutzername',()=>word()+'_'+digits(4),'Theme','Design',()=>word()+'_'+digits(4)],
 ['address','Street address','Straße',lang=>lang==='de'?title()+'weg '+digits(3):digits(3)+' '+title()+' Avenue','Region','Region',()=> 'eu-demo-'+digits(3)]
];
const templates=[...passwords,...codes];
const contacts=new Set();
for(const lang of ['en','de']){
 const eligible=templates.flatMap((template,k)=>template[1].split('\n').length<4?
   Array.from({length:20},(_,j)=>k+'-'+j+'-'+lang):[]);
 for(const id of shuffled(eligible).slice(0,50))contacts.add(id);
}
const rows=[];
function submit({app,screen,label,s,c,nextValue,publicValue,lang,contact=false}){
 const pair='r6-'+String(rows.length/2).padStart(4,'0');
 for(let n=0;n<200;n++){
   const v=nextValue(lang),ctl=publicValue(v),group=pick(['  ','    ','  ·  ',' | ']);
   const current=[s,c].map((pattern,i)=>{
     let text='',spans=[];
     const base=contact?((lang==='en'?'From: ':'Von: ')+(i?'example.test':email())+'\n'):'';
     if(contact&&!i)spans.push({label:'email',start:base.indexOf(': ')+2,end:base.length-1});
     const tpl=pattern.replace(/ {2,}/g,group);
     const [before,after]=tpl.split('§');
     assert(after!==undefined);
     const start=base.length+before.length;
     if(!i)spans.push({label,start,end:start+v.length});
     text=base+before+(i?ctl:v)+after;
     return {id:pair+(i?'-public':'-private'),pair,lang,app,screen:'r6-'+app+'-'+screen,text,spans};
   });
   if(current.some(r=>r.text.split('\n').length>4||r.text.split('\n').some(x=>x.length>80)||r.text.length>350))continue;
   if(!history.ok(current))continue;
   history.add(current);rows.push(...current);return;
 }
 throw Error('Could not generate pair '+pair);
}
for(const [k,[app,...prompts]] of templates.entries()){
 for(const lang of ['en','de'])for(let j=0;j<20;j++){
    const [s,ctl]=prompts.slice(lang==='en'?0:2);
    const key=k<10?(lang==='en'?'Password':'Passwort'):'OTP';
    const c=j<17?ctl:((lang==='en'?'Security • Device ':'Sicherheit • Gerät ')+'§\n'+key+': '+pick(['••••••••','—',lang==='de'?'Nicht aktiviert':'Disabled']));
    const publicValue=v=>j<12?v:j<17?(k<10?title()+' '+title():digits(7)):title()+' '+digits(3);
    submit({app,screen:'main',lang,label:k<10?'password':'otp',s,c,nextValue:k<10?pass:otp,publicValue,
        contact:contacts.has(k+'-'+j+'-'+lang)});
 }
}
for(const [label,en,de,nextValue,publicEn,publicDe,publicValue,open='',close=''] of extras){
 for(const lang of ['en','de'])for(let j=0;j<10;j++){
   const header=lang==='en'?'Connected services':'Verbundene Dienste';
   const gap=j%2||label==='private_key'||label==='link'?':\n':'  ';
   const s=header+'\n'+(lang==='en'?en:de)+gap+open+'§'+close;
   const c=header+'\n'+(lang==='en'?publicEn:publicDe)+gap+'§';
   submit({app:'linked-services',screen:label,label,lang,s,c,nextValue,publicValue});
 }
}
shuffled(rows);
const replay=[];
for(const [k,[app]] of templates.entries()){
 const eligible=rows.filter(r=>r.app===app&&r.spans.length===1&&r.lang===(k%2?'de':'en'));
 const r=pick(eligible),sensitive=rows.indexOf(r),clean=rows.findIndex(x=>x.pair===r.pair&&!x.spans.length);
 replay.push({sensitive,clean,frames:[1,2,3,6,30][k%5]});
}
const files={'test.jsonl':rows.map(r=>JSON.stringify(r)).join('\n')+'\n','test-replay.json':JSON.stringify(shuffled(replay),null,2)+'\n'};
files.SHA256SUMS=Object.entries(files).map(([name,value])=>createHash('sha256').update(value).digest('hex')+'  '+name+'\n').join('');
for(const [name,value] of Object.entries(files)){
 const path=new URL(name,import.meta.url);
 if(!existsSync(path))writeFileSync(path,value,{flag:'wx'});
 else assert.equal(readFileSync(path,'utf8')===value,true,'File drift '+name);
}
