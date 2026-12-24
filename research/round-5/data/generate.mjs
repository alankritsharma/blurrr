// Final synthetic replication. The display language is a property of the UI.
// Every translation, control and value variation stays in a single screen group.
import {previous} from './validate.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const history=previous();
let seed=589064;
function randint(n){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return Math.floor(n*seed/4294967296);
}
const pick=a=>a[randint(a.length)];
const shuffled=a=>{for(let i=a.length-1;i>0;i--){const j=randint(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const mixed='ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz';
const chars=(n,alphabet=mixed)=>Array.from({length:n},()=>pick(alphabet)).join('');
const digits=n=>chars(n,'0123456789');
const word=()=>pick('fernweh nacht bergtal kreis tanz hirsch seehund reiswind tanne pfad segel glocke papier lampe tasse stahl palme keil green apple milk meadow gull robin cherry glass sky milkway dream lemon scroll harvest trunk patch hill cloud kettle peach leaf tiger summer cold tea berrywood tulipwood island attic harbour cinnamon dawn peony attic owl hazefox'.split(' '));
const title=()=>{const v=word();return v[0].toUpperCase()+v.slice(1)};
const email=()=>word()+'.'+word()+digits(3)+'@example.test';
const symbol=()=>pick('@&+*=-$!%?');
const b=n=>chars(n,mixed+'+/');
const upper='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function pass(){
 return pick([
   ()=>title()+digits(4)+symbol(),
   ()=>word()+'-'+word()+'-'+word(),
   ()=>word()+title()+digits(3),
   ()=>chars(13,mixed+'$!?=*+:'),
   ()=>chars(6)+'_'+chars(4)+'!',
   ()=>symbol()+chars(10)+symbol(),
   ()=>word()+' '+word()+' '+word(),
   ()=>title()+' '+title()+' '+digits(4),
   ()=>word()+' '+word()+' '+word()+' '+word(),
   ()=>title()+symbol()+word()+symbol(),
   ()=>digits(11),
   ()=>title()+word()+word(),
   ()=>pick(['Pünktchen','Möwe','Kaffee☕','Mäuse','Züri','Björk'])+symbol()+digits(3),
   ()=>chars(5)+pick(['@','|','/',';',',','~'])+chars(8)+symbol(),
   ()=>title()+symbol()+digits(4),
   ()=>pick(['!','?','-'])+word()+symbol()+word()+digits(4),
   ()=>chars(12),
   ()=>title()+digits(2)+pick(['##','?!','!!'])
 ])();
}
function otp(){
 return pick([
   ()=>digits(6),()=>digits(6),()=>digits(6),()=>digits(6),()=>digits(6),
   ()=>digits(4),()=>digits(5),()=>digits(8),()=>digits(4),
   ()=>digits(3)+'-'+digits(3),()=>digits(3)+' '+digits(3),()=>digits(3)+' '+digits(3),
   ()=>digits(3)+'\u202f'+digits(3),()=>digits(4)+' '+digits(4),
   ()=>chars(3,upper)+'-'+chars(3,upper),()=>chars(6,upper),
   ()=>digits(2)+' '+digits(2)+' '+digits(2),()=>digits(6)
 ])();
}
// Each field has private and public captions, one pair per locale.
// Replace one marker in the source while preserving the original string.
const password=[
 ['photo-albums',
 'Shared album • Guests\nAlbum password: §\nAnyone with the link can view',
 'Shared album • Guests\nAlbum title: §\nAnyone with the link can view',
 'Geteiltes Album • Gäste\nAlbumpasswort: §\nFür alle mit dem Link sichtbar',
 'Geteiltes Album • Gäste\nAlbumtitel: §\nFür alle mit dem Link sichtbar'],
 ['reading-club',
 '📚 Book circle\nThe password for our reading list is §.',
 '📚 Book circle\nThe title of our reading list is §.',
 '📚 Lesekreis\nDas Passwort für unsere Leseliste ist §.',
 '📚 Lesekreis\nDer Titel unserer Leseliste ist §.'],
 ['family-gallery',
 'Can you open the family album now?\nI changed the password to §',
 'Can you open the family album now?\nI changed the description to §',
 'Geht das Familienalbum jetzt?\nIch habe das Passwort auf § geändert.',
 'Geht das Familienalbum jetzt?\nIch habe den Titel auf § geändert.'],
 ['console-games',
 'Linked accounts\nPassword\n§\nHide password',
 'Linked accounts\nConsole model\n§\nSupport',
 'Verknüpfte Konten\nPasswort\n§\nPasswort ausblenden',
 'Verknüpfte Konten\nKonsolenmodell\n§\nHilfe'],
 ['choir-members',
 'Choir members   /   Notices\nThis week’s guest password is “§”',
 'Choir members   /   Notices\nThis week’s song is “§”',
 'Chor   /   Mitteilungen\nUnser Gastpasswort für diese Woche lautet „§“',
 'Chor   /   Mitteilungen\nUnser Lied für diese Woche heißt „§“'],
 ['encrypted-drive',
 'Unlock backup\nPassphrase  §\nRemember for this session',
 'Unlock backup\nBackup name  §\nRemember for this session',
 'Sicherung entsperren\nPassphrase  §\nFür diese Sitzung merken',
 'Sicherung entsperren\nDateiname  §\nFür diese Sitzung merken'],
 ['hobby-forum',
 'Welcome back!\nTemporary password = §\nChange it after signing in.',
 'Welcome back!\nCurrent theme = §\nChange it after signing in.',
 'Willkommen zurück!\nTemporäres Kennwort = §\nNach der Anmeldung ändern.',
 'Willkommen zurück!\nAktuelles Design = §\nNach der Anmeldung ändern.'],
 ['media-box',
 'Try this on the TV\n§\nThat’s the new password.',
 'Try this on the TV\n§\nThat’s the new channel name.',
 'Probier das mal am Fernseher\n§\nDas ist das neue Passwort.',
 'Probier das mal am Fernseher\n§\nDas ist der neue Sendername.'],
 ['membership-portal',
 'Reset completed ✓\nNew password: §   Show\nSign out other devices',
 'Reset completed ✓\nProject: §   Show\nSign out other devices',
 'Zurückgesetzt ✓\nNeues Passwort: §   Anzeigen\nAndere Geräte abmelden',
 'Zurückgesetzt ✓\nProjekt: §   Anzeigen\nAndere Geräte abmelden'],
 ['family-notebook',
 '🔒 Notes / Home\nUse § for the guest password.',
 '🔒 Notes / Home\nUse § for the guest room label.',
 '🔒 Notizen / Zuhause\nAls Gastpasswort bitte § verwenden.',
 '🔒 Notizen / Zuhause\nAls Beschriftung bitte § verwenden.']
];
const codes=[
 ['mobile-plan',
 'Mobile services\nYour verification code is §.\nIt expires in 10 minutes.',
 'Mobile services\nYour service request number is §.\nTrack its progress online.',
 'Mobilfunk\nDein Bestätigungscode lautet §.\nEr gilt 10 Minuten.',
 'Mobilfunk\nDeine Vorgangsnummer lautet §.\nStatus online abrufen.'],
 ['sports-club',
 'Club membership\nSign-in code: §\nDo not share this message.',
 'Club membership\nFixture number: §\nSave the date.',
 'Vereinsmitgliedschaft\nAnmeldecode: §\nNicht weiterleiten.',
 'Vereinsmitgliedschaft\nSpielnummer: §\nTermin speichern.'],
 ['library-card',
 'Library kiosk\nPIN  §\nReturn to catalogue',
 'Library kiosk\nShelf  §\nReturn to catalogue',
 'Bibliothek\nPIN  §\nZurück zum Katalog',
 'Bibliothek\nSignatur  §\nZurück zum Katalog'],
 ['family-messenger',
 'Did the login code arrive?\nYes, it’s §',
 'Did the booking reference arrive?\nYes, it’s §',
 'Hast du den Anmeldecode bekommen?\nJa, hier ist er: §',
 'Hast du die Buchungsnummer bekommen?\nJa, hier ist sie: §'],
 ['marketplace',
 '§ is your one-time code to sign in.\nIgnore if you didn’t request it.',
 '§ is your return reference.\nQuote it when contacting the store.',
 '§ ist dein Einmalcode zur Anmeldung.\nFalls nicht angefordert, bitte ignorieren.',
 '§ ist deine Retourennummer.\nBitte bei Rückfragen angeben.'],
 ['podcast-app',
 'New listening device\nPairing code\n§\nCancel pairing',
 'New listening device\nModel number\n§\nDevice guide',
 'Neues Wiedergabegerät\nKopplungscode\n§\nKopplung abbrechen',
 'Neues Wiedergabegerät\nModellnummer\n§\nGeräteanleitung'],
 ['fitness-watch',
 'Confirm your account\nOTP: §   Copy\nResend in 30 seconds',
 'Confirm your account\nFirmware: §   Copy\nCheck for updates',
 'Konto bestätigen\nOTP: §   Kopieren\nIn 30 Sekunden erneut senden',
 'Konto bestätigen\nFirmware: §   Kopieren\nNach Updates suchen'],
 ['community-board',
 'Account recovery\nHere’s the code you requested: §',
 'Account recovery\nHere’s the ticket you requested: §',
 'Konto wiederherstellen\nHier ist der angeforderte Code: §',
 'Konto wiederherstellen\nHier ist das angeforderte Ticket: §'],
 ['school-bus',
 'Parents • Add another device\nEnter § as the security code',
 'Parents • Add another device\nEnter § as the route number',
 'Eltern • Gerät hinzufügen\nBitte § als Sicherheitscode eingeben',
 'Eltern • Gerät hinzufügen\nBitte § als Liniennummer eingeben'],
 ['subscription-reader',
 '🔐 Two-step verification\nAuthentication code: §\nReturn to app',
 '🔐 Two-step verification\nBuild number: §\nReturn to app',
 '🔐 Zweistufige Anmeldung\nAuthentifizierungscode: §\nZurück zur App',
 '🔐 Zweistufige Anmeldung\nBuildnummer: §\nZurück zur App']
];
const extras=[
 ['api_key','App integration key','API-Schlüssel',()=> 'sample_'+chars(25)],
 ['bearer','Authorization','Authorization',()=>b(36)+'==','Bearer '],
 ['private_key','Private key','Privater Schlüssel',()=>b(64)+'\n'+b(42)+'=='],
 ['cookie','Set-Cookie','Set-Cookie',()=> 'userstate='+chars(17)+'; Path=/profile; Secure'],
 ['connection','Remote collection','Externe Sammlung',()=>chars(12)+'%3F'+chars(3),'mysql://svc:', '@example.test:3306/store'],
 ['link','Folder access','Ordnerzugriff',()=>chars(13)+'%2F'+chars(10),'https://share.example.test/file?token=','&preview=y'],
 ['email','Backup email','Zweite E-Mail',email],
 ['phone','Mobile','Mobiltelefon',()=>'+1 303 555 01'+digits(2)+' ext. '+digits(4)],
 ['person','Legal name','Vollständiger Name',()=>pick(['Eldar','Maike','Astrid','Karl','Irma'])+' '+pick(['Wester','Welter','Alper','Bender','Reiter','Weigl'])],
 ['finance','Refund account','Erstattungskonto',()=> 'ZZ00 '+digits(4)+' '+digits(4)+' '+digits(4)+' '+digits(4)]
];
const templates=[...password,...codes];
const contacts=new Set();
for(const lang of ['en','de']){
 const eligible=templates.flatMap((template,k)=>template[1].split('\n').length<4?
   Array.from({length:30},(_,j)=>k+'-'+j+'-'+lang):[]);
 for(const id of shuffled(eligible).slice(0,70))contacts.add(id);
}
const rows=[];
function submit({app,screen,label,s,c,nextValue,publicValue,lang,contact=false}){
 const pair='rep-'+String(rows.length/2).padStart(4,'0');
 for(let n=0;n<200;n++){
   const v=nextValue(),ctl=publicValue(v);
   const id=digits(5),hour=String(7+randint(15)).padStart(2,'0')+':'+String(randint(60)).padStart(2,'0');
   const group=pick(['  ','    ','  ·  ',' | ']);
   const current=[s,c].map((pattern,i)=>{
     let text='',spans=[];
     const base=contact?((lang==='en'?'Contact: ':'Kontakt: ')+(i?'—':email())+'\n'):'';
     if(contact&&!i)spans.push({label:'email',start:base.indexOf(': ')+2,end:base.length-1});
     let tpl=pattern.replace(/ {2,}/g,group);
     if(i&&ctl.startsWith('~')){
        const k=label==='password'?(lang==='en'?'Password':'Passwort'):'OTP';
        tpl=(lang==='en'?'Preferences':'Einstellungen')+' / '+hour+'\n'+k+': '+ctl.slice(1)+'\n'+(lang==='en'?'Help topic ':'Hilfethema ')+id;
        text=base+tpl;
     }else{
       const [before,after]=tpl.split('§');
       assert(after!==undefined);
       const start=base.length+before.length;
       if(!i)spans.push({label,start,end:start+v.length});
       text=base+before+(i?ctl:v)+after;
     }
     return {id:pair+(i?'-public':'-private'),pair,lang,app,screen:'rep-'+app+'-'+screen,text,spans};
   });
   if(current.some(r=>r.text.split('\n').length>4||r.text.split('\n').some(x=>x.length>80)||r.text.length>350))continue;
   if(!history.ok(current))continue;
   history.add(current);rows.push(...current);return;
 }
 throw Error('Could not generate pair '+pair);
}
for(const [k,[app,...prompts]] of templates.entries()){
 for(const lang of ['en','de'])for(let j=0;j<30;j++){
    const [s,c]=prompts.slice(lang==='en'?0:2);
    const publicValue=v=>j<18?v:j<24?(k<10?title()+' '+title():'R-'+digits(6)):
      '~'+pick(['••••••••','—',lang==='de'?'Nicht aktiviert':'Disabled',lang==='de'?'Nicht festgelegt':'Not set']);
    submit({app,screen:'main',lang,label:k<10?'password':'otp',s,c,nextValue:k<10?pass:otp,publicValue,
        contact:contacts.has(k+'-'+j+'-'+lang)});
 }
}
for(const [label,en,de,nextValue,open='',close=''] of extras){
 for(const lang of ['en','de'])for(let j=0;j<6;j++){
   const header=lang==='en'?'Member / Data export':'Mitglied / Datenexport';
   const s=header+'\n'+(lang==='en'?en:de)+'\n'+open+'§'+close;
   const c=header+'\n'+(lang==='en'?'Export reference':'Exportnummer')+'\n§';
   submit({app:'member-export',screen:label,label,lang,s,c,nextValue,publicValue:()=>pick([digits(7),chars(10),'REF-'+digits(4)])});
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
