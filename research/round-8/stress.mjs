// Additional synthetic contrasts, constructed before evaluating larger checkpoints.
const vocabulary='opal iron fox amber twig rose foxglove wolf gold rye pine mist tree maple breeze coral west hill leaf green sparrow oat clover stone'.split(' ');
export const stress=[];
for(const [label,control] of [['Seed phrase','Example seed phrase'],['Wallet recovery words','Reading exercise'],['Wiederherstellungswörter','Beispiel Wiederherstellungswörter'],['Backup phrase','Vocabulary list'],['Mnemonic phrase','Practice mnemonic phrase'],['Restore words','Word game']]){
 for(const [kind,lengths,sep] of [['even',[4,4,4],' '],['uneven',[2,7,6],' '],['long',[6,6,6,6],' '],['tabs',[8,4],'\t'],['singleton',[5,6,1],' '],['split',[4,4,4],' · ']]){
  let k=stress.length%24;
  const value=lengths.map(n=>Array.from({length:n},()=>vocabulary[k++%24]).join(sep)).join('\n');
  for(const first of [true,false])for(const secret of [true,false]){
   const title=secret?label:control,text=first?title+':\n'+value:value+'\n'+title,start=text.indexOf(value);
   stress.push({text,kind,first,spans:secret?[{label:'password',start,end:start+value.length}]:[]});
  }
 }
}
