// Inputs are observable at this update. No event ID, pair, expected result or future suffix.
const privacy=/\b(password|passphrase|passwort|kennwort|credential|secret|one.time|otp|pin|recovery|geheimcode|zugangscode|security code|einmalcode|access code|token)\b/iu;
const release=/\b(order|reference|project|build|title|invoice|public|tracking|receipt|ticket|auftrag|projekt|titel|beleg|sendung|rechnung|referenz|öffentlich|version)\b/iu;
const attribute=el=>[el.type,el.autocomplete].some(t=>['password','current-password','new-password','one-time-code'].includes(t));
export function readField(input){
  return {
    value:input.value,
    type:input.type,
    autocomplete:input.autocomplete,
    label:input.labels[0]?.textContent??'',
    role:input.getAttribute('aria-description')||'',
    complete:input.getAttribute('aria-busy')==='false'
  };
}
export function features(x){
  return [1,+attribute(x),+privacy.test(x.label),+privacy.test(x.role),+release.test(x.label),
    +release.test(x.role),+x.complete,+/\d/u.test(x.value),+(/\s/u.test(x.value))];
}
export const actions=['HOLD','MASK','SHOW'];
export function probs(weights,inputs){
  const logits=weights.map(w=>w.reduce((acc,v,i)=>acc+v*inputs[i],0));
  const exp=logits.map(v=>Math.exp(v-Math.max(...logits)));
  const sum=exp.reduce((a,b)=>a+b,0);
  return exp.map(v=>v/sum);
}
export function decide(x,weights,detector,mode='learned'){
  const text=x.value+x.role;
  const raw=detector(text);
  // Expose model-only output including its mistakes in the synthetic comparator.
  if(mode==='immediate')return {action:'RAW',out:raw};
  const known=attribute(x)||privacy.test(x.label)||privacy.test(x.role);
  const hits=raw.some(r=>r.start<x.value.length&&r.end>0);
  const confidence=probs(weights,features(x));
  let action='HOLD';
  if(known || hits)action='MASK';
  else if(mode==='until-complete'){
    if(x.complete)action='SHOW';
  }else if(mode==='cue'){
    if(release.test(x.label)||release.test(x.role))action='SHOW';
  }else if(mode==='learned'){
    if(confidence[1]>.5)action='MASK';
    else if(confidence[2]>=.88)action='SHOW';
  }else throw Error('unknown policy');
  return {action,out:[...raw,...(action==='SHOW'?[]:[{start:0,end:x.value.length}])],confidence};
}
