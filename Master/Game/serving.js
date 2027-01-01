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
 if(served)obstacles.push([0,54,270,420]);
 for(const {tx,ty,r,short} of layout.points){
  const half=short||r%2?30:62;
  obstacles.push([tx-half,tx+half,ty-(r%2&&!short?72:31),ty+12]);
 }
 obstacles.push([70,173,61,137],[250,372,116,237],[368,481,310,367],[66,235,195,311],[390,456,111,205]);
 tables.forEach((g,i)=>{
  if(!g||paid(g)||entering(g))return;
  const {sx,sy,tx,ty}=layout.points[i];
  const candidates=[...(g.party?[[tx,ty-10]]:[]),[sx,sy-88],[tx,ty-86],...(g.party?[[sx,sy-99],[tx,ty+56]]:[]),[sx,sy-90],[tx,ty-104],[sx+90,sy-66],[sx-90,sy-66],[sx+90,sy-32],[sx-90,sy-32],[tx,ty+56],[sx,sy+52]];
  let best,score=Infinity;
  for(let [a,b] of candidates){
   a=Math.max(38,Math.min(474,a));b=Math.max(84,Math.min(693,b));
   const rect=[a-32,a+32,b-30,b+30];
   const cost=(g.party&&a===tx&&b===ty-10?0:obstacles.filter(o=>overlap(o,rect)).length)+10*result.filter(t=>overlap(t.rect,rect)).length;
   if(cost<score){score=cost;best={a,b,rect,i,g}}
   if(!cost)break;
  }
  result.push(best);
 });
 return result;
}
function tapOrder(a,b){
 const ticket=tickets().find(t=>Math.abs(a-t.a)<=32&&Math.abs(b-t.b)<=31);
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
  if(!sitting&&Math.abs(a-x)<40&&b>y-94&&b<y+20)ctx.globalAlpha=.54;
  ctx.shadowColor='#130e08';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
  ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);
  ctx.fillStyle=ready?'#214432':'#211612';ctx.fill();
  ctx.shadowBlur=ctx.shadowOffsetY=0;
  ctx.lineWidth=2;ctx.strokeStyle=ready?'#97e6a1':'#c59654';ctx.stroke();
  dishAt(g.item%3,0,0,42);
  if(g.party||ready){
   ctx.beginPath();ctx.arc(16,12,10,0,7);ctx.fillStyle=ready?'#9ae6b1':'#f0ca85';ctx.fill();
   ctx.strokeStyle='#281a12';ctx.stroke();
   ctx.fillStyle='#24160e';ctx.textAlign='center';ctx.font='bold 14px system-ui';
   ctx.fillText(ready?'✓':'×'+g.party,16,17);
  }
  ctx.restore();
 }
}

// A brass dish and tallow taper, offset from the guest's place setting.
function candle(a,b,strength,time){
 ctx.save();ctx.translate(a,b);ctx.globalAlpha=strength;
 const flicker=.07*Math.sin(time/130)+.04*Math.sin(time/53);
 glow(0,-12,43,.32+flicker);
 contact(0,1,10,3);
 const oval=(x,y,w,h,col)=>{
  ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
 };
 oval(0,0,7,2.4,'#29170d');oval(0,-1,6.5,2,'#b17b3b');
 oval(0,-1,5,1.3,'#58301a');oval(-2,0,2,.5,'#ffde91');
 const wax=ctx.createLinearGradient(-3,0,3,0);
 ['#482914','#bf813e','#fff3bd','#bd7b37','#5d3013'].forEach((col,i)=>wax.addColorStop(i/4,col));
 ctx.fillStyle=wax;ctx.fillRect(-3,-13,6,12);
 oval(0,-13,3,1,'#ffe2a0');oval(1,-11, .6,2,'#fbd08b');
 ctx.fillStyle='#4c2310';ctx.fillRect(-.5,-16,1,4);
 oval(0,-17,1.9,3.8,'#ff9027');oval(flicker*6,-19,1,3+flicker*7,'#ffd064');
 oval(0,-17,1,2.3,'#fffad6');
 ctx.restore();
}
