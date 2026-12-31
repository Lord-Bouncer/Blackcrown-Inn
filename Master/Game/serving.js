// Cache menu art at game resolution. The small sprites share the kitchen's colour and shape.
const servings=[];
function dishAt(index,left,top,size){
 if(!servings[index])servings[index]=plate(index);
 ctx.drawImage(servings[index],Math.round(left-size/2),Math.round(top-size/2),size,size);
}
function drawTray(){
 const carried=tables.find(cooked);
 if(!carried)return;
 const a=x+(face===2?-21:21),b=y-33;
 ctx.save();
 ctx.beginPath();ctx.ellipse(a,b+2,18,5,0,0,7);
 ctx.fillStyle='#653724';ctx.fill();ctx.strokeStyle='#2d190e';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#db9c52';ctx.fillRect(a-16,b+1,32,1);
 const dishes=tables.filter(cooked);
 dishes.forEach((g,i)=>dishAt(g.item%3,a+(i-(dishes.length-1)/2)*13,b-5,dishes.length===1?31:22));
 ctx.restore();
}
function tableService(layers,time,now){
 const light=shift.mode==='closed'?1:Math.min(1,Math.max(0,(shift.minute-1080)/30));
 tables.forEach((g,i)=>{
  const {tx,ty,short,r}=layout.points[i];
  const base=ty-(short?21:23),sign=r===2?-1:1;
  const occupied=g&&!entering(g,time)&&!leaving(g,time);
  if(!occupied&&(!light||short||plan||sample))return;
  // Same depth as the table. People passing in front occlude both drink and meal.
  layers.push([ty+26,()=>{
   if(light&&!short&&!plan&&!sample)
    candle(tx+(r%2?0:46*sign),base+(r===1?35:r===3?-30:5),light,now+i*947);
   if(!occupied)return;
   if(time>=g.arrivedAt+pour||paid(g))
    dishAt(3+Math.floor(g.item/3)%3,tx+sign*(short?14:17),base-3,24);
   if(paid(g)){
    const a=tx-sign*(short?11:14);
    dishAt(g.item%3,a,base,short?31:37);
    warmAir(a,base-8,now,.72);
   }
  }]);
 });
}
// Choose a stable place near the customer even when tables are turned or packed closely.
function tickets(){
 const result=[];
 const obstacles=layout.points.map(({sx,sy})=>[sx-24,sx+24,sy-62,sy+19]);
 tables.forEach((g,i)=>{if(g?.party)for(const [a,b] of partySeats(i))obstacles.push([a-24,a+24,b-60,b+16])});
 if(atBar())obstacles.push([65,235,277,366]);
 if(served)obstacles.push([0,105,347,389]);
 for(const {tx,ty,r,short} of layout.points){
  const half=short||r%2?30:62;
  obstacles.push([tx-half,tx+half,ty-(r%2&&!short?72:31),ty+12]);
 }
 obstacles.push([70,173,61,137],[250,372,116,237],[368,481,310,367],[66,235,195,311],[390,456,111,205]);
 tables.forEach((g,i)=>{
  if(!g||paid(g)||entering(g))return;
  const {sx,sy,tx,ty}=layout.points[i];
  const candidates=[...(g.party?[[sx,sy-99],[tx,ty+56]]:[]),[sx,sy-90],[tx,ty-104],[sx+90,sy-66],[sx-90,sy-66],[sx+90,sy-32],[sx-90,sy-32],[tx,ty+56],[sx,sy+52]];
  let best,score=Infinity;
  for(let [a,b] of candidates){
   a=Math.max(68,Math.min(444,a));b=Math.max(84,Math.min(693,b));
   const rect=[a-55,a+55,b-25,b+25];
   const cost=obstacles.filter(o=>overlap(o,rect)).length+10*result.filter(t=>overlap(t.rect,rect)).length;
   if(cost<score){score=cost;best={a,b,rect,i,g}}
   if(!cost)break;
  }
  result.push(best);
 });
 return result;
}
function tapOrder(a,b){
 const ticket=tickets().find(t=>Math.abs(a-t.a)<=54&&Math.abs(b-t.b)<=27);
 if(!ticket)return false;
 const {g,i}=ticket;
 if(kitchenOpen&&waiting(g))kitchenDoor(g);
 else if(tables.some(cooked))goHall(desks[i]);
 else goHall(3,null,null,g);
 return true;
}
function drawOrder(){
 for(const {a,b,i,g} of tickets()){
  const ready=cooked(g);
  ctx.save();ctx.translate(a,b);
  if(!sitting&&Math.abs(a-x)<72&&b>y-94&&b<y+20)ctx.globalAlpha=.54;
  ctx.beginPath();ctx.roundRect(-51,-22,102,44,9);
  ctx.fillStyle=ready?'#16382f':'#201911';ctx.fill();
  ctx.strokeStyle=ready?'#92edbc':'#ca9855';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle=ready?'#aaf4c8':'#ffe2a5';ctx.textAlign='center';ctx.font='bold 22px Georgia';
  ctx.fillText(String(i+1),-36,7);
  ctx.fillStyle='#d3ab695e';ctx.fillRect(-24,-14,1,28);
  dishAt(g.item%3,-2,0,41);dishAt(3+Math.floor(g.item/3)%3,33,0,31);
  if(g.party){
   ctx.fillStyle='#594229';ctx.strokeStyle='#e7b66a';
   ctx.beginPath();ctx.roundRect(-51,-33,31,20,6);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff0bb';ctx.font='bold 15px sans-serif';ctx.fillText('×'+g.party,-36,-18);
  }
  if(g.invited||ready){
   ctx.fillStyle=ready?'#94e4b7':'#ffc761';ctx.strokeStyle='#302016';
   ctx.beginPath();ctx.arc(45,-18,9,0,7);ctx.fill();ctx.stroke();
   ctx.fillStyle='#27190f';ctx.font='bold 14px sans-serif';ctx.fillText(ready?'✓':'✦',45,-13);
  }
  ctx.restore();
 }
}

// A brass dish and tallow taper, offset from the guest's place setting.
function candle(a,b,strength,time){
 ctx.save();ctx.translate(a,b);ctx.globalAlpha=strength;
 const flicker=.07*Math.sin(time/130)+.04*Math.sin(time/53);
 glow(0,-12,56,.41+flicker);
 ctx.fillStyle='#321e15';ctx.fillRect(-8,-2,16,5);
 ctx.fillStyle='#b17b3b';ctx.fillRect(-7,-3,14,4);
 ctx.fillStyle='#f9cd7b';ctx.fillRect(-6,-1,10,1);
 ctx.fillStyle='#71462a';ctx.fillRect(-4,-13,8,11);
 ctx.fillStyle='#dca257';ctx.fillRect(-3,-13,6,10);
 ctx.fillStyle='#fff0b0';ctx.fillRect(-3,-13,3,9);ctx.fillRect(0,-13,3,2);
 ctx.fillStyle='#4c2310';ctx.fillRect(-1,-16,2,4);
 ctx.fillStyle='#ff8927';ctx.fillRect(-3,-20,6,5);
 ctx.fillStyle='#ffd064';ctx.fillRect(-2,-22+Math.round(flicker*9),4,6);
 ctx.fillStyle='#fffad6';ctx.fillRect(-1,-19,2,4);
 ctx.restore();
}
