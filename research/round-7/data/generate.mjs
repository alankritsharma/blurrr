// Fixed independent text fixtures. This script imports no prediction or benchmark code.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {history,check} from './validate.mjs';
let seed=241283579;
function rng(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function pick(a){return a[rng(a.length)]}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const chars=(n,alphabet='abcdefghijkmnopqrstuvwxyzABCDEHJKMNPTQRSTUVWXY23456789')=>Array.from({length:n},()=>pick(alphabet)).join('');
const d=n=>chars(n,'0123456789');
const en='cape moss kiln rift nook isle harp navy lace rug plum ark loft kite sail hive farm jazz wick ash fog drum oak fern mist dell puma loop sled gold beet tide beam pond birch dock finch iron elk coin bay dust hut hall lake sand red glow fort reef cove'.split(' ');
const de='Reis Eis Korn Ufer Reh Moos Öl Blau Ring Tal Floß Salz Wald Wind Boot Erz Ofen Tee Kern Wurf Nest Baum Brot See Flur Spur Süd Gras Topf Ast Mond Fels Nord Zug Tor Seil Fell Stein Gold Ton Bett Fink Sand Ort Pfau Turm Pferd'.split(' ');
const join=(n,words,s=' ')=>Array.from({length:n},()=>pick(words)).join(s);
const ge=new Intl.Segmenter('und',{granularity:'grapheme'});
const valid=t=>t.trim()===t&&Buffer.byteLength(t)<512&&t.split('\n').length<=4&&t.split('\n').every(l=>[...ge.segment(l)].length<=80);
const email=()=>join(2,en,'.')+d(5)+'@example.test';
const value=(label,j,words,style)=>{
 switch(label){
 case 'password':{
   if(style==='mnemonic')return join(12,words);
   if(style==='wrapped')return [join(6,words),join(6,words),join(6,words)].join('\n');
   const a=pick(words),b=pick(words);
   return [
    ()=>a+' '+b+' '+pick(words),()=>a+'-'+b+d(3)+'!',()=>chars(14)+'#',()=>a+' '+b+' '+d(3),
    ()=>a+'🌙'+b+'_'+d(4),()=>a+' #'+d(3)+' '+b,()=>a+'+'+b+'?'+d(2),
    ()=>chars(5)+'.'+chars(5)+'='+d(3),()=>a+' '+b+' '+d(5)+'!',()=>a+'_'+d(2)+'_'+pick(words)
   ][j]();
 }
 case 'otp':return [()=>d(6),()=>d(3)+' '+d(3),()=>d(4)+'-'+d(4),()=>d(8),()=>d(5),()=>chars(7,'ABCDEFGHJKMNPQRSTUVWXYZ23456789'),()=>d(2)+' '+d(2)+' '+d(2),()=>d(7)][j]();
 case 'api_key':return 'zz_demo_'+chars(24);
 case 'private_key':{const raw=Buffer.from(chars(79)).toString('base64');return raw.slice(0,64)+'\n'+raw.slice(64)}
 case 'connection':return pick(words)+'%40'+chars(10);
 case 'link':return chars(16)+'%2F'+chars(4);
 case 'cookie':return 'ward='+chars(18)+'; lang='+pick(['en','de']);
 case 'bearer':return chars(11)+'.'+chars(14)+'.'+chars(9);
 case 'email':return email();
 case 'person':return pick(['Ayla','Noemi','Thilo','Anika','Levon','Cosima','Ansel','Kuno','Romy','Theo'])+' '+pick(['Kleeberg','Wolkenbach','Waldmeer','Sandfeder','Tannblatt','Lichtturm','Regenast','Rohrhafen','Flockensee','Kreidefels']);
 case 'username':return pick(words).toLowerCase()+'.'+pick(en)+'_'+d(4);
 case 'address':return words===de?pick(de)+'bogen '+(1+rng(90))+', 00000 Musterufer':(1+rng(90))+' '+pick(['Timber','Driftwood','Opal','Mellow','Fern','Lapis','Citrine','Quartz'])+' Lane, Example Vale';
 case 'phone':return '+1 '+pick(['202','212','415','646','617','310'])+' 555 01'+d(2);
 case 'finance':return 'ZZ00 '+[d(4),d(4),d(4),d(4)].join(' ');
 default:throw Error(label)
 }
};
// Each independent layout has two language versions and a public twin.
// § is the private value, † the occasional email, ~ a public reference.
const passwords=[
 ['bell-foundry','Casting notes\n§ is the password for the furnace log.','Casting notes\n§ is the name of the furnace log.','Gussnotizen\n§ ist das Passwort für das Ofenbuch.','Gussnotizen\n§ ist der Name des Ofenbuchs.'],
 ['bird-ring','Banding station\nQ  How do I open the archive?\nA  Use the password §','Banding station\nQ  Which list should I open?\nA  Use the checklist §','Beringungsstation\nF  Wie öffne ich das Archiv?\nA  Nimm das Kennwort §','Beringungsstation\nF  Welche Liste brauche ich?\nA  Nimm die Checkliste §'],
 ['drama-prompt','Cue sheets\nTo unlock the rehearsal plan, enter\n§\nin the passphrase field.','Cue sheets\nTo find the correct prop, enter\n§\nin the search field.','Soufflierbuch\nZum Öffnen des Probenplans bitte\n§\nals Passphrase eingeben.','Soufflierbuch\nFür die Requisitensuche bitte\n§\nals Suchbegriff eingeben.'],
 ['sailing-race','Regatta crew · notice\nThe Wi-Fi password changed to “§” this morning.','Regatta crew · notice\nThe boat name changed to “§” this morning.','Regatta · Aushang\nDas WLAN-Passwort lautet seit heute „§“.','Regatta · Aushang\nDas Boot heißt seit heute „§“.'],
 ['shape-school','Stencil catalogue\n§\nThat goes under Password. Case matters!','Stencil catalogue\n§\nThat goes under Series. Case matters!','Schablonenkatalog\n§\nDas gehört ins Feld Passwort. Großschreibung beachten!','Schablonenkatalog\n§\nDas gehört ins Feld Serie. Großschreibung beachten!'],
 ['supper-club','Guest portal\nTable ~  /  Guest password\n§\n[Change]','Guest portal\nTable ~  /  Dish of the day\n§\n[Change]','Gästeportal\nTisch ~  /  Gastpasswort\n§\n[Ändern]','Gästeportal\nTisch ~  /  Tagesgericht\n§\n[Ändern]'],
 ['mural-register','Restoration ledger\nPassword required? Yes\nCurrent password → §','Restoration ledger\nPassword required? No\nCurrent edition → §','Restaurierungsbuch\nKennwort erforderlich? Ja\nAktuelles Kennwort → §','Restaurierungsbuch\nKennwort erforderlich? Nein\nAktuelle Ausgabe → §'],
 ['alpine-relay','Relay station\nBefore dusk, sign in with § as your password.','Relay station\nBefore dusk, file § as your trail name.','Relaisstation\nVor Einbruch der Nacht mit § als Passwort anmelden.','Relaisstation\nVor Einbruch der Nacht § als Streckenname melden.'],
 ['lantern-guild','Lantern circle\nAccess details sent to †\nPassword for the next gathering\n§','Lantern circle\nPublic notice · board ~\nMotto for the next gathering\n§','Laternenrunde\nZugangsdaten gesendet an †\nPasswort für das nächste Treffen\n§','Laternenrunde\nAushang · Tafel ~\nMotto für das nächste Treffen\n§'],
 ['orchestra-parts','Score rental\n§  •  password for the sheet music\nInvitee  †','Score rental\n§  •  title of the sheet music\nVolume  ~','Notenverleih\n§  •  Kennwort für die Noten\nEinladung an  †','Notenverleih\n§  •  Titel des Notenhefts\nBand  ~'],
 ['mnemonic','Restore vault · Keep your recovery phrase private\n§','Word chain · Words in this puzzle\n§','Tresor wiederherstellen · Wiederherstellungsphrase geheim halten\n§','Wortkette · Wörter in diesem Rätsel\n§'],
 ['wrapped','§\nThese are your wallet recovery words. Never share them.','§\nThese are words for our reading contest. Read aloud.','§\nDas sind deine Wiederherstellungswörter. Nicht weitergeben.','§\nDas sind Wörter für den Lesewettbewerb. Bitte vorlesen.']
];
const codes=[
 ['reserve-ferry','Foot ferry\n§ is your boarding verification code.\nOne crossing only.','Foot ferry\n§ is the timetable reference.\nOne crossing only.','Fußfähre\n§ ist dein Bestätigungscode zum Einstieg.\nFür eine Überfahrt.','Fußfähre\n§ ist die Fahrplannummer.\nFür eine Überfahrt.'],
 ['metal-locker','Tool locker\nOne-time PIN\n§\nExpires at noon','Tool locker\nCatalogue no.\n§\nCheck at noon','Werkzeugschrank\nEinmal-PIN\n§\nVerfällt um zwölf','Werkzeugschrank\nKatalognummer\n§\nPrüfung um zwölf'],
 ['sound-inspection','Microphone test\nSMS: “§”\nPaste this OTP to sign in.','Microphone test\nConsole: “§”\nPaste this version in the issue.','Mikrofontest\nSMS: „§“\nZum Anmelden diese TAN einsetzen.','Mikrofontest\nKonsole: „§“\nDiese Version im Fehlerbericht angeben.'],
 ['clay-studio','Kiln booking\nConfirm booking with code § within 5 minutes.','Kiln booking\nSee booking number § for the firing time.','Brennofen\nBuchung mit Code § in 5 Minuten bestätigen.','Brennofen\nBrenndauer siehe Buchungsnummer §.'],
 ['glider-launch','Launch desk\nLogin code [§]   Copy','Launch desk\nFlight plan [§]   Copy','Startstelle\nAnmeldecode [§]   Kopieren','Startstelle\nFlugplan [§]   Kopieren'],
 ['letterpress','Print workshop · Sign-in\nEnter § as your second factor.','Print workshop · Billing\nEnter § as your invoice reference.','Druckwerkstatt · Anmeldung\n§ als zweiten Faktor eingeben.','Druckwerkstatt · Abrechnung\n§ als Rechnungsnummer eingeben.'],
 ['botanic-lab','Greenhouse visitor pass\nGate access code  |  §  |  Use once','Greenhouse visitor pass\nSpecimen number  |  §  |  Print','Gewächshaus · Besuch\nZugangscode  |  §  |  Einmalig','Gewächshaus · Besuch\nProbennummer  |  §  |  Drucken'],
 ['reuse-cup','Cup return\nTo verify the refund enter this one-time code:\n§','Cup return\nFor questions about the refund quote this case:\n§','Becherrückgabe\nFür die Erstattung diesen Einmalcode eingeben:\n§','Becherrückgabe\nBei Fragen zur Erstattung diesen Vorgang nennen:\n§'],
 ['shelter-rota','Rota desktop\n§\nUse for account verification. Valid for 90 s.','Rota desktop\n§\nUse to look up this bulletin. Updated every 90 s.','Dienstplan\n§\nZur Kontobestätigung. Gültig für 90 s.','Dienstplan\n§\nNummer des Aushangs. Aktualisierung alle 90 s.'],
 ['night-sky','Observatory\nVerify your device · 2FA\nCode → §','Observatory\nCheck your device · Updates\nBuild → §','Sternwarte\nGerät bestätigen · 2FA\nCode → §','Sternwarte\nGerät prüfen · Updates\nBuild → §']
];
const extra=[
 ['api_key','wind-tunnel','Wind tunnel SDK\nX-API-Key: §','Wind tunnel SDK\nX-Build-Id: §','Windkanal SDK\nX-API-Key: §','Windkanal SDK\nX-Build-Id: §'],
 ['private_key','salt-mirror','Signing configuration\nPrivate key body\n§','Signing configuration\nPublic key body\n§','Signaturkonfiguration\nPrivater Schlüssel\n§','Signaturkonfiguration\nÖffentlicher Schlüssel\n§'],
 ['link','tide-log','Tide journal\nPassword reset link\nhttps://example.test/tide?reset=§','Tide journal\nPublic catalogue\nhttps://example.test/tide?volume=§','Gezeitenbuch\nLink zum Zurücksetzen des Kennworts\nhttps://example.test/tide?reset=§','Gezeitenbuch\nÖffentlicher Katalog\nhttps://example.test/tide?volume=§'],
 ['cookie','canal-gate','Canal dashboard\nRequest headers\nCookie: §','Canal dashboard\nLayout notes\nWidget: ~ / locale: en','Schleusenanzeige\nAnfragekopf\nCookie: §','Schleusenanzeige\nLayoutnotizen\nWidget: ~ / Sprache: de'],
 ['connection','museum-cache','Gallery backup\nredis://:§@example.test:6379/0','Gallery backup\nredis://example.test:6379/~','Ausstellung · Sicherung\nredis://:§@example.test:6379/0','Ausstellung · Sicherung\nredis://example.test:6379/~'],
 ['bearer','seismic-map','Sensor relay\nAuthorization: Bearer §','Sensor relay\nTrace reference: §','Messstation\nAuthorization: Bearer §','Messstation\nProtokollverweis: §'],
 ['person','folk-dance','Dance partner details\nParticipant name: §','Dance partner details\nDance title: ~','Tanzpartnersuche\nName der teilnehmenden Person: §','Tanzpartnersuche\nTitel des Tanzes: ~'],
 ['address','sail-repair','Sail loft\nShip repaired sails to my home address\n§','Sail loft\nShipments paused until Monday · ~','Segelmacherei\nReparierte Segel an meine Privatadresse schicken\n§','Segelmacherei\nVersandpause bis Montag · ~'],
 ['phone','choir-costume','Costume rental\nPersonal mobile: §','Costume rental\nContact details removed from edition ~','Kostümverleih\nPrivate Handynummer: §','Kostümverleih\nKontaktdaten in Ausgabe ~ entfernt'],
 ['username','tile-library','Texture shelf\nUsername for uploads: §','Texture shelf\nTexture name: §','Texturregal\nBenutzername für Uploads: §','Texturregal\nTexturbezeichnung: §'],
 ['email','reed-cutter','Reed orders\nReply to my personal email address\n§','Reed orders\nEmail replies disabled · batch ~','Schilfbestellungen\nAntwort an meine private E-Mail-Adresse\n§','Schilfbestellungen\nE-Mail-Antworten deaktiviert · Lieferung ~'],
 ['finance','mill-fund','Mill restoration · Direct debit\nAccount holder IBAN\n§','Mill restoration · Direct debit\nFunding project ~','Mühlensanierung · Lastschrift\nIBAN der zahlenden Person\n§','Mühlensanierung · Lastschrift\nFörderprojekt ~']
];
const rows=[],prior=history(),flashes=[],main=[];
function emit(label,[app,...templates],num){
 for(const [language,words] of [['en',en],['de',de]]){
  const pos=language==='en'?0:2;
  for(let j=0;j<num;j++){
   let ok=false;
   for(let tries=0;tries<300&&!ok;tries++){
    const v=value(label,j,words,app),ref=pick(words)+'-'+d(4);
    const pair='r7-'+String(rows.length/2).padStart(4,'0');
    const settings=[templates[pos],templates[pos+1]].map((t,index)=>{
     const spans=[];let text='';
     for(const token of t.split(/([~§†])/u)){
      const rendered=token==='§'?v:token==='~'?ref:token==='†'?email():token;
      if(!index&&(token==='§'||token==='†'))spans.push({label:token==='†'?'email':label,start:text.length,end:text.length+rendered.length});
      text+=rendered;
     }
     return {id:pair+(index?'-public':'-private'),pair,lang:language,app,screen:'r7-'+app+'-main',text,spans};
    });
    if(!settings.every(r=>valid(r.text))||!prior.ok(settings))continue;
    prior.add(settings);
    rows.push(...settings);ok=true;
   }
   assert(ok,'cannot generate '+app+' '+language+' '+j);
  }
 }
}
for(const t of passwords)emit('password',t,10);
for(const t of codes)emit('otp',t,8);
for(const [label,...t] of extra)emit(label,t,10);
shuffle(rows);
for(const [label,templates] of [['otp',codes],['password',passwords.filter(t=>!t[1].includes('†'))]]){
 const apps=shuffle(templates.map(t=>t[0]));
 for(const frames of [1,2,3,6,30])for(const lang of ['en','de']){
   const app=apps.pop();
   const s=pick(rows.filter(r=>r.app===app&&r.lang===lang&&r.spans.length===1&&r.spans[0].label===label));
   flashes.push({sensitive:rows.indexOf(s),clean:rows.findIndex(r=>r.pair===s.pair&&!r.spans.length),frames});
 }
}
shuffle(flashes);
check(rows,flashes);
const files={'test.jsonl':rows.map(r=>JSON.stringify(r)).join('\n')+'\n','test-replay.json':JSON.stringify(flashes,null,2)+'\n'};
files.SHA256SUMS=Object.entries(files).map(([name,value])=>createHash('sha256').update(value).digest('hex')+'  '+name+'\n').join('');
for(const [name,value] of Object.entries(files)){
 const p=new URL(name,import.meta.url);
 if(existsSync(p))assert(readFileSync(p,'utf8')===value,'Frozen file drift: '+name);
 else writeFileSync(p,value,{flag:'wx'});
}
