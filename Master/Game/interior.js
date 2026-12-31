// The visual tier can be previewed independently of the campaign, only in a test slot.
const interiorAtlas=loadImage('../Art/Hall/Interiors.png'),workAtlas=loadImage('../Art/Hall/Brom-work.png');
const trinkets=loadImage('../Art/Hall/Trinkets.png');
const newInterior=()=>({preview:0,spent:0,sold:0,gifts:[],pieces:[]});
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
function bottle(c,x,y,j,fine){
 const dark=['#244d3b','#7a2825','#936025','#2c5361'][j%4],h=[17,22,18,20][j%4];
 c.save();c.translate(x,y);
 c.fillStyle='#190f0c';c.fillRect(-6,-h+6,12,h-5);c.fillRect(-3,-h,6,9);
 c.fillStyle=dark;c.fillRect(-4,-h+7,8,h-8);c.fillRect(-2,-h,4,9);
 c.fillStyle=fine?'#f7ce68':'#be8e58';c.fillRect(-3,-h-1,6,3);c.fillRect(-4,-9,8,5);
 c.fillStyle='#fff9ce88';c.fillRect(-3,-h+7,2,6);c.restore();
}
function drawBackBar(now){
 const t=tier();
 if(t===1)return prop(5,74,128,106);
 const id=t===2?4:t<=4?5:t<=6?6:7;
 const w=[0,0,131,157,171,180,185,194,201][t],h=[0,0,45,91,96,109,117,127,136][t];
 const base=227;
 const ys=[[.21],[.5,.77],[.415,.592,.78],[.405,.575,.737]][id-4];
 const count=store.cups.length+stock.length+tables.filter(Boolean).reduce((a,g)=>a+covers(g),0)+(atBar()?barSeats():0);
 const fine=shift.vendor||store.cups.some(i=>menu(i).vendor);
 const cols=Math.floor((w-32)/16),limit=Math.min(cols*ys.length,count===0?0:Math.ceil(cols*ys.length*Math.min(1,.17+count/12)));
 art(ctx,id,148,base-h/2,w,h);
 for(let j=0;j<limit;j++){
  const row=ys.length-1-Math.floor(j/cols);
  bottle(ctx,Math.round(148+(j%cols-(cols-1)/2)*16),Math.round(base-h+h*ys[row]),j+2,fine);
 }
 if(t>=3)art(ctx,21,76,237,58,50);
 if(t>=5){art(ctx,11,232,146,23,39);glow(232,150,44,.3)}
 if(t>=6)art(ctx,21,211,235,60,52);
 if(t===8){art(ctx,9,202,87,33,45);glow(149,164,108,.12)}
}
function drawCounter(now){
 const t=tier();
 if(t===1)return prop(1,63,254,178);
 const id=t<4?1:t<7?2:3;
 const w=t===2?179:t===3?192:208;
 if(t>=4){
  ctx.save();ctx.translate(241,246);ctx.rotate(-Math.PI/2);
  art(ctx,id,0,0,102,36);ctx.restore();
 }
 art(ctx,id,151,287,w,t===2?60:68);
 if(t>=3){
  for(const a of [68,224]){
   ctx.fillStyle=t>=5?'#c89547':'#624124';ctx.fillRect(a,256,2,55);
   ctx.fillStyle='#edc781';ctx.fillRect(a-1,283,4,4);
  }
 }
 if(t>=5){art(ctx,24,64,245,21,33);glow(64,231,32,.32)}
 if(t>=6){bottle(ctx,238,266,2,true);bottle(ctx,224,266,1,true)}
}
function mantel(now){
 const t=tier();
 if(t<=2)return;
 art(ctx,4,312,145,t<6?100:119,19);
 if(t>=4){
  for(const a of [274,350]){
   art(ctx,24,a,125,24,34);glow(a,114,34,.28);
  }
 }
 if(t>=5)art(ctx,t<7?16:9,312,104,46,57);
 if(t>=6){
  for(const x of [259,362]){
   ctx.fillStyle='#382722';ctx.fillRect(x-4,151,9,78);
   ctx.fillStyle='#976639';ctx.fillRect(x-2,151,3,78);
   ctx.fillStyle='#d5aa62';for(const y of [152,215,225])ctx.fillRect(x-6,y,13,3);
  }
 }
 if(t===8)art(ctx,29,312,79,34,25);
}
function potSign(){
 ctx.save();ctx.translate(26,303);
 ctx.fillStyle='#20120d';ctx.fillRect(-20,-17,40,33);
 ctx.fillStyle='#794927';ctx.fillRect(-18,-15,36,29);
 ctx.fillStyle='#52341f';ctx.fillRect(-16,-12,32,24);
 ctx.fillStyle='#e7bb72';ctx.fillRect(-11,-4,22,3);ctx.fillRect(-9,0,18,6);ctx.fillRect(-6,6,12,2);
 ctx.fillRect(-4,-8,8,2);ctx.restore();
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
 d.furniture=rightRow.map(p=>({...p}));
 d.tables=[0,4,8,0,4].map((item,i)=>({kind:i%3,item,party:i>=2?2:4,state:'waiting',invited:false,arrivedAt:Date.now()-6000,departure:0}));
 d.bar={day:1,start:Date.now()-6000,item:3,guests:4,paid:4,income:12,cost:8};
}
function wallLayout(){
 if(tables.some(Boolean)||sitting||atBar())return popup('Планировка','Зал занят','Дождись ухода гостей и встань со стула.');
 const items=furniture.map(p=>p.u!==null&&smallTable(p.id)?{...rightRow[tableNo(p)-2]}:p);
 const check=solve([...originalTables(),...items]);
 if(check.error)return popup('Планировка','Не хватает места',check.error+'. Освободи участок вдоль стен.');
 popup('Бесплатно','Столы вдоль стен','Два больших стола встанут у левой стены, купленные малые — справа. Прочая мебель останется на месте.','Расставить',()=>{
  starters=originalTables();furniture=items;installLayout();path=[];dest=null;
  x=364;y=680;goal();saveGame();
 });
}

// A decoration uses an anchor in its own layer. Table decorations move with their table.
const ornaments=[
 ['Настенный фонарь',11,'wall',24,42,4],['Светильник',24,'table',21,30,3],
 ['Горное озеро',10,'wall',58,48,9],['Ковёр',12,'rug',110,72,8],['Оленьи рога',8,'wall',52,52,7],
 ['Знамя ворона',9,'wall',43,62,12],['Бочки',21,'floor',54,49,7],['Кованая люстра',15,'ceiling',71,74,14],
 ['Доспехи',13,'floor',38,75,18],['Комнатный лавр',14,'floor',43,43,4],['Герб',16,'wall',46,46,9],
 ['Карта королевства',17,'wall',55,46,8],['Часы',18,'wall',35,53,8],['Книжная полка',19,'wall',60,47,7],
 ['Медвежья шкура',20,'rug',110,94,12],['Бронзовый ворон',22,'floor',38,54,10],['Сундук',23,'floor',54,44,9],
 ['Ваза',25,'table',22,28,4],['Фрукты',26,'table',32,24,3],['Сухие травы',27,'ceiling',29,41,3],
 ['Скатерть',32,'cloth',108,34,6],['Пара бутылок',33,'table',26,28,5],['Дубовая скамья',31,'bench',115,42,7],
 ['Первый серебряник',34,'wall',36,36,0],['Портрет дяди',28,'wall',52,58,0],['Кружка Брома',35,'table',26,29,0],
 ['Эльфийский гобелен',9,'wall',49,75,0],['Королевская грамота',30,'wall',45,52,0],
 ['Обсидиановая корона',29,'table',34,30,0],['Карта переправ',17,'wall',52,46,0],
 ['Свеча',36,'table',16,26,2],['Настенный подсвечник',24,'wall',32,44,6],['Фамильный ворон',22,'table',27,31,0]
];
const gifts=[[],[],[[0,193,96],[30,0]],[[2,232,85],[3,290,538],[4,314,79]],
 [[5,372,89],[31,55,110],[6,55,411]],[[7,258,55],[11,440,84],[3,290,417]],
 [[8,461,296],[9,460,701],[20,0]],[[10,59,80],[17,1],[19,360,61]],[[32,1],[15,49,698],[20,1]]];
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
 const add=(key,id,a=null,b=0)=>{
  if(interior.gifts.includes(key))return;
  interior.gifts.push(key);
  const piece={id,a,b,r:0};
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
function wallRect(p){
 const [,,,w,h]=ornaments[p.id];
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
 if(type==='wall'&&(r>383||b>165||t<45||overlap(rect,[78,165,73,125])||overlap(rect,[61,220,137,231])||overlap(rect,[255,370,119,237])))return 'Выбери свободный участок стены';
 if(type==='ceiling'&&b>158)return 'Подвесь выше';
 if(type==='rug'&&t<250)return 'Выбери пол';
 if(type==='floor'&&(t<214||[...reserved,...[...starters,...furniture].filter(q=>!q.room&&q.u!==null).map(box)].some(q=>overlap(q,rect))))return 'Нужно свободное место на полу';
 if(interior.pieces.some(q=>q.a!==null&&q!==p&&q!==arranging?.original&&ornaments[q.id][2]===type&&overlap(rect,wallRect(q))))return 'Место занято';
 return '';
}
function ornament(c,id,x,y,w,h,r=0){
 const [,tile,type]=ornaments[id];
 c.save();c.translate(x,y);
 if(type==='rug')c.rotate(r*Math.PI/2);
 else if(r%2)c.scale(-1,1);
 if(id===26)c.filter='hue-rotate(-48deg)';
 if(tile<32)art(c,tile,0,0,w,h);
 if(tile===32){
  c.fillStyle='#742d29';c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#d5a35b';
  for(let n of [-1,1])c.fillRect(n*w*.39,-h/2,2,h);
 }
 if(tile===33){bottle(c,-6,9,0,true);bottle(c,6,9,1,true)}
 if(tile===34){
  c.fillStyle='#a2723d';c.fillRect(-w/2,-h/2,w,h);
  c.fillStyle='#332322';c.fillRect(-w*.41,-h*.41,w*.82,h*.82);
  c.fillStyle='#c9c8b7';c.beginPath();c.arc(0,0,w*.28,0,7);c.fill();
  c.fillStyle='#564733';c.font='bold '+w*.4+'px Georgia';c.textAlign='center';c.fillText('I',0,w*.14);
 }
 if(tile===35)c.drawImage(plate(3),-w/2,-h/2,w,h);
 if(tile===36){c.fillStyle='#fff0c8';c.fillRect(-w*.14,-h*.2,w*.28,h*.6);c.fillStyle='#f69334';c.fillRect(-w*.1,-h*.42,w*.2,h*.2)}
 c.restore();
}
function drawPiece(p,layers){
 if(p.a===null)return;
 const [,,type,w,h]=ornaments[p.id];
 if(mounted(type)){
  const s=layout.points[p.a];if(!s)return;
  const {tx,ty,r,short}=s;
  if(type==='table'&&tables[p.a])return;
  layers.push([ty+(type==='bench'?-46:26),()=>{
   ctx.save();ctx.translate(tx,ty);
   if(type==='bench'){
    if(r%2)ctx.rotate(Math.PI/2);
    ornament(ctx,p.id,0,-49,w,h,p.r);
   }else if(type==='cloth'){
    ctx.rotate(r*Math.PI/2);ornament(ctx,p.id,0,-10,w,h,p.r);
   }else{
    ornament(ctx,p.id,0,-17-h/2,w,h,p.r);
    if([1,30].includes(p.id))glow(0,-17-h,30,.27);
   }
   ctx.restore();
  }]);return;
 }
 const draw=()=>{
  ornament(ctx,p.id,p.a,p.b,w,h,p.r);
  if([0,7,31].includes(p.id))glow(p.a,p.b+6,53,.28);
 };
 if(type==='floor')layers.push([p.b+h/2,draw]);else draw();
}
function decorate(layers){
 for(const p of interior.pieces)if(p!==arranging?.original)drawPiece(p,layers);
 if(arranging)drawPiece(arranging,layers);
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
  const text=ui('span','',name);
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
  arranging.a=mounted(type)?0:260;
  arranging.b=mounted(type)?0:type==='wall'?89:type==='ceiling'?60:490;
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
 $('#fix').disabled=!!error;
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
$('#turn').onclick=()=>{arranging.r=(arranging.r+1)%4;designHint()};
