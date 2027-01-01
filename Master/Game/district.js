// The noticeboard is optional. Only completed invitations earn a tip.
const locals=['../Art/Hall/Herbalist.png','../Art/Hall/Merchant.png','../Art/Hall/Guard.png'].map(loadImage);
const tales=[
 ['— У ручья уже распустилась мята.','— Сегодня собирала чабрец у старой мельницы.','— Как раз то, что нужно после долгой дороги.'],
 ['— С рассвета разгружаем телеги у южных ворот.','— На площади нынче торгуются даже из-за соли.','— Завтра расскажу о вас на рынке.'],
 ['— Смену сдали, а на башне всё ещё горит свет.','— У ворот сегодня тихо. Можно спокойно поесть.','— На ночном дозоре буду вспоминать ваш очаг.']
];
let lastBoardRefresh=-Infinity;
let district={tips:0,done:[]};
const gratuity=2;
const earnedToday=()=>district.done.length*gratuity;
function wish(kind,day=shift.day){
 // Each day offers three different meals and drinks, all nine combinations over nine days.
 const n=kind-3;
 return (n+day-1)%3+3*((n+Math.floor((day-1)/3))%3);
}
function validDistrict(d){
 const q=d.district;
 if(!q||!Number.isSafeInteger(q.tips)||q.tips<0||q.tips%gratuity||q.tips>gratuity*Math.max(0,d.served-3)||
    !Array.isArray(q.done)||new Set(q.done).size!==q.done.length||!q.done.every(k=>[3,4,5].includes(k))||
    q.done.length>d.served+(d.bar?.guests||0)-(d.bar?.day===d.shift.day?d.bar.paid:0)-d.shift.base[0]||q.done.length*gratuity>q.tips||q.tips>gratuity*(3*(d.shift.day-1)+q.done.length))return false;
 const seen=new Set();
 for(const g of d.tables){
  if(!g||g.invited===undefined||g.invited===false)continue;
  if(g.invited!==true||d.served<3||g.kind<3||g.item%9!==wish(g.kind,d.shift.day)||
     seen.has(g.kind)||paid(g)!==q.done.includes(g.kind))return false;
  seen.add(g.kind);
 }
 return true;
}
function freeSeat(){return tables.findIndex((g,k)=>!g&&!(sitting&&chair===k))}
function doorwayBusy(now){
 return (atBar(now)&&(now-bar.start<4300||now-bar.start>24300))||tables.some(g=>entering(g,now)||paid(g)&&g.departure-now<2*travel+settle);
}
function admit(index,kind,item,now,invited=false){
 tables[index]={item,kind,state:'waiting',invited,arrivedAt:now+travel+settle,departure:0};
}
function invitation(kind){
 const recipe=wish(kind),quick=stock.findIndex(i=>i%9===recipe);
 const raw=quick<0&&!rationed()?rawOrder(recipe):null;
 const slot=raw!==null?stock.length:quick;
 const item=raw??(quick<0?offer(recipe):stock[quick]);
 const seat=freeSeat(),quote=menu(item);
 const guest=tables.findIndex(g=>g?.kind===kind);
 const reason=district.done.includes(kind)?'Выполнено':guest>=0?'В зале · Стол '+(guest+1):
  shift.mode!=='open'?'Приём окончен':seat<0?'Нет мест':doorwayBusy(Date.now())?'Гость в дверях':
  slot<0&&cash<quote.cost?'Не хватает '+(quote.cost-cash)+' сер.':'';
 return {slot,item,seat,quote,reason};
}
function invite(kind,day){
 if(day!==shift.day||served<3||!inside||upper||plan||sample||![3,4,5].includes(kind))return;
 const {slot,item,seat,quote,reason}=invitation(kind);
 if(reason)return notices();
 if(slot<0)cash-=quote.cost;
 else if(slot===stock.length)reserveRaw(item);
 else stock.splice(slot,1);
 admit(seat,kind,item,Date.now(),true);
 goal();saveGame();
}
function headshot(kind){
 const pic=document.createElement('canvas');
 pic.width=pic.height=140;pic.setAttribute('aria-hidden','true');
 pic.getContext('2d').drawImage(locals[kind-3],78,0,196,196,0,0,140,140);
 return pic;
}
function noticeDetail(kind){
 const {quote,slot,reason}=invitation(kind),day=shift.day;
 const {food,drink,total,cost,points}=quote;
 popup('Заказ квартала · День '+day,names[kind],'',reason||(slot<0?'Купить и позвать · '+cost+' сер.':'Позвать · Из запаса'),()=>invite(kind,day));
 illustration(2);
 $('#ok').disabled=!!reason;
 $('#back').textContent='К доске';$('#back').onclick=()=>{dlg.close();notices()};
 panelRows([[food.name+' и '+drink.name.toLowerCase(),total+' сер.'],
 [slot<0?'Закупка':'Уже оплачено',cost+' сер.'],['Чаевые','+'+gratuity+' сер.','profit'],
 ['Прибыль с чаевыми',(total-cost+gratuity)+' сер.','profit'],['Репутация','+'+points]],
 tales[kind-3][(day-1)%2]+' Мне бы '+food.acc+' и '+drink.name.toLowerCase()+'.');
 plateLine(wish(kind));
 $('#stats .plateLine').classList.add('invitation');
 $('#stats .plateLine').prepend(headshot(kind));
}
function notices(){
 if(!inside||upper||served<3||plan||sample)return;
 path=[];dest=null;
 popup('День '+shift.day+' · Кошелёк '+cash+' сер.','Гости квартала','','В зал');
 illustration(2);
 const board=document.createElement('div');board.className='extra requests';
 $('#speech').after(board);
 $('#speech').textContent='Позови гостя за свободный стол. За подачу — 2 сер. чаевых. Новые просьбы каждое утро.';
 for(const kind of [3,4,5]){
  const button=document.createElement('button'),label=document.createElement('span');
  const title=document.createElement('strong'),dish=document.createElement('span'),hint=document.createElement('small');
  title.textContent=names[kind];label.append(title,dish,hint);button.append(headshot(kind),label);
  button.onclick=()=>{dlg.close();noticeDetail(kind)};
  board.append(button);
  button.update=()=>{
   const {slot,quote,reason}=invitation(kind);
   dish.textContent=quote.food.name+' · '+quote.drink.name;
   hint.textContent=reason||(slot<0?'Закупить за '+quote.cost+' сер. ›':'Есть в ларе ›');
   button.disabled=!!reason;
   button.classList.toggle('done',district.done.includes(kind));
  };
 }
 const foot=document.createElement('p');foot.textContent='Выполнено '+district.done.length+' / 3   ·   Чаевые '+earnedToday()+' сер.';
 board.append(foot);
 refreshNotices();
}
function refreshNotices(){
 if(dlg.open)dlg.querySelectorAll('.requests button').forEach(button=>button.update());
}
// Sign, animated fire, gently drifting steam and meal service.
function drawBoard(){
 if(served<3)return;
 ctx.save();ctx.translate(97,45);ctx.scale(.65,.55);
 ctx.fillStyle='#28160d';ctx.fillRect(-6,-5,80,54);
 ctx.drawImage(roomImages[0],210,834,230,92,-3,-2,74,47);
 for(let i=0;i<3;i++){
  ctx.save();ctx.translate(12+22*i,6+i%2*4);ctx.rotate([.08,-.09,.055][i]);
  ctx.fillStyle=district.done.includes(3+i)?'#967956':'#e5bf7c';ctx.fillRect(-9,0,18,29);
  ctx.fillStyle='#66442f';for(let j=0;j<3;j++)ctx.fillRect(-6,7+4*j,10-j,1);
  ctx.fillStyle=district.done.includes(3+i)?'#446543':'#923721';
  ctx.beginPath();ctx.arc(2,22,3,0,7);ctx.fill();ctx.restore();
 }
 ctx.restore();
}
function warmAir(a,b,now,scale){
 ctx.save();ctx.translate(a,b);ctx.scale(scale,scale);
 for(let j=0;j<4;j++){
  const t=(now/1900+j/4)%1;
  ctx.fillStyle='rgba(254,224,182,'+(.34*Math.sin(Math.PI*t))+')';
  ctx.fillRect(Math.floor(4*Math.sin(j+t*6)+j*2-4),-Math.floor(25*t),2,3);
 }
 ctx.restore();
}
function kitchenLife(now){
 if(!kitchenOpen)warmAir(312,192,now,1);
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<7;i++){
  const t=(now/840+i/7)%1;
  ctx.fillStyle='rgba(255,154,40,'+(1-t)*.8+')';
  ctx.fillRect(298+i*4+Math.round(2*Math.sin(i+6*t)),219-Math.floor(15*t),2,2);
 }
 ctx.restore();
}
function localSprite(kind,row,frame,left,feet,flip=false){
 const sheet=locals[kind-3],n=sheet.width/4;
 const high=row===3?74:81;
 // Pin the feet to the path even when individual poses are offset in the sheet.
 const centre=[174,473,780,1083][frame];
 ctx.save();ctx.translate(Math.round(left),Math.round(feet));
 if(flip)ctx.scale(-1,1);
 ctx.drawImage(sheet,centre-125,Math.round(row*n),250,313,-high*125/313,3-high,high*250/313,high);
 ctx.restore();
}
