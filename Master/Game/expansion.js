// The upper floor has two separate walkable scenes. Only the chamber owns furniture.
const detailsArt=loadImage('../Art/Hall/Details.png');
const works=loadImage('../Art/Hall/Works.png');
const quotePrice=24,workMinutes=360;
let upper=0,pantry=false,build=null;
const renovated=()=>build?.left===0;
const repairToday=()=>build?.day===shift.day?build.paid:0;
const remaining=()=>Math.floor(Math.ceil(build.left)/60)+' ч '+Math.ceil(build.left)%60+' мин';
const upperName=()=>upper===1?'Площадка':pantry?'Кладовая':'Свободная комната';
const stocked=id=>furniture.some(p=>p.room&&p.id===id&&p.u!==null);
const stockroom=()=>pantry&&stocked(6)&&stocked(7);
function validExpansion(d){
 const b=d.build;
 if(![0,1,2].includes(d.upper)||typeof d.pantry!=='boolean'||!Array.isArray(d.furniture))return false;
 if(b!==null&&(!b||d.task!==5||!d.served||!Number.isSafeInteger(b.paid)||b.paid<=0||
  !Number.isInteger(b.day)||b.day<1||b.day>d.shift?.day||!Number.isFinite(b.left)||b.left<0||b.left>workMinutes))return false;
 if(d.upper&&(!d.inside||d.sitting))return false;
 return b?.left===0||(!d.upper&&!d.pantry&&!d.furniture.some(p=>p?.room||p?.id>=6)&&d.stock?.length<=18);
}
function advanceWorks(minutes){
 if(!build||renovated())return;
 build.left=Math.max(0,build.left-minutes);
 if(build.left<1e-6){
  build.left=0;level=2;goal();saveGame();
  $('#goal').textContent='III · Верхний этаж открыт';
 }
}
function estimate(){
 if(!served)return popup('Плотник Рудд','Лестница закрыта','Сначала обслужи первого гостя. Потом обсудим ремонт.');
 if(build){
  popup('Плотник Рудд','Ремонт этажа','','Закрыть');
  panelRows([['Оплачено',build.paid+' сер.'],['Осталось',remaining()],['Сейчас',['Замена половиц','Стены и окна','Лестница','Готово'][repairStage()]]],'Работа идёт в часы открытой смены. Остаток перенесётся на завтра.');
  const bar=document.createElement('progress');bar.max=workMinutes;bar.value=workMinutes-build.left;
  $('#stats').append(bar);return;
 }
 const reserve=!available()&&!tables.some(g=>waiting(g)||cooked(g))?Math.max(3,reserveSilver()):0;
 const deficit=quotePrice+reserve-cash;
 popup('Плотник Рудд · II → III','Смета ремонта','','Заказать ремонт',()=>{
  if(build||shift.mode!=='open'||cash<quotePrice+reserve)return;
  build={paid:quotePrice,left:workMinutes,day:shift.day};cash-=quotePrice;
  goal();saveGame();estimate();
 });
 panelRows([['В кошельке',cash+' сер.'],['Зал и верхний этаж',quotePrice+' сер.','expense'],['Время работы','6 ч смены'],
 ...(cash>=quotePrice?[['После оплаты',(cash-quotePrice)+' сер.']]:[])],
 'Через 2 ч заменю половицы, через 4 ч починю стены и окна. Через 6 ч открою лестницу и комнату. Оплата сразу, отмены нет.'+
 (shift.mode!=='open'?' Заказы принимаю в открытую смену.':deficit>0?' Не хватает '+deficit+' сер.'+(reserve?' Оставь '+reserve+' сер. на продукты.':''):''));
 $('#ok').disabled=deficit>0||shift.mode!=='open';
 $('#back').textContent='Отмена';
}
function roomPanel(){
 const active=stockroom();
 popup('Второй этаж · 8 × 8',pantry?'Кладовая':'Свободная комната','',pantry?'Снять назначение':'Назначить кладовой',()=>{
  pantry=!pantry;goal();saveGame();roomPanel();
 });
 panelRows([['Стеллаж припасов',stocked(6)?'Установлен':'Нужен',stocked(6)?'profit':'expense'],
 ['Малый ящик',stocked(7)?'Установлен':'Нужен',stocked(7)?'profit':'expense'],
 ['Запас порций',available()+' / '+capacity()]],
 (active?'Кладовая даёт 6 дополнительных мест.':(pantry?'Поставь оба предмета':'Назначь кладовую и поставь оба предмета')+' для увеличения запаса на 6 порций.')+
 (shelves()+stock.length>capacity()?' Сначала израсходуй лишние порции.':' Смена назначения бесплатна, вещи останутся на месте.'));
 extraAction(upper===2?'Мебель для комнаты':'Войти в комнату',()=>upper===2?shop():upperTap(256,210));
}
function upperGoal(){
 $('#seat').textContent='Комната';
 const n=tables.filter(g=>waiting(g)||cooked(g)).length;
 const tray=tables.findIndex(cooked);
 $('#goal').textContent=tray>=0?'На подносе · Стол '+(tray+1)+' · Вниз':n?'В зале ждут · '+n+' · Спустись':upper===1?(pantry?'Впереди · Кладовая':'Впереди · Комната'):stockroom()?'Ларь · '+available()+' / '+capacity():'Коснись пола, чтобы идти';
}
function enterFloor(next,loading=false){
 const prev=upper;upper=next;
 path=[];dest=null;sitting=false;
 [x,y,face]=!upper?[420,236,0]:prev===2?[256,300,0]:[256,500,1];
 goal();if(!loading)saveGame();
}
function upperTap(a,b){
 const door=upper===1&&Math.abs(a-256)<55&&b<279;
 const exit=Math.abs(a-256)<56&&b>=519;
 const [u,v]=door?[256,300]:exit?[256,512]:[a,b];
 path=route(u,v);dest={u,v,i:door?1:exit?0:-1};
}
function upperAction(i){enterFloor(i?2:upper-1)}
const entryZone=[224,288,464,528];
const upperBounds=([l,r,t,b])=>l>=128&&r<=384&&t>=272&&b<=528;
function upstairsWalk(a,b){
 return a>=144&&a<=368&&b>=280&&b<=520&&(upper===1||!furniture.some(p=>p.room&&p.u!==null&&overlap(box(p),[a-13,a+13,b-7,b+7])));
}
function chamberCheck(items,hero){
 const pieces=items.filter(p=>p.room&&p.u!==null),rects=pieces.map(box);
 for(const [i,q] of rects.entries()){
  if(!fitsFloor(pieces[i]))return 'За границей пола';
  if(overlap(entryZone,q))return 'Освободи вход';
  if(rects.slice(0,i).some(other=>overlap(q,other)))return 'Место занято';
 }
 const seen=new Set(),queue=[[256,500]];
 for(let k=0;k<queue.length;k++){
  const [a,b]=queue[k];
  for(const [u,v] of [[a-4,b],[a+4,b],[a,b-4],[a,b+4]]){
   const key=u+512*v;
   if(u<144||u>368||v<280||v>520||seen.has(key)||rects.some(q=>overlap(q,[u-13,u+13,v-7,v+7])))continue;
   seen.add(key);queue.push([u,v]);
  }
 }
 if(hero&&!seen.has(Math.round(hero[0]/4)*4+512*Math.round(hero[1]/4)*4))return 'Оставь место герою';
 for(const [i,p] of pieces.entries()){
  if(p.id<6)continue;
  const [l,r,t,b]=rects[i];
  if(!queue.some(([a,y])=>[y>b&&y<=b+16&&a>=l&&a<=r,a<l&&a>=l-24&&y>=t&&y<=b,
    y<t&&y>=t-16&&a>=l&&a<=r,a>r&&a<=r+24&&y>=t&&y<=b].some((ok,j)=>ok&&(p.id===7||j===p.r))))return 'Оставь подход к припасам';
 }
 return '';
}
function drawRepairs(now){
 if(!build)return;
 if(renovated()){
  for(let n=0;n<6;n++)ctx.drawImage(roomImages[0],774,190,126,26,387,123+n*13,63,13);
  glow(420,122,56,.19);
 }else{
  ctx.drawImage(works,704,650,447,569,409,132+Math.sin(now/220),54,69);
  ctx.drawImage(works,71,650,433,570,370,148+Math.sin(now/150),53,70);
 }
}
function drawStorage(p){
 const {id,u,v,r}=p;
 if(id===7||!r)return paintPiece(ctx,id,u,v,id===7?32:96);
 // In profile the far side is higher on the floor plane.
 ctx.save();ctx.translate(u,v);
 if(r===3)ctx.scale(-1,1);
 if(r===2)ctx.drawImage(detailsArt,480,733,755,456,-48,-58,96,58);
 else ctx.drawImage(detailsArt,155,640,198,590,-16,-100,32,100);
 ctx.restore();
}
function landingRug(){
 ctx.save();
 ctx.shadowColor='#08050499';ctx.shadowBlur=6;
 ctx.fillStyle='#522529';ctx.fillRect(207,274,98,222);
 ctx.shadowBlur=0;ctx.fillStyle='#ab7749';
 for(let i=0;i<31;i++)ctx.fillRect(210+3*i,496,1,3+i%3);
 ctx.strokeStyle='#a67446';ctx.lineWidth=2;ctx.strokeRect(211,278,90,214);
 ctx.strokeStyle='#c891555e';ctx.strokeRect(217,285,78,200);
 for(let i=0;i<13;i++){
  for(const a of [214,298])ctx.fillRect(a-1,286+16*i,2,3);
  ctx.fillStyle=i%2?'#e7b08c08':'#24101112';ctx.fillRect(208,280+i*16,96,7);
 }
 for(const v of [322,385,448]){
  ctx.save();ctx.translate(256,v);ctx.rotate(Math.PI/4);
  ctx.strokeRect(-18,-18,36,36);ctx.strokeRect(-13,-13,26,26);ctx.restore();
 }
 ctx.restore();
}
function drawUpper(now){
 const landing=upper===1;
 ctx.save();
 const bg=ctx.createRadialGradient(256,308,130,256,308,410);
 bg.addColorStop(0,'#2d2420');bg.addColorStop(1,'#080d12');ctx.fillStyle=bg;ctx.fillRect(0,0,512,768);
 const tile=(a,b,w,h,l,t,W=w,H=h)=>ctx.drawImage(roomImages[0],a*2,b*2,w*2,h*2,l,t,W,H);
 // Cutaway oak floor and masonry from the original hall, with the same pixel scale.
 ctx.save();ctx.shadowBlur=44;ctx.shadowColor='#000';ctx.fillRect(88,80,336,472);ctx.restore();
 tile(53,8,325,196,94,76);
 tile(225,40,130,156,208,112,94,157);
 tile(127,318,256,256,128,272);
 tile(0,8,55,204,77,76,51,196);
 tile(455,8,57,204,384,76,51,196);
 for(const a of [0,1]){
  const l=a?384:77;
  tile(a?476:0,349,36,255,l,272,51,256);
  tile(12,720,166,28,a?288:77,528,147,25);
 }
 tile(303,713,126,55,212,524,88,49);
 ctx.save();ctx.shadowColor='#100804cc';ctx.shadowBlur=9;
 if(landing){
  landingRug();
  ctx.drawImage(detailsArt,97,0,435,605,211,146,90,126);
  glow(256,186,52,.16);
 }else ctx.drawImage(detailsArt,700,17,478,594,219,129,74,92);
 ctx.restore();
 for(const a of [164,317]){
  prop(6,a,136,32);glow(a+19,167,76,.43+.025*Math.sin(now/147));
 }
 drawPath();
 const layers=[[y,drawHero]];
 if(!landing)addFurniture(layers);
 layers.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
 drawTray();shadeScene();ctx.restore();
 if(plan)return placeMarkers();
 if(hints){
  ctx.save();ctx.fillStyle='#ffe2a5';ctx.textAlign='center';ctx.font='20px Georgia';
  ctx.fillText(landing?'↓  Первый зал':'↓  Площадка',256,610);
  if(landing)ctx.fillText('◆',256,138);
  ctx.restore();
 }
}
