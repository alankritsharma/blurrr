// Fixed hash features, no private vocabulary. Indices always refer to original UTF-16.
const hash=(s,n)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0)%n};
export function units(text){
 const a=[];
 for(const m of text.matchAll(/[\p{L}\p{M}]+|\p{Nd}+|[ \t]+|./gsu)){
   const v=m[0],x=v.toLowerCase(),l=v.length;
   const shape=/^\p{L}/u.test(v)?(v===x?0:v===v.toUpperCase()?1:v.slice(1)===x.slice(1)?2:3):/^\p{Nd}/u.test(v)?4:v==='\n'?5:v.trim()?6:7;
   const ids=[1+hash(shape===4?'#':x,8192),8193+32*shape+Math.min(l,31),8449+hash(x.slice(0,3),512),8961+hash(x.slice(-3),512)];
   a.push({start:m.index,end:m.index+l,ids,v})
 }
 return a;
}
