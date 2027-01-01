// The visual tier can be previewed independently of the campaign, only in a test slot.
const interiorAtlas=loadImage('../Art/Hall/Interiors.png'),workAtlas=loadImage('../Art/Hall/Brom-work.png');
const trinkets=loadImage('../Art/Hall/Trinkets.png');
const newInterior=()=>({placement:4,preview:0,spent:0,sold:0,gifts:[],pieces:[]});
let interior=newInterior(),arranging=null;
const tier=()=>testing&&interior.preview||level+1;
const cuts=[
 [1,90,310,161],[314,90,312,161],[628,90,312,161],[943,90,311,161],
 [0,414,311,132],[315,349,309,247],[632,313,306,292],[945,295,308,313],
 [12,625,292,309],[340,620,261,308],[622,632,321,288],[1001,620,193,304],
 [0,974,312,243],[382,934,174,320],[634,939,300,310],[951,932,302,320]
];
function art(c,id,x,y,w,h){
 const img=id<16?interiorAtlas:trinkets;
 const rect=cuts[id]||[(id%4)*img.width/4,Math.floor((id-16)/4)*img.height/4,img.width/4,img.height/4];
 c.drawImage(img,...rect,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
// Cache shaded glass at the native 2x resolution of the stage.
const glassCache=new Map();
function bottle(c,x,y,j,fine,height=21){
 const k=j%4,key=k+(fine?4:0);
 if(!glassCache.has(key)){
  const glass=document.createElement('canvas');glass.width=28;glass.height=42;
  const g=glass.getContext('2d'),h=[32,39,35,37][k],top=41-h;
  const grad=g.createLinearGradient(4,0,24,0);
  grad.addColorStop(0,'#1b100d');grad.addColorStop(.35,['#547742','#98382b','#c37c2f','#497176'][k]);grad.addColorStop(1,'#180f0a');
  g.beginPath();g.moveTo(10,top);g.lineTo(10,top+9);g.quadraticCurveTo(4,top+12,4,top+17);
  g.lineTo(4,38);g.lineTo(7,40);g.lineTo(21,40);g.lineTo(24,38);g.lineTo(24,top+17);
  g.quadraticCurveTo(24,top+12,18,top+9);g.lineTo(18,top);g.closePath();
  g.fillStyle=grad;g.fill();g.strokeStyle='#190e09';g.lineWidth=2;g.stroke();
  g.fillStyle='#88502c';g.fillRect(9,top,10,5);g.fillStyle=fine?'#ebb75d':'#be9258';g.fillRect(9,top,10,2);
  if(k!==2){g.fillStyle='#d5b67e';g.fillRect(7,26,14,8);g.fillStyle='#6b331b';g.fillRect(11,28,6,3)}
  g.fillStyle='#ffedbd88';g.fillRect(8,top+15,2,6);g.fillRect(11,top+12,3,2);
  glassCache.set(key,glass);
 }
 c.drawImage(glassCache.get(key),x-6,y-height,12,height);
}
// The stone bay runs between the posts at x=54 and x=184.
// These architectural pieces are fixed, independent of the furniture editor.
function contact(x,y,rx,ry,opacity=.65){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(20,9,4,'+opacity+')');g.addColorStop(1,'rgba(20,9,4,0)');
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
const woodwork=roomImages[3];
// Bounds are shared with the geometry test. The jamb ends at x=46; all bar wood stays to its right.
const barLeft=55,counterSurface=258;
function drawBackBar(now){
 const t=tier(),cabinet=t>=3,rich=t>=6;
 const count=store.cups.length+stock.length+tables.filter(Boolean).reduce((a,g)=>a+covers(g),0)+(atBar()?barSeats():0);
 const fine=shift.vendor||store.cups.some(i=>menu(i).vendor);
 const cols=cabinet?7:6;
 const limit=Math.min(cols*(cabinet?2:1),count?Math.ceil(cols*(cabinet?2:1)*Math.min(1,.17+count/12)):0);
 ctx.save();ctx.shadowColor='#120804dc';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
 if(cabinet){
  contact(120,217,76,11,.85);
  // Taps, cradles and plinth belong to the same cabinet, even when Vespera is present.
  ctx.drawImage(woodwork,rich?713:95,0,rich?455:438,620,56,78,128,142);
 }else art(ctx,4,119,171,t===1?97:113,40);
 ctx.restore();
 for(let j=0;j<limit;j++){
  const row=Math.floor(j/cols),a=119+(j%cols-(cols-1)/2)*12;
  const b=cabinet?(row?(rich?119:117):136):159;
  contact(a,b,7,2);bottle(ctx,a,b,j+2,fine,cabinet?15:18);
 }
 if(t>=7)glow(119,130,76,.13);
 if(t===8)for(const a of [61,177]){
  art(ctx,11,a,125,17,28);glow(a,129,28,.26);
 }
 // Short return ends behind the top. Keep the side door's arch and jamb unobstructed.
 ctx.save();ctx.shadowColor='#100804ce';ctx.shadowBlur=6;ctx.shadowOffsetX=3;
 ctx.drawImage(detailsArt,155,640,198,590,barLeft,198,t>=4?30:24,95);
 ctx.restore();
 contact(151,314,119,16,.88);
}
function counterDrink(a){
 contact(a,counterSurface,14,3,.85);
 dishAt(3+cupKind(bar.item),a,counterSurface-9,21);
}
function drawCounter(now){
 const t=tier(),id=t===1?0:t<4?1:t<7?2:3;
 const right=t<4?236:248;
 ctx.save();ctx.shadowColor='#130905ba';ctx.shadowBlur=8;ctx.shadowOffsetY=6;
 art(ctx,id,(right+barLeft)/2,282,right-barLeft,76);
 ctx.restore();
 ctx.save();
 ctx.beginPath();ctx.moveTo(barLeft+6,244);ctx.lineTo(right-14,244);
 ctx.lineTo(right-1,265);ctx.lineTo(barLeft+1,265);ctx.closePath();ctx.clip();
 ctx.drawImage(roomImages[2],100,18,615,85,barLeft,244,right-barLeft,22);
 const light=ctx.createLinearGradient(barLeft,0,right,0);
 light.addColorStop(0,'#1c0c06ad');light.addColorStop(.42,'#381b0e47');light.addColorStop(1,t>4?'#df902624':'#50240a22');
 ctx.fillStyle=light;ctx.fillRect(barLeft,244,right-barLeft,22);
 ctx.restore();ctx.strokeStyle='#28160d';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#be895377';ctx.fillRect(barLeft+3,263,right-barLeft-8,1);
 if(t>=5&&!atBar())candle(78,counterSurface,1,now);
 if(t>=6&&!atBar()){
  for(const [a,i] of [[216,2],[201,1]]){contact(a,counterSurface,9,3);bottle(ctx,a,counterSurface,i,true)}
 }
}
function mantel(now){
 const t=tier();
 contact(312,239,77,13,.83);
 ctx.save();ctx.shadowColor='#130d09be';ctx.shadowBlur=9;ctx.shadowOffsetX=-4;
 // Match both hearth variants to the underside of the ceiling beam.
 ctx.drawImage(woodwork,kitchenOpen?78:705,644,471,610,246,30,132,211);
 ctx.restore();
 if(t>=4){
  for(const a of [269,355]){
   art(ctx,24,a,110,23,31);glow(a,99,36,.24+.04*Math.sin(now/131+a));
  }
 }
 if(t>=5&&!interior.pieces.some(p=>p.a!==null&&ornaments[p.id][2]==='wall'&&overlap(wallRect(p),[286,338,62,136])))
  art(ctx,t<7?16:9,312,81,39,50);
}
function styleMenu(){
 if(!testing)return;
 popup('ТЕСТ · Только интерьер','Облик зала','Заменит тестовую копию. Сюжет и город остаются на доступных уровнях.','Назад',testLevels);
 const box=ui('div','extra trialTools looks');$('#ok').before(box);
 ['I · Старый','II · Ремонт','III · Дуб','IV · Угол','V · Медь','VI · Резьба','VII · Герб','VIII · Корона'].forEach((label,i)=>{
  box.append(extraAction(label,()=>trialStart(i<2?1:2,i+1)));
 });
}
const rightRow=[{id:3,u:398,v:560,r:0},{id:8,u:398,v:464,r:0},{id:9,u:398,v:652,r:0}];
function fiveTablesDemo(d){
 d.x=312;d.y=690;
 d.furniture=rightRow.map(p=>({...p}));
 d.tables=[0,4,8,0,4].map((item,i)=>({kind:i%3,item,party:i>=2?2:4,state:'waiting',invited:false,arrivedAt:Date.now()-6000,departure:0}));
 d.bar={day:1,start:Date.now()-6000,item:3,guests:4,paid:4,income:12,cost:8};
}
function clearFloorConflicts(){
 for(const p of interior.pieces){
  if(p.a!==null&&ornaments[p.id][2]==='floor'&&designError(p))p.a=null;
 }
}
function wallLayout(){
 if(tables.some(Boolean)||sitting||barReserved())return popup('Планировка','Зал занят','Дождись ухода гостей и встань со стула.');
 const items=furniture.map(p=>p.u!==null&&smallTable(p.id)?{...rightRow[tableNo(p)-2]}:p);
 const check=solve([...originalTables(),...items]);
 if(check.error)return popup('Планировка','Не хватает места',check.error+'. Освободи участок вдоль стен.');
 popup('Бесплатно','Столы вдоль стен','Два больших стола встанут у левой стены, купленные малые — справа. Прочая мебель останется на месте.','Расставить',()=>{
  starters=originalTables();furniture=items;installLayout();clearFloorConflicts();path=[];dest=null;
  x=364;y=680;goal();saveGame();
 });
}

// A decoration uses an anchor in its own layer. Table decorations move with their table.
const ornaments=[
 ['Настенный фонарь',11,'wall',24,42,4],['Светильник',24,'table',21,30,3],
 ['Горное озеро',10,'wall',58,48,9],['Ковёр',12,'rug',142,198,8],['Оленьи рога',8,'wall',52,52,7],
 ['Знамя ворона',9,'wall',43,62,12],['Бочки',21,'floor',54,49,7],['Кованая люстра',15,'ceiling',52,55,14],
 ['Доспехи',13,'floor',38,75,18],['Комнатный лавр',14,'floor',43,43,4],['Герб',16,'wall',46,46,9],
 ['Карта королевства',17,'wall',55,46,8],['Часы',18,'wall',35,53,8],['Книжная полка',19,'wall',60,47,7],
 ['Медвежья шкура',20,'rug',110,94,12],['Бронзовый ворон',22,'floor',38,54,10],['Сундук',23,'floor',54,44,9],
 ['Ваза',25,'table',22,28,4],['Фрукты',26,'table',32,24,3],['Сухие травы',27,'ceiling',29,41,3],
 ['Скатерть',32,'cloth',108,34,6],['Пара бутылок',33,'table',26,28,5],['Дубовая скамья',31,'bench',115,42,7],
 ['Первый серебряник',34,'wall',36,36,0],['Портрет дяди',28,'wall',52,58,0],['Кружка Брома',35,'table',26,29,0],
 ['Эльфийский гобелен',9,'wall',43,62,0],['Королевская грамота',30,'wall',45,52,0],
 ['Обсидиановая корона',29,'table',34,30,0],['Карта переправ',17,'wall',52,46,0],
 ['Свеча',36,'table',16,26,2],['Настенный подсвечник',24,'wall',32,44,6],['Фамильный ворон',22,'table',27,31,0]
];
const gifts=[[],[],[[0,195,82],[30,0]],[[2],[3,256,553],[4,312,81]],
 [[5,235,88],[31],[6]],[[7,207,28],[11],[3]],
 [[8],[9,451,680],[20,0]],[[10],[17,1],[19]],[[32],[15,51,682],[20,1]]];
const slots=['wall','table','rug','ceiling','floor','cloth','bench'];
const mounted=type=>['table','cloth','bench'].includes(type);
function validInterior(d){
 if(d.interior===undefined)return true;
 const v=d.interior;
 return !!v&&[v.spent,v.sold,v.preview].every(k=>Number.isSafeInteger(k)&&k>=0)&&v.preview<=(testing?8:0)&&
  Array.isArray(v.gifts)&&v.gifts.length<=40&&v.gifts.every(k=>typeof k==='string'&&k.length<18)&&
  Array.isArray(v.pieces)&&v.pieces.length<=120&&v.pieces.every(p=>p&&Number.isInteger(p.id)&&ornaments[p.id]&&
  Number.isInteger(p.r)&&p.r>=0&&p.r<4&&(p.a===null||Number.isInteger(p.a)&&p.a>=0&&p.a<=512&&Number.isInteger(p.b)&&p.b>=0&&p.b<=768));
}
function syncGifts(){
 if(task!==5)return;
 // Revalidate legacy placements once, retaining ownership and sales history.
 if(interior.placement!==4){
  interior.placement=4;
  for(const p of interior.pieces){
   if(p.a===null)continue;
   if(p.id===0&&p.a===193&&[84,96].includes(p.b)){p.a=195;p.b=78}
   if(p.id===7&&p.a===258&&p.b===55){p.a=119;p.b=34}
   if(p.id===3&&((p.a===290&&p.b===538)||(p.a===294&&p.b===543))){
    p.a=256;p.b=553;p.hallRug=true;
   }
   if(p.hallRug)p.r=0;
   if(p.id===5&&p.a===233&&p.b===78){p.a=250;p.b=86}
   if(p.id===4&&p.a===314&&p.b===79){p.a=312;p.b=88}
   if(p.id===0&&p.a===195&&p.b===78)p.b=82;
   if(p.id===4&&p.a===312&&p.b===88)p.b=81;
   if(p.id===5&&p.a===250&&p.b===86){p.a=235;p.b=88}
   if(p.id===7&&p.a===119&&p.b===34){p.a=207;p.b=28}
   if(designError(p))p.a=null;
  }
 }
 const add=(key,id,a=null,b=0)=>{
  if(interior.gifts.includes(key))return;
  interior.gifts.push(key);
  const piece={id,a,b,r:0};
  if(key==='tier3-1')piece.hallRug=true;
  if(a!==null&&designError(piece))piece.a=null;
  interior.pieces.push(piece);
 };
 for(let i=2;i<=tier();i++)gifts[i].forEach(([id,a,b],j)=>add('tier'+i+'-'+j,id,a,b));
 if(served)add('coin',23);
 if(served>=10)add('brom',25);
 if(legacy.personal)add('elf',26);
 if(legacy.stage==='done')add('portrait',24);
 if(club.favors>=3)add('map',29);
 if(club.meetings>=3&&legacy.path)add('path',legacy.path==='law'?27:28);
}
function rugSize(p){
 return p.hallRug?[382,260]:[142,198];
}
function wallRect(p){
 const [w,h]=p.id===3?rugSize(p):ornaments[p.id].slice(3,5);
 const [a,b]=p.r%2&&ornaments[p.id][2]==='rug'?[h,w]:[w,h];
 return [p.a-a/2,p.a+a/2,p.b-b/2,p.b+b/2];
}
function designError(p){
 const type=ornaments[p.id][2];
 if(mounted(type)){
  const seat=layout.points[p.a];
  if(!seat||seat.short&&type!=='table')return 'Выбери большой стол';
  if(interior.pieces.some(q=>q!==arranging?.original&&q!==p&&q.a===p.a&&ornaments[q.id][2]===type))return 'Место занято';
  return '';
 }
 const rect=wallRect(p),[l,r,t,b]=rect;
 if(l<16||r>496||t<0||b>718)return 'За границей зала';
 const hanging=type==='wall'||type==='ceiling';
 if(type==='wall'&&(l<57||r>369||t<46||b>120||overlap(rect,[76,166,39,76])||
  overlap(rect,[54,182,76,232])||overlap(rect,[257,286,92,150])||overlap(rect,[338,370,92,150])))return 'Выбери свободный участок стены';
 if(type==='ceiling'&&(l<54||r>370||b>95||t>30||overlap(rect,[76,166,39,76])))return 'Подвесь выше';
 if(type==='rug'&&(t<321||l<27||r>485||overlap(rect,[0,60,258,434])))return 'Выбери свободный пол';
 if(type==='floor'&&(t<365||overlap(rect,[242,367,372,717])||l<25||r>487||overlap(rect,[0,94,250,457])||[...reserved,...[...starters,...furniture].filter(q=>!q.room&&q.u!==null).map(box)].some(q=>overlap(q,rect))))return 'Нужно свободное место на полу';
 if(interior.pieces.some(q=>{
  const other=ornaments[q.id][2];
  return q.a!==null&&q!==p&&q!==arranging?.original&&(other===type||hanging&&['wall','ceiling'].includes(other))&&overlap(rect,wallRect(q));
 }))return 'Место занято';
 return '';
}
function ornament(c,id,x,y,w,h,r=0){
 const [,tile,type]=ornaments[id];
 c.save();c.translate(x,y);
 if(type==='rug')c.rotate(r*Math.PI/2);
 else if(r%2)c.scale(-1,1);
 if(id===26)c.filter='hue-rotate(-48deg)';
 if(tile===12){
  const weave=textile(142,198);c.drawImage(weave,-w/2,-h/2,w,h);
 }else if(tile<32)art(c,tile,0,0,w,h);
 if(tile===32){
  c.beginPath();c.moveTo(-w*.45,-h*.5);c.lineTo(w*.45,-h*.5);c.lineTo(w*.5,h*.48);c.lineTo(-w*.5,h*.48);c.closePath();c.clip();
  const linen=c.createLinearGradient(0,-h/2,0,h/2);
  linen.addColorStop(0,'#6e2921');linen.addColorStop(.51,'#8e4130');
  linen.addColorStop(.54,'#5c2018');linen.addColorStop(1,'#481c17');
  c.fillStyle=linen;c.fillRect(-w/2,-h/2,w,h);
  for(let i=-w/2;i<w/2;i+=3){c.fillStyle='#1f100c1f';c.fillRect(i,-h/2,1,h)}
  for(const d of [-1,1]){
   c.fillStyle='#d5a862ad';c.fillRect(d*w*.35,-h/2,1,h);c.fillRect(d*w*.39,-h/2,2,h);
   for(let j=0;j<6;j++)c.fillRect(d*w*.37,-h/2+2+5*j,1,2);
  }
 }
 if(tile===33){bottle(c,-6,9,0,true);bottle(c,6,9,1,true)}
 if(tile===34){
  c.fillStyle='#a2723d';c.fillRect(-w/2,-h/2,w,h);
  c.fillStyle='#332322';c.fillRect(-w*.41,-h*.41,w*.82,h*.82);
  c.fillStyle='#c9c8b7';c.beginPath();c.arc(0,0,w*.28,0,7);c.fill();
  c.fillStyle='#564733';c.font='bold '+w*.4+'px Georgia';c.textAlign='center';c.fillText('I',0,w*.14);
 }
 if(tile===35)c.drawImage(plate(3),-w/2,-h/2,w,h);
 if(tile===36){if(c===ctx)candle(0,11,1,performance.now());else art(c,24,0,0,w,h)}
 c.restore();
}
function drawPiece(p,layers){
 if(p.a===null)return;
 const [,,type,w,h]=ornaments[p.id];
 if(mounted(type)){
  const s=layout.points[p.a];if(!s)return;
  const {tx,ty,r,short}=s;
  if(type==='table'&&tables[p.a])return;
  layers.push([ty+(type==='bench'?-46:type==='cloth'?26:26.1),()=>{
   ctx.save();ctx.translate(tx,ty);
   if(type==='bench'){
    if(r%2)ctx.rotate(Math.PI/2);
    ornament(ctx,p.id,0,-49,w,h,p.r);
   }else if(type==='cloth'){
    ctx.rotate(r*Math.PI/2);ornament(ctx,p.id,0,-10,w,h,p.r);
   }else{
    ornament(ctx,p.id,0,-11-h/2,w,h,p.r);
    if([1,30].includes(p.id))glow(0,-17-h,30,.27);
   }
   ctx.restore();
  }]);return;
 }
 const draw=()=>{
  ctx.save();
  if(type==='wall'){
   ctx.shadowColor='#150b06df';ctx.shadowOffsetY=5;ctx.shadowOffsetX=-2;ctx.shadowBlur=4;
   if(ornaments[p.id][1]===9){
    for(const dir of [-1,1]){
     const x=p.a+dir*(w/2-6),y=p.b-h/2+5;
     ctx.fillStyle='#1b120d';ctx.fillRect(x-2,y-9,5,13);
     ctx.fillStyle='#574334';ctx.fillRect(x-1,y-8,3,11);
     ctx.fillStyle='#b69254';ctx.fillRect(x,y-7,1.5,1.5);
    }
   }
  }
  if(type==='wall')ctx.globalAlpha=.88;
  if(p.id===3){
   const [rw,rh]=rugSize(p);
   ctx.translate(p.a,p.b);ctx.rotate(p.r*Math.PI/2);
   drawWeave(ctx,0,0,rw,rh);
  }else if(type==='rug'){
   const [rw,rh]=[w,h];
   ctx.globalAlpha=.67;
   ornament(ctx,p.id,p.a,p.b,rw,rh,p.r);
   ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.44;
   ornament(ctx,p.id,p.a,p.b,rw,rh,p.r);
  }else ornament(ctx,p.id,p.a,p.b,w,h,p.r);
  ctx.restore();
  if([0,7,31].includes(p.id))glow(p.a,p.b+6,53,.28);
 };
 if(type==='floor')layers.push([p.b+h/2,()=>{
  ctx.save();ctx.shadowColor='#140b07';ctx.shadowBlur=8;ctx.shadowOffsetY=4;draw();ctx.restore();
 }]);else draw();
}
function floorTextiles(){
 for(const p of [...interior.pieces,arranging]){
  if(p&&p!==arranging?.original&&ornaments[p.id][2]==='rug')drawPiece(p,[]);
 }
 for(const {tx,ty,r,short,sx,sy} of layout.points){
  const half=short?39:73;
  contact(tx,ty+18,r%2?38:half,r%2?half:18,.66);
  contact(sx,sy+15,24,10);
 }
 contact(425,353,64,15);
}
function decorate(layers){
 for(const p of interior.pieces)if(p!==arranging?.original&&ornaments[p.id][2]!=='rug')drawPiece(p,layers);
 if(arranging&&ornaments[arranging.id][2]!=='rug')drawPiece(arranging,layers);
}
function decorShop(owned=true){
 syncGifts();
 popup('Убранство · '+cash+' сер.',owned?'Мои украшения':'Лавка декора',
  owned?'Выбери вещь, чтобы переместить, убрать или продать.':'Украшения меняют только вид зала.',
  owned?'В лавку':'Мои украшения',()=>decorShop(!owned));
 const list=ui('div','extra goods ornaments');$('#ok').before(list);
 const entries=owned?interior.pieces:ornaments.map((_,id)=>({id})).filter(p=>ornaments[p.id][5]);
 for(const p of entries){
  const [name,,type,w,h,cost]=ornaments[p.id];
  const btn=ui('button'),pic=ui('canvas'),s=78/Math.max(w,h);
  pic.width=96;pic.height=96;ornament(pic.getContext('2d'),p.id,48,48,w*s,h*s);
  const text=ui('span','',p.hallRug?'Ковёр зала':name);
  text.append(ui('small','',owned?(p.a===null?'На складе':'В зале')+(cost?'':' · Реликвия'):cost+' сер.'));
  btn.append(pic,text);list.append(btn);
  btn.onclick=()=>{dlg.close();pieceCard(owned?p:{id:p.id,a:null,b:0,r:0},owned)};
 }
}
function pieceCard(p,owned){
 const [name,,type,,,cost]=ornaments[p.id];
 const note={bench:'Скамья для длинного стола. Вместимость не меняется.',table:'На свободном столе. При подаче Бром освобождает столешницу.',cloth:'Для длинного стола.',wall:'На задней стене.',ceiling:'Под потолком.',rug:'На полу под мебелью.',floor:'Напольный декор у свободной стены.'};
 popup('Убранство',name,note[type],owned?'Разместить':'Купить · '+cost+' сер.',()=>{
  if(!owned){
   if(!canBuyDecor(cost))return;
   interior.spent+=cost;cash-=cost;interior.pieces.push(p);saveGame();
  }
  beginDesign(p);
 });
 if(!owned&&!canBuyDecor(cost)){
  $('#ok').disabled=true;$('#speech').textContent+=' Проверь кассу и оставь запас на еду.';
 }
 if(owned&&p.a!==null)extraAction('На склад',()=>{p.a=null;saveGame();decorShop()});
 if(owned&&cost){
  const amount=Math.max(1,Math.floor(cost/2));
  extraAction('Продать · '+amount+' сер.',()=>popup('Лавка',name,'Продать за '+amount+' сер.?','Продать',()=>{
   interior.pieces.splice(interior.pieces.indexOf(p),1);cash+=amount;interior.sold+=amount;goal();saveGame();decorShop();
  }));
 }
 extraAction('К списку',()=>decorShop(owned));
}
function canBuyDecor(cost){
 return shift.mode==='open'&&interior.pieces.length<90&&cash>=cost+Math.max(3,reserveSilver());
}
function beginDesign(p){
 const type=ornaments[p.id][2];
 arranging={...p,original:p};dest=null;path=[];
 if(p.a===null){
  arranging.a=mounted(type)?0:p.hallRug?256:260;
  arranging.b=mounted(type)?0:p.hallRug?553:type==='wall'?89:type==='ceiling'?38:490;
 }
 $('main').classList.add('arranging');$('#styling').hidden=false;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=true;
 designHint();
}
function designHint(){
 const type=ornaments[arranging.id][2];
 const error=designError(arranging);
 $('#title').textContent=ornaments[arranging.id][0];
 $('#goal').textContent=error||(mounted(type)?'Коснись стола':'Коснись нового места');
 $('#turn').hidden=!!arranging.hallRug;$('#fix').disabled=!!error;
}
function placeDecoration(a,b){
 if(mounted(ornaments[arranging.id][2])){
  let best=Infinity;
  layout.points.forEach(({tx,ty},i)=>{const d=Math.hypot(tx-a,ty-b);if(d<best){arranging.a=i;best=d}});
 }else{arranging.a=Math.round(a);arranging.b=Math.round(b)}
 designHint();
}
function designCursor(){
 const p=arranging,seat=mounted(ornaments[p.id][2])&&layout.points[p.a];
 const rect=seat?[seat.tx-67,seat.tx+67,seat.ty-68,seat.ty+20]:wallRect(p);
 ctx.strokeStyle=designError(p)?'#ed5b42':'#f9d487';ctx.lineWidth=2;ctx.setLineDash([6,3]);
 ctx.strokeRect(rect[0],rect[2],rect[1]-rect[0],rect[3]-rect[2]);ctx.setLineDash([]);
}
function endDesign(commit){
 if(commit){
  if(designError(arranging))return;
  const {original,...piece}=arranging;Object.assign(original,piece);
 }
 arranging=null;$('main').classList.remove('arranging');$('#styling').hidden=true;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=false;
 goal();saveGame();
}
$('#fix').onclick=()=>endDesign(true);
$('#discard').onclick=()=>endDesign(false);
$('#turn').onclick=()=>{arranging.r=(arranging.r+(arranging.hallRug?2:1))%4;designHint()};
