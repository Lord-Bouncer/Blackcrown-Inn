// Floor coordinates use the same 512 × 768 logical units as the courtyard.
const roomImages = ['../Art/Hall/H01.png','../Art/Hall/A01.png','../Art/Hall/A02.png',
 '../Art/Hall/A03.png','../Art/Hall/A04.png','../Art/Hall/A05.png','../Art/Hall/A06.png',
 '../Art/Hall/A07.png','../Art/Hall/hero-seat.png','../Art/Hall/Fireplace.png'].map(loadImage);
let inside=false, sitting=false, seatTime=0;

const stools=[0,7,9,12,14],desks=[5,8,10,13,15];
const hallSpots=[
 // title, tap centre, approach, tap radii
 ['Табурет',119,504,120,536,26,34],
 ['Выход',362,733,364,716,67,35],
 ['Бром',150,262,152,348,90,64],
 ['Очаг',312,190,312,268,60,65],
 ['Ларь',427,336,424,388,54,34],
 ['Стол',207,495,304,496,65,35],
 ['Лестница',420,151,420,236,42,71],
 ['Табурет II',119,660,120,692,26,34],
 ['Стол II',207,651,304,652,65,35],
 ['Табурет III',370,536,316,568,24,34],
 ['Стол III',431,520,316,528,40,36]
];
function hallWalk(a,b){
 return a>=46&&a<=466&&b>=222&&b<=716&&!layout.mask[Math.round(b/4)*128+Math.round(a/4)];
}
function changeScene(toHall){
 if(toHall&&task!==5)return;
 upper=0;inKitchen=false;inside=toHall;
 sitting=false;
 path=[];dest=null;
 x=inside?364:spots[4][3];y=inside?680:492;face=inside?1:0;
 $('main').classList.toggle('inside',inside);
 $('#title').textContent=inside?'Первый зал':titles[level];
 $('#back').textContent=inside?'Назад в зал':'Назад во двор';
 goal();saveGame();
}
function sit(value,index=0){
 if(!value&&sitting){
  const spot=hallSpots[desks[chair]];
  x=spot[3];y=spot[4];
 }
 chair=index;
 sitting=value;
 seatTime=performance.now();face=3;
 goal();saveGame();
}
function goHall(i,a,b,orderGuest){
 if(sitting){
  const previous=chair;
  sit(false);
  if(i===stools[previous])return;
 }
 const k=stools.indexOf(i);
 if(k>=0&&tables[k])i=desks[k];
 const [u,v]=i===2&&atBar()?layout.approach(244,396).at(-1):i>=0?hallSpots[i].slice(3,5):[a,b];
 path=route(u,v);
 dest={i,u,v,orderGuest};
}
function hallAction(i,orderGuest){
 face=1;
 const k=Math.max(stools.indexOf(i),desks.indexOf(i));
 if(k>=0){
  if(desks.includes(i)||tables[k])return serve(k);
  return sit(true,k);
 }
 if(i===6)return renovated()?enterFloor(1):estimate();
 if(i===2&&served){
  bromTalk();
  return;
 }
 if(i===11)return openSideDoor(orderGuest);
 if(i===3&&kitchenOpen)return popup('Первый зал','Камин','Котёл теперь на кухне. Вход слева от стойки.','На кухню',()=>kitchenDoor(tables.find(waiting)));
 if(i===3)return cook(orderGuest);
 if(i===4)return supplies();
 if(i===1)return changeScene(false);
 const lines={
  2:served?'— А помнишь, как тут гулял сквозняк? Выбирай напитки в ларе. Я налью каждому, как только сядет.':'— За напитки отвечаю я. Купи овощи и эль в ларе у правой стены. Я впущу гостя, как только всё будет готово.',
  6:'Ступени прогнили. Сначала придётся починить верхний этаж.'
 };
 popup('Первый зал',hallSpots[i][0],lines[i],'Вернуться',null,i===2?1:-1);
}
$('#seat').onclick=()=>inKitchen?kitchenGo(tables.some(waiting)?1:tables.some(cooked)?3:4):upper?roomPanel():sitting?sit(false):goHall(stools[targetTable()]);
$('#leave').onclick=()=>inKitchen?kitchenGo(0):upper?upperTap(256,548):goHall(1);
function marks(){
 const points=[[6,420,102],[2,210,284],[3,312,157],[4,426,300],[1,364,741]];
 if(!sitting)layout.points.forEach(({sx,sy},i)=>{if(!tables[i])points.push([stools[i],sx,sy-31])});
 return points;
}
function hallTarget(a,b,hit){
 if(a>=40&&a<=231&&b>=248&&b<313)return 2;
 if(atBar()&&a>69&&a<236&&b>277&&b<367)return 2;
 for(const [i,g] of tables.entries())if(g?.party&&partySeats(i).some(([u,v])=>Math.abs(a-u)<24&&b>v-58&&b<v+20))return desks[i];
 if(hints){
  const marker=marks().find(([,u,v])=>Math.hypot(a-u,b-v)<24);
  if(marker)return marker[0];
 }
 for(const [i,{sx,sy}] of layout.points.entries()){
  if(tables[i]&&Math.abs(a-sx)<=39&&b>=sy-112&&b<=sy+26)return stools[i];
 }
 for(let i=0;i<tables.length;i++)for(const id of [stools[i],desks[i]])if(hit(hallSpots[id]))return id;
 return hallSpots.findIndex((spot,i)=>i<7&&hit(spot));
}
function glow(a,b,r,alpha){
 const g=ctx.createRadialGradient(a,b,0,a,b,r);
 g.addColorStop(0,'rgba(255,157,48,'+alpha+')');g.addColorStop(1,'rgba(255,114,15,0)');
 ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r);
}
// Pre-render scaled props and their shadows once, at the same 2x resolution as the map.
const props=new Map();
function prop(id,left,top,width){
 const key=id*1024+width;
 let sprite=props.get(key);
 if(!sprite){
  const img=roomImages[id],h=img.height*width/img.width;
  sprite=document.createElement('canvas');
  sprite.width=2*width+64;sprite.height=Math.ceil(2*h)+64;
  const c=sprite.getContext('2d');
  c.shadowColor='#13090299';c.shadowBlur=9;c.shadowOffsetY=6;
  c.drawImage(img,32,32,2*width,2*h);
  props.set(key,sprite);
 }
 ctx.drawImage(sprite,left-16,top-16,sprite.width/2,sprite.height/2);
}
function drawHall(now){
 ctx.drawImage(roomBackground(),0,0,512,768);
 drawRepairs(now);floorTextiles();drawBackBar(now);drawBoard();
 if(served){drawKitchenDoor();potSign()}
 prop(kitchenOpen?9:3,253,118,120);
 mantel(now);kitchenLife(now);
 glow(312,218,101,.27+.025*Math.sin(now/113));
 drawPath();
 // Sort by the contact point on the floor, independently of sprite height.
 const time=Date.now();
 const layers=[
  [282,()=>drawBartender(time)],
  [321,()=>drawCounter(now)],
  [362,()=>prop(4,373,311,105)],
 ];
 addFurniture(layers);decorate(layers,now);drawElf(layers,now);
 tableService(layers,time,now);
 barGuests(layers,time);
 tables.forEach((g,i)=>{if(g?.party)addParty(layers,g,i,time)});
 tables.forEach((g,i)=>{if(g)addVisitor(layers,time,g,i)});
 if(sitting){
  const progress=Math.max(0,Math.min(1,(now-seatTime)/190));
  seatLayer(layers,chair,-1,22*(1-progress)**2);
 }
 else layers.push([y,()=>{drawHero();drawTray()}]);
 layers.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
 shadeScene();
 if(sample)return;
 if(plan)return placeMarkers();
 drawOrder();
 if(arranging)return designCursor();
 if(hints){
  ctx.fillStyle='#ffda91';ctx.strokeStyle='#332215';ctx.lineWidth=2;
  for(const [id,a,b] of marks()){
   if(id===2&&atBar())continue;
   const hot=(!tables.some(cooked)&&tables.some(waiting)&&a===312&&!kitchenOpen)||(!tables.some(Boolean)&&a===426);
   ctx.fillStyle=hot?'#ffcc52':'#fff0c8';
   ctx.beginPath();ctx.moveTo(a,b-6);ctx.lineTo(a+5,b);ctx.lineTo(a,b+6);ctx.lineTo(a-5,b);ctx.closePath();ctx.fill();ctx.stroke();
  }
 }
}
