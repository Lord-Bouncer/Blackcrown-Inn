// One group shares a recipe, one ticket and one settlement. Only the table
// captain occupies an order slot. Other diners share its arrival/departure.
const covers=g=>g?.party||1;
const emptyBar=()=>({day:0,start:0,item:0,guests:0,paid:0,income:0,cost:0});
let bar=emptyBar();
const barSeats=()=>tier()>=4?4:3;
const barX=j=>barSeats()===4?84+j*44:102+j*49;
const atBar=(now=Date.now())=>bar.day===shift.day&&bar.day>0&&now<bar.start+30500+(barSeats()-1)*600;
function dailyBarGuests(d){
 const b=d.bar;
 return b?.day===d.shift.day?b.paid+((b.round||1)-1)*(d.interior?.preview>=4?4:3):0;
}
function barDeposit(d){
 const b=d.bar;
 return b?.remaining?b.remaining*(d.interior?.preview>=4?4:3)*menu(b.item).drink.cost:0;
}
function validParties(d){
 const b=d.bar??emptyBar(), seats=d.interior?.preview>=4?4:3;
 if(![b.day,b.start,b.item,b.paid,b.cost,b.income,b.guests].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
 if(b.day===0){
  if(b.start||b.item||b.paid||b.cost||b.income||b.guests)return false;
  if((b.round??0)!==0||(b.remaining??0)!==0)return false;
 }else{
  // Existing saves without a queue had exactly one round of cider.
  const round=b.round??1,left=b.remaining??0;
  if(![1,2,3].includes(round)||![0,1,2].includes(left)||round+left>3||
     b.item>=36||b.item%3||b.paid>seats||b.day>d.shift.day||b.start>Date.now()+60000||
     d.build?.left!==0||((b.paid<seats||left)&&(b.day!==d.shift.day||d.shift.mode==='closed'))||
     (left&&d.shift.mode!=='open'))return false;
  const drink=menu(b.item).drink,prior=b.guests-b.paid-(round-1)*seats;
  const sales=b.income-(b.guests-prior)*drink.price,spent=b.cost-(round+left)*seats*drink.cost;
  if(prior<0||prior%seats||prior>3*seats*(b.day-1)||sales<prior||sales>4*prior||
     spent<prior||spent>3*prior)return false;
 }
 return d.tables.every((g,i)=>!g||g.party===undefined||
  (d.build?.left===0&&!g.invited&&g.party===(i>=2?2:4)&&
   (i>=2?d.furniture.find(p=>tableNo(p)===i&&smallTable(p.id)):d.starters[i]).r===0));
}
const queuedRounds=()=>bar.remaining||0;
const barReserved=()=>atBar()||queuedRounds()>0;
function barSpace(){
 const zone=[69,240,329,369];
 return ![...starters,...furniture].some(p=>!p.room&&p.u!==null&&overlap(box(p),zone));
}
function bookBar(item,count){
 if(doorwayBusy(Date.now()))return popup('Бром','В проходе гости','Закупку отложили. Серебро осталось в кассе.','К компаниям',counterPanel);
 const cost=barSeats()*count*menu(item).drink.cost;
 if(bar.day===shift.day||!renovated()||shift.mode!=='open'||sitting||
    !barSpace()||cash<cost||![1,2,3].includes(count))return;
 cash-=cost;
 if(inside&&!upper&&!inKitchen&&x<=236&&y<=369)[x,y]=counterAisle();
 bar={...bar,day:shift.day,start:Date.now(),paid:0,item,cost:bar.cost+cost,round:1,remaining:count-1};
 goal();saveGame();
}
function cancelBarQueue(){
 if(!queuedRounds())return;
 const refund=queuedRounds()*barSeats()*menu(bar.item).drink.cost;
 cash+=refund;bar.cost-=refund;bar.remaining=0;
 goal();saveGame();
}
function barPlan(){
 let item=offer(3),count=1;
 const seats=barSeats();
 popup('Бром · '+cash+' сер.','За стойкой','', 'Закупить',()=>bookBar(item,count),1);
 const body=ui('div','extra barPlan');
 $('#stats').before(body);
 function choice(label,values,selected,select,icons=false){
  const row=ui('div','switches');
  body.append(ui('small','',label),row);
  values.forEach((v,i)=>{
   const b=ui('button','',v);
   if(icons)b.prepend(plate(i+3));
   b.onclick=()=>{select(i);refresh()};row.append(b);
  });
  return ()=>[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',selected()===i));
 }
 const drinkButtons=choice('Напиток · '+suppliers[shift.vendor],drinks.map(d=>d.name),()=>cupKind(item),i=>item=offer(i*3),true);
 const seatsButtons=choice('Сколько компаний принять', [1,2,3].map(n=>n+' × '+seats+' чел.'),()=>count-1,i=>count=i+1);
 function refresh(){
  drinkButtons();seatsButtons();
  const drink=menu(item).drink,n=count*seats,cost=n*drink.cost,revenue=n*drink.price;
  const delta=revenue-cost;
  panelRows([['Кружек',n+' × '+drink.price+' сер.'],['Выручка',revenue+' сер.'],
   ['Прибыль',signed(delta)+' сер.',delta<0?'expense':'profit']],
   'Бром сам позовёт гостей по очереди. Если закроешься раньше, он вернёт остаток серебра.');
  $('#ok').disabled=cash<cost;
  $('#ok').textContent=cash<cost?'Не хватает '+(cost-cash)+' сер.':'Закупить за '+cost+' сер.';
 }
 refresh();
}
function updateBar(now){
 if(queuedRounds()&&bar.paid===barSeats()&&!atBar(now)&&shift.mode==='open'&&
    !dlg.open&&!sample&&!plan&&!arranging&&!document.hidden&&!doorwayBusy(now)&&barSpace()){
  if(inside&&!upper&&!inKitchen&&x<237&&y<=369){
   if(dest||sitting)return;
   [x,y]=counterAisle();
  }
  bar.start=now;bar.paid=0;bar.round=(bar.round||1)+1;bar.remaining--;
  goal();saveGame();
 }
 updateBarPayments(now);
}
function updateBarPayments(now){
 if(!bar.day||bar.paid===barSeats())return;
 while(bar.paid<barSeats()&&now>=bar.start+4000+bar.paid*1400){
  const n=menu(bar.item).drink.price;
  cash+=n;bar.income+=n;bar.paid++;bar.guests++;goal();saveGame();
 }
}
function counterPanel(){
 const now=Date.now();
 const seats=barSeats(),item=offer(3),drink=menu(item).drink;
 const choices=[];
 const blocked=shift.mode!=='open'||sitting||doorwayBusy(now);
 const openSpace=(rect,skip=-1)=>!furniture.some(p=>p.id!==skip&&!p.room&&p.u!==null&&overlap(box(p),rect));
 tables.forEach((g,i)=>{
  if(g)return;
  const {tx,ty,r,short}=layout.points[i];
  const area=[tx-(short?67:116),tx+(short?49:116),ty-(short?32:75),ty+30];
  if(r||area[0]<20||area[1]>492||area[2]<365||!openSpace(area,short?[3,8,9][i-2]:-1)||
   [...starters,...furniture].some(p=>isTable(p.id)&&p.u!==null&&tableNo(p)!==i&&overlap(area,box(p))))return;
  const size=short?2:4,id=offer([0,4,8,0,4][i]),price=menu(id),cost=price.cost*size;
  choices.push(['Стол '+(i+1)+' · '+size+' чел. · '+price.food.name+' + '+price.drink.name+'\nЗакупка '+cost+' → счёт '+price.total*size+' сер.',()=>{
   if(cash<cost||tables[i]||shift.mode!=='open')return;
   cash-=cost;admit(i,i%3,id,Date.now());tables[i].party=size;goal();saveGame();
  },cash<cost]);
 });
 const todayBar=bar.day===shift.day;
 if(!todayBar&&barSpace()){
  choices.unshift(['Настроить стойку · 1–3 компании',barPlan,false],
   ['Стойка · '+seats+' сидра\nЗакупка '+seats*drink.cost+' → счёт '+seats*drink.price+' сер.',()=>bookBar(item,1),cash<seats*drink.cost]);
 }
 const status=todayBar?menu(bar.item).drink.name+' · компания '+(bar.round||1)+' из '+((bar.round||1)+queuedRounds())+
  ' · оплачено кружек '+bar.paid+' из '+seats:barSpace()?'Бром обслужит стойку сам. Закупка отдельно от ларя.':'Освободи место перед стойкой.';
 popup('Бром · '+cash+' сер.','Компании',status+'\n'+(blocked?'Дождись свободного входа и открытой смены.':
  'За столом у компании один общий заказ.'),'В зал',null,1);
 $('#speech').after(ui('div','extra counterChoices'));
 if(queuedRounds())$('#ok').before(extraAction('Отменить следующие · вернуть '+queuedRounds()*seats*menu(bar.item).drink.cost+' сер.',cancelBarQueue));
 illustration(4);
 if(!blocked)for(const [title,fn,off] of choices){const btn=extraAction(title,fn);btn.disabled=off;$('#ok').before(btn);}
}
function partySeats(i){
 const {tx,ty,short}=layout.points[i];
 return short?[[tx+32,ty,2]]:[[tx+91,ty,2],[tx-32,ty-38,1],[tx+31,ty-38,1]];
}
function addParty(layers,g,i,now){
 const seats=partySeats(i);
 seats.forEach(([a,b,r],j)=>{
  const kind=[[3,5,4],[4,0,3],[5],[4],[3]][i][j];
  const back=leaving(g,now);
  const elapsed=back?now-g.departure+travel:now-g.arrivedAt+travel;
  const t=(elapsed-(back?2-j:j)*360)/(travel-800);
  if(back?t>=1:t<0)return;

  if(back?t>=0:t<1){
   const pos=walkPosition(Math.max(0,Math.min(1,t))*travel,back,i,layout.approach(a,b+(r===1?-8:22)));
   passHero(pos,i);
   layers.push([pos.bottom,()=>drawWalkingGuest(pos,elapsed,kind)]);
   return;
  }
  layers.push([b+21,()=>prop(7,a-19,b-15,38)]);
  seatLayer(layers,i,kind,0,paid(g),{sx:a,sy:b,r});
  if(now>=g.arrivedAt+pour||paid(g)){
   const {tx,ty,short}=layout.points[i];
   layers.push([ty+27,()=>dishAt(3+cupKind(g.item),tx+(short?-14:[46,-43,-15][j]),ty-25,20)]);
  }
 });
}
function barGuests(layers,now){
 if(!atBar(now))return;
 for(let j=0;j<barSeats();j++){
  const a=barX(j),b=343,age=now-bar.start-j*600;
  if(age<0||age>=30500)continue;
  const kind=[0,2,1,4,3,5][(j+2*((bar.round||1)-1))%6];
  const reverse=age>=27500, t=reverse?(30500-age)/3000:age/3000;
  if(t<1){
   const pos=walkPosition((reverse?1-t:t)*travel,reverse,0,layout.approach(a,363));
   if(!sitting)passHero(pos,0);
   layers.push([pos.bottom,()=>drawWalkingGuest(pos,age,kind)]);
  }else{
   layers.push([b+21,()=>prop(7,a-19,b-15,38)]);
   seatLayer(layers,0,kind,0,false,{sx:a,sy:b,r:3});
   if(bar.paid>j)layers.push([322,()=>counterDrink(a)]);
  }
 }
}

// Keep the hero on the aisle side of the occupied stools.
function counterAisle(){
 const aisle=layout.approach(244,396);
 return aisle.at(-1);
}
function seatBlocks(a,b){
 if(atBar()&&a>=68&&a<=236&&b>=321&&b<=368)return true;
 return tables.some((g,i)=>g?.party&&partySeats(i).some(([u,v])=>Math.abs(a-u)<24&&Math.abs(b-v-10)<18));
}
