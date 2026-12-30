// Floor coordinates use the same 512 × 768 logical units as the courtyard.
const roomImages = ['../Art/Hall/H01.png','../Art/Hall/A01.png','../Art/Hall/A02.png',
 '../Art/Hall/A03.png','../Art/Hall/A04.png','../Art/Hall/A05.png','../Art/Hall/A06.png',
 '../Art/Hall/A07.png','../Art/Hall/hero-seat.png'].map(loadImage);
let inside=false, sitting=false, seatTime=0;
const hallSpots=[
 // title, tap centre, approach, tap radii
 ['Табурет',119,504,120,536,26,34],
 ['Выход',362,733,364,716,67,35],
 ['Бром',150,262,152,348,90,64],
 ['Очаг',312,190,312,268,60,65],
 ['Ларь',427,336,424,388,54,34],
 ['Стол',207,495,212,552,65,35],
 ['Лестница',420,151,420,236,42,71]
];
const solids=[
 [54,248,260,329], [110,187,209,276], [240,382,190,249],
 [362,485,321,371], [87,284,481,531]
];
function hallWalk(a,b){
 return a>=46&&a<=466&&b>=222&&b<=716&&!solids.some(([l,r,t,d])=>a>=l&&a<=r&&b>=t&&b<=d);
}
function changeScene(toHall){
 if(toHall&&task!==5)return;
 inside=toHall;
 sitting=false;
 path=[];dest=null;
 x=inside?364:spots[4][3];y=inside?680:492;face=inside?1:0;
 $('main').classList.toggle('inside',inside);
 $('#title').textContent=inside?'Первый зал':titles[level];
 $('#back').textContent=inside?'Назад в зал':'Назад во двор';
 goal();saveGame();
}
function sit(value){
 sitting=value;
 seatTime=performance.now();face=3;
 goal();saveGame();
}
function goHall(i,a,b){
 if(sitting){
  sit(false);
  if(i===0)return;
 }
 if(i===0&&order!=='empty')i=5;
 const [u,v]=i>=0?hallSpots[i].slice(3,5):[a,b];
 path=route(u,v);
 dest={i,u,v};
}
function hallAction(i){
 face=1;
 if((i===0||i===5)&&order!=='empty')return serve();
 if(i===0)return sit(true);
 if(i===3)return cook();
 if(i===4)return supplies();
 if(i===1)return changeScene(false);
 const lines={
  2:served?'— А помнишь, как тут гулял сквозняк? Выбирай напитки в ларе. Я налью каждому, как только сядет.':'— За напитки отвечаю я. Купи овощи и эль в ларе у правой стены. Я впущу гостя, как только всё будет готово.',
  5:'Для гостя есть свободное место. Загляни в ларь у правой стены.',
  6:'Ступени прогнили. Сначала придётся починить верхний этаж.'
 };
 popup('Первый зал',hallSpots[i][0],lines[i],'Вернуться',null,i===2?1:-1);
}
$('#seat').onclick=()=>goHall(0);
$('#leave').onclick=()=>goHall(1);
function marks(){
 const points=[[2,150,196],[3,312,105],[4,426,300],[1,364,741]];
 if(!sitting&&order==='empty')points.push([0,119,465]);
 return points;
}
function hallTarget(a,b,hit){
 if(hints){
  const marker=marks().find(([,u,v])=>Math.hypot(a-u,b-v)<24);
  if(marker)return marker[0];
 }
 if(order!=='empty'&&a>=88&&a<=152&&b>=380&&b<=526)return 0;
 return hallSpots.findIndex(hit);
}
function glow(a,b,r,alpha){
 const g=ctx.createRadialGradient(a,b,0,a,b,r);
 g.addColorStop(0,'rgba(255,157,48,'+alpha+')');g.addColorStop(1,'rgba(255,114,15,0)');
 ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r);
}
function prop(id,left,top,width){
 const img=roomImages[id];
 ctx.save();ctx.shadowColor='#13090299';ctx.shadowBlur=9;ctx.shadowOffsetY=6;
 ctx.drawImage(img,left,top,width,img.height*width/img.width);ctx.restore();
}
function drawHall(now){
 ctx.drawImage(roomImages[0],0,0,512,768);
 prop(5,74,128,106);
 prop(6,174,90,32);
 glow(193,114,89,.35);
 prop(3,253,118,120);
 glow(312,218,101,.27+.025*Math.sin(now/113));
 drawPath();
 // Sort by the contact point on the floor, independently of sprite height.
 const time=Date.now();
 const layers=[
  [282,()=>drawBartender(time)],
  [321,()=>prop(1,63,254,178)],
  [362,()=>prop(4,373,311,105)],
  [520,()=>prop(7,101,481,38)],
  [522,()=>prop(2,142,467,132)]
 ];
 addVisitor(layers,time);
 if(sitting){
  const progress=Math.max(0,Math.min(1,(now-seatTime)/190));
  const top=437+22*(1-progress)**2;
  layers.push([521,()=>ctx.drawImage(roomImages[8],338,148,521,991,101,top,39,75)]);
 }
 else layers.push([y,drawHero]);
 layers.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
 drawOrder();
 if(hints){
  ctx.fillStyle='#ffda91';ctx.strokeStyle='#332215';ctx.lineWidth=2;
  for(const [,a,b] of marks()){
   const hot=(order==='waiting'&&!entering()&&a===312)||(order==='empty'&&a===426);
   ctx.fillStyle=hot?'#ffcc52':'#fff0c8';
   ctx.beginPath();ctx.moveTo(a,b-6);ctx.lineTo(a+5,b);ctx.lineTo(a,b+6);ctx.lineTo(a-5,b);ctx.closePath();ctx.fill();ctx.stroke();
  }
 }
}
