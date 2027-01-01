// Floor fixtures use 32px cells. Protect the two service aisles and all approach points.
const furnishings=loadImage('../Art/Hall/Bar-T1.png');
const catalog=[
 {name:'Шкаф для кружек',cost:9,crop:[83,42,486,590]},
 {name:'Разливная бочка',cost:7,crop:[733,73,407,553]},
 {name:'Тумба для блюд',cost:6,crop:[38,750,570,442]},
 {name:"Стол с табуретом · III",cost:12,crop:[685,695,510,490]}
];
// 4 and 5 are the permanent table identities, never products.
catalog[6]={name:'Стеллаж припасов',cost:6,crop:[10,120,700,400]};
catalog[7]={name:'Малый ящик',cost:3,crop:[818,130,350,390]};
catalog[8]={...catalog[3],name:'Малый стол · IV'};
catalog[9]={...catalog[3],name:'Малый стол · V'};
const isTable=id=>id>=3&&id<=5||id===8||id===9;
const sameRoom=p=>!!p.room===(upper===2);
function canAdd(id,list){
 return list.length<18||[3,6,7,8,9].includes(id)&&!list.some(p=>p.id===id);
}
let furniture=[],plan=null;
function furnishingCost(items){
 return items.reduce((sum,p)=>sum+catalog[p.id].cost,0);
}
function validFurniture(d){
 if(!Array.isArray(d.furniture)||d.furniture.length>23||(d.task<5&&d.furniture.length))return false;
 let gap=false;
 for(const id of [3,8,9]){
  const pieces=d.furniture.filter(p=>p?.id===id);
  if(pieces.length>1)return false;
  if(!pieces.length||pieces[0].u===null)gap=true;
  else if(gap)return false;
 }
 if(typeof d.snapGrid!=='boolean'||!Array.isArray(d.starters)||d.starters.length!==2)return false;
 const pieces=[...d.starters,...d.furniture];
 return pieces.every((p,i)=>p&&(i<2?p.id===4+i:[0,1,2,3,6,7,8,9].includes(p.id))&&(!p.room||p.room===true&&!isTable(p.id)&&p.u!==null)&&[0,1,2,3].includes(p.r)&&
  (i>=2&&p.u===null&&p.v===null||Number.isInteger(p.u)&&Number.isInteger(p.v)))&&!solve(pieces).error&&!chamberCheck(pieces)&&
  d.furniture.every((p,i)=>i<18||canAdd(p.id,d.furniture.slice(0,i)));
}
function paintPiece(c,id,u,v,width){
 if(smallTable(id))id=3;
 const crop=catalog[id].crop,h=Math.round(width*crop[3]/crop[2]);
 c.drawImage(id>=6?works:furnishings,...crop,u-width/2,v-h,width,h);
}
function shop(owned=false){
 if(!inside||plan)return;
 popup('Кошелёк · '+cash+' сер.',owned?'Моя мебель':upper?'Мебель для комнаты':'Мебель для зала',
  owned?'Выбери предмет для перестановки.':'Выбери предмет для примерки.',
  owned?'В магазин':'Моя мебель · '+(furniture.length+2),()=>shop(!owned));
 if(!owned&&!upper){
  $('#ok').before(extraAction('Украшения и скамьи',()=>decorShop()));
  if(renovated())extraAction('Расстановка вдоль стен',wallLayout);
 }
 if(!owned&&!upper)extraAction('Отделка пола и стен',startSample);
 const list=document.createElement('div');list.className='extra goods';
 $('#ok').before(list);
 const entries=owned?[...furniture,...starters]:(upper?[6,7,0,1,2]:renovated()?[0,1,2,3,6,7,8,9]:[0,1,2,3]).map(id=>({id}));
 entries.forEach((p,i)=>{
  const item=catalog[p.id]||{name:"Стол "+(p.id-3)+" с табуретом"},button=document.createElement('button');
  const pic=document.createElement('canvas');
  pic.width=96;pic.height=116;if(catalog[p.id])paintPiece(pic.getContext('2d'),p.id,48,112,78);
  else pic.getContext('2d').drawImage(roomImages[2],0,32,96,50);
  const title=document.createElement('span');
  title.textContent=item.name;
  const note=document.createElement('small');
  note.textContent=owned?(p.u===null?'На хранении':p.room?'Наверху':'В зале · № '+(i+1)):item.cost+' сер.';
  title.append(note);button.append(pic,title);list.append(button);
  if(isTable(p.id)&&((owned&&p.u!==null&&(tables[tableNo(p)]||sitting&&chair===tableNo(p)))||(!owned&&smallTable(p.id)&&furniture.some(f=>f.id===p.id)))){
   button.disabled=true;note.textContent=owned?'Место занято':'Уже куплен';
  }
  if(smallTable(p.id)&&tableNo(p)>tables.length){
   button.disabled=true;note.textContent='Сначала поставь стол '+tableNo(p);
  }
  if(owned&&p.u!==null&&!sameRoom(p)){
   button.disabled=true;note.textContent=p.room?'В комнате наверху':'В первом зале';
  }
  button.onclick=()=>{dlg.close();previewPiece(p.id,owned?(!catalog[p.id]?p.id-4:i+2):-1)};
 });
 if(owned&&!entries.length)$('#speech').textContent='Купленные вещи появятся здесь.';
}
function evaluatePlan(){
 if(!upper&&(tables.some(g=>g?.party)||barReserved())){plan.error="Дождись ухода компании";return}
 const items=[...starters,...furniture];
 items[plan.index<0?items.length:plan.index]=plan;
 plan.error=upper?chamberCheck(items,[x,y]):solve(items,sitting?null:[x,y]).error;
}
function previewPiece(id,index){
 if(!upper&&(tables.some(g=>g?.party)||barReserved()))return popup("Мебель","В зале компания","Перестановка доступна после ухода компании.");
 if(isTable(id)){
  const n=tableNo({id});
  if(tables[n]||sitting&&chair===n)return shop(true);
 }
 path=[];dest=null;
 const p=[...starters,...furniture][index];
 const [u,v]=upper?[208,336]:smallTable(id)?[400,id===8?464:id===9?656:560]:[416,464];
 plan={id,index,room:upper===2,u:p?.u??u,v:p?.v??v,r:p?.r||0};
 if(!p||p.u===null){
  align(plan.u,plan.v-sizeOf(plan)[1]/2);
  if(plan.error){
   search:for(let b=288;b<710;b+=32)for(let a=64;a<=448;a+=32){
    align(a,b);if(!plan.error)break search;
   }
  }
 }else align(plan.u,plan.v-sizeOf(plan)[1]/2);
 $('main').classList.add('placing');
 $('#tools').hidden=false;
 $('#storePiece').hidden=index<2||p.u===null||smallTable(id)&&tableNo(p)!==tables.length-1;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=true;
 goal();
}
function showPlan(){
 const item=catalog[plan.id],buy=plan.index<0;
 const message=plan.error||(buy&&shift.mode!=='open'?'Покупки во время смены':
  buy&&!canAdd(plan.id,furniture)?'Хранилище заполнено':
  buy&&cash<item.cost?'Не хватает '+(item.cost-cash)+' сер.':
  buy&&cash-item.cost<Math.max(3,reserveSilver())&&!available()&&!tables.some(g=>waiting(g)||cooked(g))?'Оставь '+Math.max(3,reserveSilver())+' сер. на продукты':'');
 const [w,h]=sizeOf(plan);
 $('#goal').textContent=message||'Коснись пола · '+w/32+' × '+h/32;
 $('#placePiece').disabled=!!message;
 $('#placePiece').textContent=buy?'Купить · '+item.cost+' сер.':'Поставить';
 $('#title').textContent=item?.name||'Стол '+(plan.id-3);
 $('#gridSwitch').textContent=snapGrid?'Сетка вкл':'Сетка выкл';
 $('#gridSwitch').setAttribute('aria-pressed',snapGrid);
}
function endPlan(){
 plan=null;
 $('main').classList.remove('placing');
 $('#tools').hidden=true;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=false;
 installLayout();clearFloorConflicts();goal();saveGame();
}
$('#cancelPiece').onclick=endPlan;
$('#storePiece').onclick=()=>{
 if(!plan||plan.index<2)return;
 if(smallTable(plan.id)){
  const n=tableNo(plan);
  if(n!==tables.length-1||tables[n]||sitting&&chair===n)return;
  for(const p of interior.pieces)if(p.a===n&&mounted(ornaments[p.id][2]))p.a=null;
  tables.pop();if(chair===n)chair=0;
 }
 furniture[plan.index-2]={id:plan.id,u:null,v:null,r:plan.r};endPlan();
};
$('#placePiece').onclick=()=>{
 if(!plan)return;
 evaluatePlan();showPlan();
 if($('#placePiece').disabled)return;
 const {id,u,v,index,r,room}=plan;
 if(index<0){cash-=catalog[id].cost;furniture.push({id,u,v,r,room})}
 else if(index<2)starters[index]={id,u,v,r};
 else furniture[index-2]={id,u,v,r,room};
 if(smallTable(id)&&tables.length===tableNo(plan))tables.push(null);
 endPlan();
};
function align(a,b){
 const [w,h]=sizeOf(plan);
 plan.cx=a;plan.cy=b;
 plan.u=snapGrid?Math.round((a-w/2)/32)*32+w/2:Math.round(a);
 plan.v=snapGrid?Math.round((b+h/2-16)/32)*32+16:Math.round(b+h/2);
 evaluatePlan();
}
function movePlan(a,b){align(a,b);showPlan()}
$('#gridSwitch').onclick=()=>{
 snapGrid=!snapGrid;
 movePlan(plan.u,plan.v-sizeOf(plan)[1]/2);saveGame();
};
$('#rotatePiece').onclick=()=>{
 const mid=plan.cy??plan.v-sizeOf(plan)[1]/2;
 plan.r=(plan.r+1)%4;
 movePlan(plan.cx??plan.u,mid);
};
let drag=false;
function dragTo(e){
 const rect=map.getBoundingClientRect();
 movePlan((e.clientX-rect.left)*512/rect.width,(e.clientY-rect.top)*768/rect.height);
}
map.addEventListener('pointerdown',e=>{
 if(!plan||!e.isPrimary)return;
 drag=true;map.setPointerCapture(e.pointerId);dragTo(e);
});
map.addEventListener('pointermove',e=>{if(plan&&drag&&e.isPrimary)dragTo(e)});
map.addEventListener('lostpointercapture',()=>drag=false);
const angleCrops=[
 [[150,32,214,461],[550,32,404,461]],
 [[39,561,401,413],[596,537,312,435]],
 [[119,1070,267,403],[513,1070,467,403]]
];
function fixtureSize({id,r}){
 if(id===1){
  // The barrel keeps a square base. Scale the illustrated side uniformly, including the tap.
  const [,,width,height]=r?angleCrops[id][r%2?0:1]:catalog[id].crop;
  return r%2?[78,Math.round(78*height/width)]:[64,Math.round(64*height/width)];
 }
 const [,,w,h]=r?angleCrops[id][r%2?0:1]:catalog[id].crop;
 const width=r%2?32:64;
 return [width,Math.round(width*h/w)];
}
function drawFixture(layers,p){
 const {id,u,v,r}=p;
 if(id===6||id===7){layers.push([v,()=>{
  ctx.save();ctx.shadowColor='#160904ab';ctx.shadowBlur=8;ctx.shadowOffsetY=4;
  drawStorage(p);ctx.restore();
 }]);return}
 if(id>=3){
  const {sx,sy,tx,ty,short}=tablePose(p);
  layers.push([sy+24,()=>prop(7,sx-19,sy-15,38)],[ty+26,()=>{
   if(short)paintPiece(ctx,3,tx,ty+27,64);
   else if(r%2){
    // Preserve the grain and thickness of the oak when viewed lengthwise.
    const oak=roomImages[2];
    ctx.drawImage(oak,0,151,816,192,tx-32,ty-60,64,33);
    ctx.drawImage(oak,0,151,816,192,tx-32,ty+22,64,33);
    ctx.fillStyle='#332215';ctx.fillRect(tx-30,ty-75,60,98);
    for(let j=0;j<4;j++){
     ctx.drawImage(oak,86,14,644,101,tx-28,ty-74+22*j,56,22);
    }
    ctx.drawImage(oak,0,115,816,38,tx-32,ty+14,64,9);
   }else prop(2,tx-66,ty-29,132);
  }]);
 }else layers.push([v,()=>{
  if(!r)return paintPiece(ctx,id,u,v,64);
  ctx.save();ctx.translate(u,v);
  if(r===3)ctx.scale(-1,1);
  const [w,h]=fixtureSize(p);
  ctx.drawImage(angles,...angleCrops[id][r%2?0:1],-w/2,-h,w,h);ctx.restore();
 }]);
}
function addFurniture(layers){
 [...starters,...furniture].forEach((p,i)=>{
  if(sameRoom(p)&&p.u!==null&&plan?.index!==i)drawFixture(layers,p);
 });
}
function placeMarkers(){
 ctx.save();
 const occupied=[...(upper?[entryZone]:reserved),...[...starters,...furniture].filter((p,i)=>sameRoom(p)&&p.u!==null&&plan.index!==i).map(box)];
 if(snapGrid){
  ctx.lineWidth=1;
  for(let j=208;j<716;j+=32)for(let i=0;i<512;i+=32){
   const cell=[i,i+32,j,j+32];
   if(!(upper?upperBounds(cell):within(cell)))continue;
   const taken=occupied.some(q=>overlap(q,cell));
   ctx.fillStyle=taken?'#75231e53':'#86e9c216';
   ctx.fillRect(i,j,32,32);ctx.strokeStyle=taken?'#e5927255':'#e9dfb991';ctx.strokeRect(i,j,32,32);
  }
 }
 const [l,r,t,b]=box(plan);
 const layers=[];
 if(fitsFloor(plan))drawFixture(layers,plan);
 ctx.globalAlpha=plan.error?.5:.92;
 layers.sort((a,b)=>a[0]-b[0]).forEach(([,draw])=>draw());
 ctx.globalAlpha=1;
 ctx.fillStyle=plan.error?'#ff3e4355':'#4bffa550';
 ctx.strokeStyle=plan.error?'#ff6960':'#72ffc1';ctx.lineWidth=2;
 ctx.fillRect(l,t,r-l,b-t);ctx.strokeRect(l,t,r-l,b-t);
 if(plan.id===6){
  // The small arrow marks the side that needs a clear approach.
  const a=[(l+r)/2,l,(l+r)/2,r][plan.r],y=[b,(t+b)/2,t,(t+b)/2][plan.r];
  ctx.translate(a,y);ctx.rotate(plan.r*Math.PI/2);
  ctx.beginPath();ctx.moveTo(-7,3);ctx.lineTo(7,3);ctx.lineTo(0,12);ctx.closePath();
  ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.strokeStyle='#19120c';ctx.stroke();
 }
 ctx.restore();
}
