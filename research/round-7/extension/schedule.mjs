// Fixed 12 matched roles x 2 branches x 8 updates. Stable prefixes, new phrasings and values.
// Roles are visible message suffixes. A public row's metadata must never override a protected field.
const pairs=[
 ['Bluejay Dock 613',' is your password for sign-in',' is the public project name'],
 ['Nelke Mond 461',' ist dein Passwort für heute',' ist der Titel der Ausstellung'],
 ['912 584',' is the security code for booking',' is the receipt number'],
 ['304 017',' ist ein Zugangscode für das Archiv',' ist die Sendung für morgen'],
 ['Winter Bird Glass',' is a recovery phrase for the lock',' is the title of a poem'],
 ['April Korb Baum',' ist ein Kennwort für die Garage',' ist der Auftrag für Montag'],
 ['Sea Rock Rail',' is my phrase for getting back in',' is the name of a yacht'],
 ['Panda Stern 48',' öffnet den Tresor',' bezeichnet meine Mannschaft'],
 ['glow-805','','','password','text','Project name','Project name'],
 ['568062','','','one-time-code','off','Ticket ID','Ticket ID'],
 ['Feuer Wald 9','','','new-password','off','Zugangscode','Projekt'],
 ['Hidden Valley','','','off','off','Password','Title']
];
export function schedule(){
 const rows=[];
 for(const [pair,[literal,held,shown,secretType,publicType,secretLabel,publicLabel]] of pairs.entries()){
   for(const secret of [true,false]){
     const type=(secret?secretType:publicType)??'off';
     const label=(secret?secretLabel:publicLabel)??'Message';
     const field=pair>=8;
     for(let step=0;step<8;step++){
       const value=literal.slice(0,Math.ceil(literal.length*Math.min(3,step+1)/3));
       const role=step<4?'':secret?held:shown;
       const observation={value,role,label,type:type==='password'?'password':'text',autocomplete:type==='password'?'off':type,complete:step>=6};
       rows.push({pair,step,secret,field,observation,text:value+role,
         spans:secret?[{start:0,end:value.length,label:pair===2||pair===3||pair===9?'otp':'password'}]:[]});
     }
   }
 }
 return rows;
}
