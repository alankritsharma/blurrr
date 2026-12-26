import {merge,structured} from '../tree/parser.mjs';
import {privateBodies} from '../vinayak/varied/infer.mjs';
import {makeProposals,rank,password,otp,other,publicRole,personal} from './gate.mjs';

// Keep cue direction and character offsets. Ordinary spaces can be part of a secret.
const pass=/(?:(?:[\p{L}]{1,28})?pass(?:words?|wort|wörter|wd|phrase|satz|code|key)|kennwort|kenncode|\bpwd|\bpin|geheim(?:wort|zahl|nis)|zugangs(?:wort|schlüssel)|sicherheits(?:wort|schlüssel)|(?:guest |wireless |network |host |security |wifi |wi-fi |wlan[ -]?|netzwerk[ -]?)(?:key|schlüssel)|(?:recovery|seed|backup|restore|secret) phrase|wiederherstellungsphrase|secret|generated just now|combination|zugangsdaten|passwortschlüssel|app[ -]?passcode|tresorcode|safeword|master key)(?![a-z])/giu;
const verify=/(?:[a-zäöüß-]*(?:code|pin|tan)|otp|totp|2fa|mfa|verify|verifizieren|bestätigen|authenticator|passnumber|one.time|zweiter faktor|account access|login number|sign[ -]?in number|login pin|2-step|host key|one[ -]time password)(?![a-z])/giu;
const publicCodes=/(?:zip|postal|post|promo|coupon|discount|tour|route|airport|country|region|project|product|color|error|status|reference|example|sample|demo|tracking|build|voucher|source|rabatt|gutschein|artikel|fehler|farb|buchungs|projekt|produkt|versand|beispiel|ticket|order)[_ -]*(?:code|pin)|\b(?:python|typescript|source code)\b/iu;
const noValue=/^(?:[•●*·—_]+|hidden|disabled|deaktiviert|nicht gesetzt|not set|unset|undefined|null|none|true|false|n\/a|<[^>]+>|\$\{[^}]+\}|\$[A-Z_]+|process\.env\..*|(?:read|get|fetch)\w+\(.*\)|redacted|masked|ausgeblendet|verborgen|leer|empty|••••)(?:$|\s+[|·—])/i;
const generic=/^(?:fehlt|vergessen|vergaberegeln|requirements|forgot|richtlinie|verwalten|anzeigen|speichern|dismiss|schließen|cancel|back|close|help|disabled|entfernen|generate|generieren|entfernt|aktivieren|locker|sent|resent|angefordert|gesendet|anfordern|erneut|must|verification|lifetime|health|policy|manager|settings?|strength|required|reset|expired|expiry|blocked|updated|status|generator|visibility|history|field|hint|rotation|last|change|forgotten|saved|copied|protection|format|rules?|length|should|must|has|was|changed|never|not|does|cannot|invalid|check|store|storage|vault|quality|recovery|weak|incorrect|new|is|will|needs?|confirmation|einblenden|anzeigen|ändern|vergessen|geändert|gültig|abgelaufen|deaktiviert|nicht|erforderlich|wird|muss|wurde|war|zuletzt|stärke|verwaltung|zurücksetzen|kopieren|show|hide|copy|edit|help|details|to|of|for|and|in|on|with|from|für|ist|im|und|mindestens|at least|successfully)\b/iu;
const breakAt=/(?:\s+[|│┃•·⋮→←»‹›–—…;]\s*|\s+\/\s+|\s{2,}(?=\S)|\s+(?=(?:copy|edit|show|hide|expires?|valid|do not|never share|kopieren|anzeigen|ausblenden|ändern|gültig|ablauf|bitte|nicht teilen|läuft|noch|ttl|updated|use within|#ref)\b)|\s+\w+\s*[:=]\s+)/iu;
const numeric=/(?<![\p{L}\p{N}])(?:\d(?:[\s\u200b·.‐‑–-]?\d){2,11}[-#]?|[A-Z\d]{2,6}(?:[ -][A-Z\d]{2,6}){1,3}#?)(?![\p{L}\p{N}])/gu;
const leftBoundary=/(?:\s+[|│┃•·;\/—–]\s+|\s{2,}|[:=]\s+|\n)/u;
const unquote={'"':'"',"'":"'",'“':'”','„':'“','«':'»','‘':'’','[':']','(' : ')','\u0060':'\u0060'};
const trimStart=/^(?:->|[\s:=>»↳→➜|│┃·›–—：•⇒↦✓\])\u200b]+|(?:is|ist|lautet|equals|heißt|here is|use|eingeben|kopieren|copy|show|anzeigen)\b\s*)+/iu;
function value(text,from,to,reverse=false){
 const raw=text.slice(from,to);
 let offset=reverse?0:trimStart.exec(raw)?.[0].length??0;
 let item=raw.slice(offset).trimEnd();
 if(!item||noValue.test(item)||/^[?!….,]$/.test(item))return;
 const q=unquote[item[0]];
 if(q&&item.lastIndexOf(q)>0){
   const end=item.lastIndexOf(q);
   if(end>1)return {start:from+offset+1,end:from+offset+end};
 }
 if((generic.test(item)&&!/[!$%&#@\d]/u.test(item))||/^[\s|│\])}.,;–—<>]*$/u.test(item))return;
 if(!reverse)item=item.split(breakAt,1)[0].trimEnd();
 if(!item||noValue.test(item))return;
 return {start:from+offset,end:from+offset+item.length};
}

export function slots(text){
 const out=[];
 const put=s=>{if(s&&s.end>s.start)out.push(s)};
 const lines=Array.from(text.matchAll(/[^\n]+/g));
 for(const [k,line] of lines.entries()){
   const t=line[0],base=line.index,end=base+t.length;
   const next=lines[k+1],prev=lines[k-1];
   const before=prev?.[0].trim()??'',after=next?.[0].trim()??'';
   // A quoted or imperative clause can carry a private value before the label.
   for(const m of t.matchAll(/(?:^|[\s:])(?:use|enter|type|set|save|verwende|nutze|nimm|benutze|gib)\s+(.+?)\s+(?:as|als|for|für)\s+([^.;!?]{2,60})/gdiu)){
     if((password.test(m[2])||otp.test(m[2]))&&!publicCodes.test(m[2])&&!publicRole.test(m[2]))
       put(value(text,base+m.indices[1][0],base+m.indices[1][1],true));
   }
   for(const cue of t.matchAll(pass)){
     const a=cue.index,b=a+cue[0].length,left=t.slice(0,a),right=t.slice(b);
     if(/^(?:less|[-_ ]?(?:policy|manager|reset|hint|strength|health|length|settings|visibility|rule|requirements|expiration))\b/i.test(right))continue;
     const reverse=/\s*(?:[←‹–—»≫›(\[|│]|\bis\b|\bist\b|\bas\b|\bals\b)\s*(?:(?:your|dein|deine|das|der|the|new|neues|my|unser|access|temporary|generated|guest|login|initial|admin|master|account|wireless|email|wi-fi|wifi|wlan|default|current|old|original|one-time|vorläufiges|temporäres|einmaliges)\s+)*$/iu.exec(left);
     if(reverse&&!right.trim().replace(/^[\])}.:!?]*\s*(?:copy|edit|show|kopieren|anzeigen|bearbeiten)?$/iu,'')){
       const part=left.slice(0,reverse.index).trimEnd();
       const raw=part.split(leftBoundary).at(-1).replace(/^(?:copy|kopieren|show|anzeigen|use|nutze|enter|verwende)\s+/iu,'').trim();
       if(raw&&(!generic.test(raw))&&!publicRole.test(raw)&&!/^(?:the|your|new|neues|dein|mein|old|reset|change|current|generated|guest|access|login|here|hier)$/i.test(raw)){
         put(value(text,base+part.length-raw.length,base+part.length,true));continue;
       }
     }
     if(!right.trim().replace(/^[\s:|=\]→]+$/u,'')){
       if(next&&!generic.test(after)&&!publicRole.test(after))put(value(text,next.index,next.index+next[0].length));
     }else {
       const qualifier=/^\s+(?:for|of|der|des|für|vom|zur)\s+[^\n:=]{1,28}[:=]/iu.exec(right);
       const s=value(text,base+b+(qualifier?.[0].length??0),end);
       if(s&&!/^[,;.\s]|^\/(?:reset|check|login|change)\b/i.test(right.trim()))put(s);
     }
   }
   for(const cue of t.matchAll(verify)){
     const a=cue.index,b=a+cue[0].length;
     if(publicCodes.test(t.slice(Math.max(0,a-18),b))||/^[a-z]{3,}tan$/i.test(cue[0]))continue;
     const suffix=t.slice(b),prefix=t.slice(0,a);
     let found=false;
     const field=/^\s*(?:(?:at|for|in|to|zum|für|am|im|an)\s+[^:]{1,28}\s*)?[:=→➜|│»–—]\s*([A-Za-z0-9][\w-]{2,18}#?(?:…|\.\.\.)?)(?=\s*$|\s+[|•·]|\s{2})/du.exec(suffix);
     if(field&&!noValue.test(field[1])&&!generic.test(field[1])){
       put({start:base+b+field.indices[1][0],end:base+b+field.indices[1][1]});found=true;
     }
     const digits=/[0-9０-９٠-٩][ \t\u00a0\u200b\u202f\u2009.·‐‑–-]?(?:[0-9０-９٠-٩][ \t\u00a0\u200b\u202f\u2009.·‐‑–-]?){1,10}[0-9０-９٠-٩](?:#|…|\.\.\.)?/gu;
     for(const m of t.matchAll(digits)){
       const x=m.index,y=x+m[0].length;
       if(/[\p{L}\d]/u.test(t[x-1]??'')||/[\p{L}\d]/u.test(t[y]??''))continue;
       const gap=x>=b?t.slice(b,x):t.slice(y,a);
       if(gap.length<=32&&!publicRole.test(gap)&&!/(?:\b(?:expires?|ttl|minutes?|seconds?|gültig|valid|mins?|nach|within|noch)\b|\n)/i.test(gap)&&!/^\s*(?:seconds?|minutes?|mins?|sekunden|stunden)\b/i.test(t.slice(y))){
         put({start:base+x,end:base+y});found=true;
       }
     }
     const near=/^(?:[ \t]*(?:for|at|zum|für)\s+[^:]{1,26})?[ \t]*(?:is|ist|lautet)?[ \t]*(?:[:=→»›➜|│–—\]]+[ \t]*)?["'“„«\[(\x60]?([A-Za-z0-9][A-Za-z0-9_#\-]{0,20}(?:[ \t.\u2009-][A-Z0-9]{1,5}){0,6}(?:…|\.\.\.)?)/du.exec(suffix);
     if(near&&(/\d/.test(near[1])||/^[A-Z]{4,}$/.test(near[1]))&&!/^(?:is|ist|use|gilt|expires|valid|within|in|for|after|every|alle|noch|erfolgt|was|für|from|since|vor|nach|gültig)\b/i.test(near[1])){
       put({start:base+b+near.indices[1][0],end:base+b+near.indices[1][1]});
       found=true;
     }
     const rev=/(?:^|\s)([A-Za-z0-9][A-Z0-9# .\-]{1,20}(?:…|\.\.\.)?)\s*(?:[←‹–—|│]|is|ist|als)\s*(?:your|the|dein|deine|der|das)?\s*$/du.exec(prefix);
     if(rev&&/\d|^[A-Z]{4,}/.test(rev[1]))put({start:base+rev.indices[1][0],end:base+rev.indices[1][0]+rev[1].trimEnd().length});
     for(const m of t.matchAll(numeric)){
       if(m.index<b&&m.index+m[0].length>a)continue;
       const v=m[0],left=t.slice(0,m.index),right=t.slice(m.index+v.length);
       if(!/\d/.test(v)||/\d{1,2}:$/.test(left)||/^:\d\d/.test(right))continue;
       if(m.index+v.length<a && a-m.index>55)continue;
       if(m.index>b && m.index-b>48)continue;
       const gap=m.index>=b?left.slice(b):right.slice(0,a-m.index-v.length);
       if(publicRole.test(gap)||/\b(?:minutes?|seconds?|minuten|sekunden|attempts|versuche|valid|gültig|expires?|ttl)\b/i.test(gap))continue;
       put({start:base+m.index,end:base+m.index+v.length+(/^(?:…|\.\.\.)/.exec(right)?.[0].length??0)});found=true;
     }
     const direct=suffix.replace(trimStart,'');
     if(!found&&/^(?:OTP|TOTP|2FA|MFA|TAN|PIN|[\p{L}-]+code)$/iu.test(cue[0])&&/^[\p{Lu}\d][\p{Lu}\d-]{2,12}(?:…|\.\.\.)?(?:$|\s|[.,!])/u.test(direct)){
       put(value(text,base+b,end));found=true;
     }
     if(!found&&/^(?:[A-Za-z\d][\w-]{0,15}#?)\s*(?:$|[|·,;])/u.test(direct)&&/\d|^[A-Z]{4,}$/.test(direct.trim()))put(value(text,base+b,end));
     if(!found&&next&&(!direct||/^(?:below|eingeben|hier|is|ist|lautet|for login)\b/i.test(direct))&&/^(?:[A-Z\d]|[„“"'«])/.test(after)&&!/^(?:\D+ )?\d{1,2}:\d/.test(after)&&!publicRole.test(after))put(value(text,next.index,next.index+next[0].length));
     if(!found&&!prefix.trim()&&!direct&&prev&&/^[\d\s-]{3,14}$/.test(before))put({start:prev.index,end:prev.index+prev[0].length});
   }
   // Contextual sign-in messages may omit the word 'code'.
   if(/(?:log[ -]?in|sign[ -]?in|anmeld|einloggen|verify|identität|identity|authentifiz|entsperr|unlock|nicht weitergeben|never share|verification|bestätig)/iu.test(t)&&!publicCodes.test(t)){
     for(const m of t.matchAll(/(?<![\p{L}\d:/])(?:\d[ \u200b\u202f\u2009-]?){3,8}\d(?:…|\.\.\.)?(?![\p{L}\d:/])/gu)){
       const left=t.slice(Math.max(0,m.index-24),m.index);
       if(!/(?:course|kurs|room|raum|track|channel|thread|class|account|item|page|plan|batch|scene|step|device|signature|signatur|run|request|user)\s*[#.:]?\s*$/i.test(left)&&!publicRole.test(left)&&!/(?:valid|expires?|until|seconds?|in|um|ttl|vor|nach|gültig)\s*$/i.test(left)
           &&!/^\s*(?:seconds?|minutes?|mins?|sekunden|versuche|attempts|stunden)\b/i.test(t.slice(m.index+m[0].length)))
         put({start:base+m.index,end:base+m.index+m[0].length});
     }
     for(const m of t.matchAll(/(?:use|enter|type|mit|nutze|verwende|gib)\s+([A-Z\d-]{4,16})\s+(?:to|for|zum|für|an|ein)\b/gdi)){
       if(/\d/.test(m[1]))put({start:base+m.indices[1][0],end:base+m.indices[1][1]});
     }
   }
   for(const m of t.matchAll(/(?:api[ _-]?key|token|secret|password|kennwort|passwort)([A-Za-z0-9+_%#.!$=-]{12,})/gdi)){
     if(/\d/.test(m[1])&&/[A-Z]/.test(m[1]))put({start:base+m.indices[1][0],end:base+m.indices[1][1]});
   }
   // Read a label after an arrow even if it includes multiple modifiers.
   for(const m of t.matchAll(/(.+?)\s+(?:←|⇐|‹|«|≫|»|⟵|<-|—|[|│])\s*([^|│\n]{2,55})$/gdu)){
     const label=m[2];
     if((password.test(label)||otp.test(label))&&!publicCodes.test(label)&&!publicRole.test(label)&&!/[=:]\s*\S/.test(label)){
       const part=m[1].trimEnd(),raw=part.split(leftBoundary).at(-1).replace(/^(?:copy|kopieren|show|anzeigen|use|nutze|enter)\s+/iu,'').trim();
       if(raw&&(!otp.test(raw)||/\d/.test(raw))&&!password.test(raw)&&!publicRole.test(raw))put(value(text,base+part.length-raw.length,base+part.length,true));
     }
   }
   for(const m of t.matchAll(/(?:[?&](?:t|auth|invite|key|code|sig|access_token|token|password)=)([^&#\s"']+)/gdi))put({start:base+m.indices[1][0],end:base+m.indices[1][1]});
   for(const m of t.matchAll(/(?:postgres(?:ql)?|mysql|redis|mongo(?:db)?|mssql):\/\/[^\s:/@]+:([^\s@/?#]+)/gdi))put({start:base+m.indices[1][0],end:base+m.indices[1][1]});
   for(const m of t.matchAll(/(?:api[ _-]?(?:key|schlüssel)|token|session[ _-]?id|bearer)\s*(?:[:=→│|»–—\]]\s*|\t+| {2,})([\w.+/~=-]{4,}(?:…|\.\.\.)?)/gdi)){
     if(!noValue.test(m[1])&&!generic.test(m[1]))put({start:base+m.indices[1][0],end:base+m.indices[1][1]});
   }
   // Wi-Fi cards sometimes show the public SSID and password as one pair.
   for(const m of t.matchAll(/(?:wifi|wi-fi|wlan)\s*:\s*.+?\s+\/\s+(.+)/gdi))put(value(text,base+m.indices[1][0],end));
 }
 return merge(out);
}

export function evidence(text,proposals){
 const required=slots(text);
 const syntax=structured(text).filter(s=>{
   const v=text.slice(s.start,s.end);
   const left=text.slice(Math.max(0,s.start-45),s.start);
   if(/@/.test(v)&&/:\/\/[^\s/]*:$/.test(left))return false;
   return !noValue.test(v)&&!generic.test(v)&&(/@/.test(v)||other.test(left)||/\d{6}/.test(v)||/\d/.test(v)&&v.startsWith('+')||/^(?:ghp_|sk-|eyJ)/.test(v));
 });
 return {required:merge([...required,...syntax,...privateBodies(text)]),proposals};
}
export function combine(text,{required,proposals},threshold){
 const out=required.map(s=>({...s}));
 for(const p of proposals){
   if(p.score<threshold)continue;
   const val=text.slice(p.start,p.end);
   const left=text.slice(Math.max(0,p.start-55),p.start).trimEnd().split(/[\n|│·]/).at(-1);
   const right=text.slice(p.end,p.end+30).split(/[\n|│·]/)[0];
   if(/^(?:[\w-]+\.)+[a-z]{2,}$/i.test(val)&&!password.test(left)&&!other.test(left))continue;
   if(/^(?:copy|copied|kopiert|dismiss|hide|show|weiter|anzeigen|speichern|edit|cancel|close|help|schließen|bearbeiten)[!.]?$/i.test(val))continue;
   if(/(?:project|projekt|branch|build|release|public|öffentlich|commit|version|ticket|reference|bestell|auftrag|produkt|farbe|invoice|revision|tracking|sku|checksum|fingerprint|route|item|ref[-_ ]?id)/i.test(left)&&!password.test(left)&&!otp.test(left)&&!other.test(left))continue;
   if(/^(?:model|modell|ref|sku|version|build|release|serial|seriennr|projekt|branch|tour|tag|batch|produkt|farbe|artikel|invoice|order|case|reference|job|room|room id|raum|ticket|request|vorgang|public)\b/i.test(right.trim().replace(/^[←⇐‹«≫»|:–—\s]+/u,'')))continue;
   if(noValue.test(val)||(!password.test(left)&&!otp.test(left)&&!other.test(left)&&!personal.test(left)&&(publicRole.test(left)||publicRole.test(right)||publicCodes.test(left))))continue;
   if(p.source && !password.test(left)&&!otp.test(left)&&!other.test(left)&&!personal.test(left)&&!personal.test(right)&&p.score<.985)continue;
   const overlap=required.find(s=>p.start<s.end&&p.end>s.start);
   if(overlap){
     const extra=text.slice(p.start,overlap.start)+text.slice(overlap.end,p.end);
     if(/[\n│•|]|\b(?:copy|dismiss|help|show|save|edit|anzeigen|kopieren|bearer)\b/i.test(extra)&&!other.test(left))continue;
     if(/:\/\//.test(text.slice(Math.max(0,overlap.start-80),overlap.start)))continue;
   }
   out.push({start:p.start,end:p.end});
 }
 return merge(out);
}
// The recall variant retains the original hybrid's proposals only in local
// credential context. The high-precision path still gets every mandatory slot.
export function guard(text,e,threshold){
 const out=combine(text,e,threshold);
 for(const p of e.proposals){
   const line=text.slice(Math.max(text.lastIndexOf('\n',p.start-1)+1,p.start-64),Math.min(p.end+48,text.indexOf('\n',p.end)<0?text.length:text.indexOf('\n',p.end)));
   if((password.test(line)||otp.test(line)||other.test(line))&&!publicCodes.test(line)&&!noValue.test(text.slice(p.start,p.end))){
     out.push({start:p.start,end:p.end});
   }
 }
 return merge(out);
}
export async function makeHybrid(tree,gate,threshold,extra=false){
 const gen=await makeProposals(tree);
 return text=>(extra?guard:combine)(text,evidence(text,rank(gen(text),gate)),threshold);
}
