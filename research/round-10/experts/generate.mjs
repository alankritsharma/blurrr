import {writeFileSync} from 'node:fs';
const vocabulary={en:'fable wind moth azure grain nectar castle black olive summer ink pine desert autumn coast delta lake light lily orchid plum rose flame arc hazel birch honey rocket bright blue moss glade brook breeze apple lemon snow hill dusk turtle velvet ash herb star sand dawn rust field ocean pearl river mirror west rain ember noon maple bay drake',de:'Morgen Schnee Wind Strand Herbst Licht Berg Bach Tor Tal Fluss Öl Brücke Rot See Blau Grün Küste Blau Mond Stern Sonne Welle Frost Land Nord Gras Blume Honig Adler Bär Blatt Holz Meer Abend Rose Wald Blau Rot Düne Kies Sommer Herz Baum Dach Maus Löwe Gold Nebel Eiche Eis Stein Vogel Lied Buch Saft Wolke Regen Boot Wiese Feld Nacht Silber'};
const devWords={en:'glory feather dawn water onion glacier sleet silken swan blaze crow light red horse haven sage violet',de:'Eimer Baum Wiese Glück März Stein Weide Pferd Sturm Krähe Klee Regen Mantel August Eule Satz Glas'};
const templates={
password:{
en:[
 ['Unlock with these words\n%','Publish these words\n%'],
 ['Type % to unlock the archive.','Type % to search the archive.'],
 ['Your new password is %.','Your password hint is %.'],
 ['% is the passphrase for the guest portal.','% is the title of the guest portal.'],
 ['Enter % when asked for the secret phrase.','Enter % when asked for the group name.'],
 ['Recovery words:\n%\nKeep offline','List of words:\n%\nPublic game'],
 ['%\nUse this to unlock your account.','%\nUse this to name your account.'],
 ['Enter these words to get access\n%','Enter these words to search\n%'],
 ['When prompted for your password, type %.','When prompted for your password hint, type %.'],
 ['Use % to open the vault.','Use % to name the vault.'],
 ['The archive opens with %.','The song opens with %.'],
 ['Passphrase for this session: %','Public example passphrase: %'],
 ['Save your seed phrase\n%\nDo not share','Sample seed phrase\n%\nFor documentation'],
 ['When asked for the secret phrase, type %.','When asked for the topic, type %.'],
 ['% | Access phrase','% | Page title'],
 ['The words that unlock the file are %','The words in the title are %'],
 ['Enter your recovery phrase\n%','Enter your recovery question\n%'],
 ['To sign in, use % as your passphrase.','To find the password article, use % as your search term.']],
de:[
 ['Mit diesen Wörtern entsperren\n%','Mit diesen Wörtern beginnt das Lied\n%'],
 ['Zum Entsperren % eingeben.','Zum Suchen % eingeben.'],
 ['Neues Kennwort: %','Kennwort-Hinweis: %'],
 ['% ist dein Passwort.','% ist dein Passwort-Tipp.'],
 ['Als Geheimphrase bitte % eingeben.','Als Abschnittstitel bitte % eingeben.'],
 ['Wiederherstellungswörter\n%\nSicher aufbewahren','Lernwörter\n%\nTeilen erlaubt'],
 ['%\nDamit öffnest du den Tresor.','%\nDamit benennst du den Tresor.'],
 ['Für den Zugang diese Wörter verwenden\n%','Für die Suche diese Wörter verwenden\n%'],
 ['Gib % als Passphrase ein.','Gib % als Titel ein.'],
 ['Zum Öffnen der Datei bitte % verwenden.','Zum Umbenennen der Datei bitte % verwenden.'],
 ['Die Datei öffnet sich mit %.','Das Kapitel beginnt mit %.'],
 ['Passwort für den Zugang: %','Beispiel für ein Passwort: %'],
 ['Deine Sicherungswörter\n%\nNicht teilen','Beispiel für Sicherungswörter\n%\nZum Testen'],
 ['Als Zugangswort nutze %.','Als Suchbegriff nutze %.'],
 ['% | Geheime Wortfolge','% | Titel der Anmeldeseite'],
 ['Die geheime Wortfolge lautet %','Die öffentliche Wortfolge lautet %'],
 ['Gib die Wiederherstellungsphrase ein\n%','Gib die Sicherheitsfrage ein\n%'],
 ['Zur Anmeldung nimm % als Kennwort.','Zur Anmeldung nimm % als Bildtitel.']]},
otp:{
en:[
 ['Confirm your device\n%\nValid for 2 minutes','Device reference\n%\nValid for 2 minutes'],
 ['Use % to unlock locker !.','Use % to find locker !.'],
 ['Verify payment: %','Invoice number: %'],
 ['%\nEnter to sign in','%\nSupport ticket for sign in'],
 ['Your one-time code is %','Your area code is %'],
 ['Second factor: %','Discount code: %'],
 ['% is your login code','% is your login reference'],
 ['To approve this transfer type %.','For transfer details quote %.'],
 ['Pair your device\n%','Device serial number\n%'],
 ['Authenticate with % before expiry.','Claim discount with % before expiry.'],
 ['Enter % to confirm your identity.','Enter % to search for your order.'],
 ['Access PIN → %','Postal code → %'],
 ['OTP: % | Request ID !','Example OTP: % | Request ID !'],
 ['To open door ! enter %.','At door ! look for %.'],
 ['Sign in with %','Sign in error number %'],
 ['%\nNever share this code','%\nPublic error code']],
de:[
 ['Gerät bestätigen\n%\nZwei Minuten gültig','Gerätenummer\n%\nZwei Minuten gültig'],
 ['Spind ! mit % entsperren.','Spind ! mit % auf der Karte finden.'],
 ['Zahlung bestätigen: %','Rechnung: %'],
 ['%\nZur Anmeldung eingeben','%\nSupportticket zur Anmeldung'],
 ['Dein Einmalcode lautet %','Deine Postleitzahl lautet %'],
 ['Zweiter Faktor: %','Gutscheincode: %'],
 ['% ist dein Zugangscode','% ist deine Referenz'],
 ['Zur Freigabe der Überweisung % eingeben.','Zur Suche der Überweisung % eingeben.'],
 ['Gerät koppeln\n%','Gerätenummer\n%'],
 ['Mit % authentifizieren.','Mit % sparen.'],
 ['Bitte % zur Bestätigung eingeben.','Bitte % zur Bestellung eingeben.'],
 ['Zugangs-PIN → %','Postleitzahl → %'],
 ['TAN: % | Vorgang !','Beispiel TAN: % | Vorgang !'],
 ['Tür ! mit % öffnen.','An Tür ! die Nummer % suchen.'],
 ['Mit % anmelden','Fehlernummer beim Anmelden %'],
 ['%\nDiesen Code nie teilen','%\nÖffentlicher Fehlercode']]}};
const validation={otp:{en:[['Verify this device\n%\nExpires soon','Device reference\n%\nExpires soon'],['Unlock cabinet ! with %.','Find cabinet ! with %.'],['Use % to approve this payment.','Use % to locate this payment.'],['%\nSecond factor for login','%\nTicket for login support']],de:[['Gerät verifizieren\n%\nGleich ungültig','Geräte-ID\n%\nGleich ungültig'],['Fach ! mit % aufsperren.','Fach ! mit % identifizieren.'],['% zur Freigabe eingeben.','% zur Suche eingeben.'],['%\nEinmal-PIN','%\nSeriennummer']]},password:{en:[['Unlock the document with these words\n%','Song lyrics start with\n%'],['For your passphrase enter %.','For your password hint enter %.'],['%\nSecret words for access','%\nHeadline for access'],['Use % as the password.','Use % as the album title.']],de:[['Mit dieser Wortfolge entsperren\n%','Mit dieser Wortfolge suchen\n%'],['Als Passwort nun % eingeben.','Als Buchtitel nun % eingeben.'],['%\nGeheimphrase zum Öffnen','%\nÖffentlicher Titel'],['% als Zugangswort verwenden.','% als Projektname verwenden.']]}};
for(const split of ['train','dev']){
 let state=split==='train'?3257:6892;
 const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
 const pick=a=>a[rand(a.length)],chars=(n,s)=>Array.from({length:n},()=>pick(s)).join(''),digits=n=>chars(n,'0123456789');
 const t=split==='train'?templates:validation,out=[],seen=new Set();
 for(let i=0;i<(split==='train'?50000:2000);){
  const lang=i%2?'en':'de',kind=i%4<2?'password':'otp',vocab=(split==='train'?vocabulary:devWords)[lang].split(' ');
  const separator=pick(['-',' ','·','‑','–','\u200b','-',' ']);
  const wordCount=rand(7)===0?12:2+rand(5),words=Array.from({length:wordCount},()=>pick(vocab));
  let value=kind==='otp'?pick([digits(4+rand(5)),digits(3)+separator+digits(3+rand(2)),chars(2+rand(3),'BCDEFGHJKLMPQRSTVWXYZ')+separator+digits(3+rand(3)),digits(6).replace(/./g,x=>String.fromCharCode(65296+Number(x)))]):words.join(pick([' ',' ',' ','\u00a0','  ']));
  const forms=t[kind][lang],index=rand(forms.length),prefix=pick(['',pick(['📄','→','•','★',''])+' '+pick(vocab)+' '+digits(3+rand(3))+'\n',pick(['#','🔒','◆',''])+digits(3)+' | ']),suffix=pick(['','',lang==='en'?'\n[Close]':'\n[Zurück]']),wrap=pick(['','', '','“”','«»','""']),extra=digits(3+rand(3));
  const pair=split+'-'+i;
  const records=forms[index].map((s,j)=>{
   const [l,r]=s.replace('!',extra).split('%'),before=prefix+l+(wrap[0]||''),text=before+value+(wrap[1]||'')+r+suffix;
   return {id:pair+'-'+j,pair,lang,app:kind+'-'+index,text,spans:j?[]:[{label:kind,start:before.length,end:before.length+value.length}]};
  });
  if(records.some(r=>seen.has(r.text)))continue;
  for(const r of records){seen.add(r.text);out.push(JSON.stringify(r))}i++;
 }
 writeFileSync(split+'.jsonl',out.join('\n')+'\n');console.log(split,out.length);
}
