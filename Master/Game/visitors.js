const courier=loadImage('../Art/Hall/Courier.png');
const fisher=loadImage('../Art/Hall/Fisher.png');
// The route follows the clear aisle below the table. The return trip reverses it.
const visitorWalk=loadImage('../Art/Hall/Guest-sheet.png');
const visitorSeat=loadImage('../Art/Hall/Guest-seat.png');
const bartender=loadImage('../Art/Hall/Brom-sheet.png');
const aisles=[
 [[364,716],[364,572],[120,572],[120,536]],
 [[364,716],[364,708],[120,708],[120,692]],
 [[364,716],[364,592],[370,592],[370,568]]
];
const travel=3200,settle=220,pour=1750;
function entering(g,now=Date.now()){return !!g&&!paid(g)&&now<g.arrivedAt}
function leaving(g,now=Date.now()){return paid(g)&&now>=g.departure-travel-settle}
function drawBartender(now){
 const elapsed=now-bar.start;
 const time=now%22600;
 const pouring=atBar(now)&&elapsed<3500+1400*barSeats();
 const arrival=tables.some(g=>g&&!paid(g)&&now>=g.arrivedAt&&now<g.arrivedAt+pour);
 let a=pouring?barX(Math.min(barSeats()-1,Math.max(0,(elapsed-3400)/1400))):151;
 // His pouring hand extends to the right of his body, just inside the counter return.
 if(pouring)a=Math.max(met()?131:84,Math.min(190,a-17));
 let pose=pouring?(elapsed<1300?2:elapsed<3300?3:-1):arrival?-1:
  time<4200?0:time<7000?1:time<9700?2:time<12500?3:time<17800?4:tables.some(Boolean)?5:0;
 if(pose===-1){ctx.drawImage(bartender,812,120,670,836,a-29,205,58,72);return}
 const phase=now/380;
 if(pose===1)a+=11*Math.sin(phase);
 const w=pose===3||pose===5?61:56;
 const h=pose===4?54:62;
 const b=pose===2?254:pose===4?269:273;
 ctx.drawImage(workAtlas,pose%3*512,Math.floor(pose/3)*512,512,512,
  Math.round(a-w/2),Math.round(b-h+Math.sin(phase)*(pose===0?2:1)),w,h);
}
function walkPosition(elapsed,reverse,i,aisle=aisles[i]){
 const path=reverse?[...aisle].reverse():aisle;
 const length=path.slice(1).reduce((sum,[a,b],k)=>sum+Math.hypot(a-path[k][0],b-path[k][1]),0);
 let distance=Math.min(1,Math.max(0,elapsed/travel))*length;
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],dx=path[i][0]-a,dy=path[i][1]-b;
  const segment=Math.hypot(dx,dy);
  if(distance<=segment||i===path.length-1){
   return {left:a+dx*distance/segment, bottom:b+dy*distance/segment,
    row:dy>0?0:dy<0?3:dx<0?1:2};
  }
  distance-=segment;
 }
}
function drawWalkingGuest(pos,elapsed,kind){
 const {left,bottom,row}=pos;
 const frame=Math.floor(elapsed/110)%4;
 ctx.save();
 ctx.globalAlpha=Math.min(1,Math.max(0,(730-bottom)/50+Math.abs(left-364)/48));
 ctx.fillStyle='#100c0988';
 ctx.beginPath();ctx.ellipse(left,bottom-1,16,5,0,0,Math.PI*2);ctx.fill();
 if(kind>=3)localSprite(kind,[0,1,1,2][row],frame,left,bottom,row===2);
 else if(kind){
  const base=[280,550,822,1092][row];
  ctx.drawImage(kind===1?courier:fisher,51+frame*275,base-268,192,270,Math.round(left)-27,Math.round(bottom)-76,54,76);
 }else
 ctx.drawImage(visitorWalk,Math.round(frame*313.5),Math.round(row*313.5),313,313,
  Math.round(left)-42,Math.round(bottom)-79,84,84);
 ctx.restore();
}
function addVisitor(layers,now,g,i){
 const reverse=leaving(g,now);
 const elapsed=reverse?now-g.departure+travel:now-g.arrivedAt+travel+settle;
 if(reverse?elapsed>=0:elapsed<travel){
  const pos=walkPosition(elapsed,reverse,i);
  // Check both sides. A wall on the preferred side must not push the guest through a table.
  if(!sitting)passHero(pos,i);
  layers.push([pos.bottom,()=>drawWalkingGuest(pos,elapsed,g.kind)]);
 }else{
  const offset=reverse?1+elapsed/settle:1-(now-g.arrivedAt+settle)/settle;
  seatLayer(layers,i,g.kind,22*Math.max(0,Math.min(1,offset))**2,paid(g)&&!reverse&&now%2300<950);
 }
}

function passHero(pos,i){
 const vertical=pos.row===0||pos.row===3;
 const proximity=Math.max(0,1-Math.hypot(pos.left-x,pos.bottom-y)/58);
 if(!proximity)return;
 const side=vertical?1:i?-1:1;
 let best=(pos.left-x)**2+(pos.bottom-y)**2,choice=null;
 for(const direction of [side,-side]){
  for(let n=1;n<=10;n++){
   const shift=direction*n*proximity*(vertical?3.8:3);
   const a=pos.left+(vertical?shift:0),b=pos.bottom+(vertical?0:shift);
   if(!hallWalk(a,b))break;
   const d=(a-x)**2+(b-y)**2;
   if(d>best){best=d;choice=[a,b]}
  }
 }
 if(choice)[pos.left,pos.bottom]=choice;
}
