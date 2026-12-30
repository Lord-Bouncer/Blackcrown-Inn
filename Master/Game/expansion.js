// The upper floor has two separate walkable scenes. Only the chamber owns furniture.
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
  panelRows([['Оплачено',build.paid+' сер.'],['Осталось',remaining()]],'Работа идёт в часы открытой смены. Остаток перенесётся на завтра.');
  const bar=document.createElement('progress');bar.max=workMinutes;bar.value=workMinutes-build.left;
  $('#stats').append(bar);return;
 }
 const reserve=!stock.length&&!tables.some(g=>waiting(g)||cooked(g))?3:0;
 const deficit=quotePrice+reserve-cash;
 popup('Плотник Рудд · II → III','Смета ремонта','','Заказать ремонт',()=>{
  if(build||shift.mode!=='open'||cash<quotePrice+reserve)return;
  build={paid:quotePrice,left:workMinutes,day:shift.day};cash-=quotePrice;
  goal();saveGame();estimate();
 });
 panelRows([['В кошельке',cash+' сер.'],['Крыша и верхний этаж',quotePrice+' сер.','expense'],['Время работы','6 ч смены'],
 ...(cash>=quotePrice?[['После оплаты',(cash-quotePrice)+' сер.']]:[])],
 'Откроются лестница, площадка и комната. Оплата сразу, отменить работы нельзя.'+
 (shift.mode!=='open'?' Заказы принимаю в открытую смену.':deficit>0?' Не хватает '+deficit+' сер.'+(reserve?' Оставь 3 сер. на порцию с рынка.':''):''));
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
 ['Запас порций',stock.length+' / '+capacity()]],
 (active?'Кладовая даёт 6 дополнительных мест.':(pantry?'Поставь оба предмета':'Назначь кладовую и поставь оба предмета')+' для увеличения запаса на 6 порций.')+
 (stock.length>capacity()?' Сначала израсходуй лишние порции.':' Смена назначения бесплатна, вещи останутся на месте.'));
 extraAction(upper===2?'Мебель для комнаты':'Войти в комнату',()=>upper===2?shop():upperTap(256,210));
}
function upperGoal(){
 $('#seat').textContent='Комната';
 const n=tables.filter(g=>waiting(g)||cooked(g)).length;
 $('#goal').textContent=n?'В зале ждут · '+n+' · Спустись':upper===1?(pantry?'Впереди · Кладовая':'Впереди · Комната'):stockroom()?'Ларь · '+stock.length+' / '+capacity():'Коснись пола, чтобы идти';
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
 if(r===2){
  for(let a=-48;a<48;a+=16)ctx.drawImage(works,851,272,66,230,a,-49,16,48);
  for(const b of [-50,-9])ctx.drawImage(works,38,190,636,32,-48,b,96,7);
 }else{
  for(let i=0;i<6;i++)ctx.drawImage(works,854,156,246,96,-16,-124+i*16,32,18);
  ctx.drawImage(works,842,252,282,260,-16,-36,32,36);
  for(const b of [-37,-7])ctx.drawImage(works,38,190,636,32,-16,b,32,6);
 }
 ctx.restore();
}
function drawUpper(now){
 const landing=upper===1;
 ctx.fillStyle='#0c1012';ctx.fillRect(0,0,512,768);
 const tile=(a,b,w,h,l,t,W=w,H=h)=>ctx.drawImage(roomImages[0],a*2,b*2,w*2,h*2,l,t,W,H);
 // Cutaway oak floor and masonry from the original hall, with the same pixel scale.
 ctx.save();ctx.shadowBlur=44;ctx.shadowColor='#000';ctx.fillRect(88,80,336,472);ctx.restore();
 tile(53,8,325,204,94,76);
 tile(127,318,256,256,128,272);
 tile(0,8,55,204,77,76,51,196);
 tile(455,8,57,204,384,76,51,196);
 for(const a of [0,1]){
  const l=a?384:77;
  tile(a?476:0,349,36,255,l,272,51,256);
  tile(12,720,166,28,a?288:77,528,147,25);
 }
 tile(303,713,126,55,212,524,88,49);
 if(landing){
  tile(365,37,105,168,204,111);
  ctx.fillStyle='#1c110b';ctx.fillRect(221,118,71,151);
  for(let a=0;a<7;a++)tile(68,408,119,20,222+a*10,120,9,147);
  for(const b of [138,238])tile(44,14,92,16,220,b,73,14);
  ctx.strokeStyle='#c29251';ctx.lineWidth=3;ctx.beginPath();ctx.arc(279,197,5,0,7);ctx.stroke();
  prop(5,146,209,48);prop(5,316,209,48);
 }else tile(218,38,50,150,232,111);
 for(const a of [164,317]){
  prop(6,a,136,32);glow(a+19,167,76,.43+.025*Math.sin(now/147));
 }
 drawPath();
 const layers=[[y,drawHero]];
 if(!landing)addFurniture(layers);
 layers.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
 shadeScene();
 if(plan)return placeMarkers();
 if(hints){
  ctx.fillStyle='#ffe2a5';ctx.textAlign='center';ctx.font='20px Georgia';
  ctx.fillText(landing?'↓  Первый зал':'↓  Площадка',256,610);
  if(landing)ctx.fillText('◆',256,166);
 }
}
