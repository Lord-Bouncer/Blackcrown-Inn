const courier=loadImage('../Art/Hall/Courier.png');
function isCourier(){return (served-(order==='eating'?1:0))%2===1}
// The route follows the clear aisle below the table. The return trip reverses it.
const visitorWalk=loadImage('../Art/Hall/Guest-sheet.png');
const visitorSeat=loadImage('../Art/Hall/Guest-seat.png');
const bartender=loadImage('../Art/Hall/Brom-sheet.png');
const aisle=[[364,716],[364,580],[120,580],[120,536]];
const travel=3200, settle=220, pour=1750;
let arrivedAt=0;
function entering(now=Date.now()){
 return (order==='waiting'||order==='cooked')&&now<arrivedAt;
}
function leaving(now=Date.now()){
 return order==='eating'&&now>=departure-travel-settle;
}
function drawBartender(now){
 const offering=now>=arrivedAt&&now<arrivedAt+pour&&arrivedAt>0&&(order==='waiting'||order==='cooked');
 // Same anchor on the belt in both poses. Counter covers the lower body.
 ctx.drawImage(bartender,offering?812:76,120,670,836,122,209,58,72);
}
function walkPosition(elapsed,reverse){
 const path=reverse?[...aisle].reverse():aisle;
 const length=424;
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
function drawWalkingGuest(pos,elapsed){
 const {left,bottom,row}=pos;
 const frame=Math.floor(elapsed/110)%4;
 ctx.save();
 ctx.globalAlpha=Math.min(1,Math.max(0,(730-bottom)/50));
 ctx.fillStyle='#100c0988';
 ctx.beginPath();ctx.ellipse(left,bottom-1,16,5,0,0,Math.PI*2);ctx.fill();
 if(isCourier()){
  const base=[280,550,822,1092][row];
  ctx.drawImage(courier,51+frame*275,base-268,192,270,Math.round(left)-27,Math.round(bottom)-76,54,76);
 }else
 ctx.drawImage(visitorWalk,Math.round(frame*313.5),Math.round(row*313.5),313,313,
  Math.round(left)-42,Math.round(bottom)-79,84,84);
 ctx.restore();
}
function addVisitor(layers,now){
 if(order==='empty')return;
 const reverse=leaving(now);
 const elapsed=reverse?now-departure+travel:now-arrivedAt+travel+settle;
 if(reverse?elapsed>=0:elapsed<travel){
  const pos=walkPosition(elapsed,reverse);
  layers.push([pos.bottom,()=>drawWalkingGuest(pos,elapsed)]);
 }else{
  const offset=reverse?1+elapsed/settle:1-(now-arrivedAt+settle)/settle;
  const top=437+22*Math.max(0,Math.min(1,offset))**2;
  layers.push([521,()=>isCourier()?ctx.drawImage(courier,66,1110,166,280,97,top-5,46,80):ctx.drawImage(visitorSeat,338,148,521,991,101,top,39,75)]);
 }
}
