// Fixed cells keep source offsets stable, even across emoji and combining marks.
const segmenter=new Intl.Segmenter('en',{granularity:'grapheme'});
export const width=1536, height=128, step=15, line=24;
export function layout(text){
 let x=8,y=0;
 const cells=[];
 for(const {segment,index} of segmenter.segment(text)){
   if(segment==='\n'){x=8;y+=line;continue}
   if(x+step>width-8){x=8;y+=line}
   if(y+line>height) throw RangeError('Unsupported layout');
   cells.push({x,y,g:segment,start:index,end:index+segment.length});x+=step;
 }
 return cells;
}
export function paint(ctx,cells,spans,id=0){
 ctx.fillStyle='#101828';
 ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
 ctx.font='16px monospace';ctx.textBaseline='middle';
 for(const c of cells){
   if(spans.some(s=>s.start<c.end && s.end>c.start)){
     ctx.fillStyle='#3d5768';ctx.fillRect(c.x,c.y+2,step,20);
   }else{
     ctx.fillStyle='#f8fafc';ctx.fillText(c.g,c.x+2,c.y+12,step-4);
   }
 }
 // Synchronization word for the receiver, outside all text cells.
 ctx.fillStyle='white';
 for(let i=0;i<16;i++)if((32768|id)&(1<<i))ctx.fillRect(i*10,120,8,8);
}
