// One group shares a recipe, one ticket and one settlement. Only the table
// captain occupies an order slot. Other diners share its arrival/departure.
const covers=g=>g?.party||1;
const emptyBar=()=>({day:0,start:0,item:0,guests:0,paid:0,income:0,cost:0});
let bar=emptyBar();
const barSeats=()=>tier()>=4?4:3;
const barX=j=>barSeats()===4?84+j*44:102+j*49;
const atBar=(now=Date.now())=>bar.day===shift.day&&bar.day>0&&now<bar.start+30500+(barSeats()-1)*600;
function validParties(d){
 const b=d.bar??emptyBar(), seats=d.interior?.preview>=4?4:3;
 if(![b.day,b.start,b.item,b.paid,b.cost,b.income,b.guests].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
 if(b.day===0){
  if(b.start||b.item||b.paid||b.cost||b.income||b.guests)return false;
 }else if(b.guests<b.paid||b.guests>seats*b.day||(b.guests-b.paid)%seats||
    b.income<b.guests*3||b.income>b.guests*4||b.cost<2*seats||
    b.item>=36||b.item%9!==3||b.paid>seats||b.day>d.shift.day||b.start>Date.now()+60000||
    b.income>4*seats*b.day||b.cost>3*seats*b.day||d.build?.left!==0||
    b.paid<seats&&(b.day!==d.shift.day||d.shift.mode==='closed'))return false;
 return d.tables.every((g,i)=>!g||g.party===undefined||
  (d.build?.left===0&&!g.invited&&g.party===(i>=2?2:4)&&
   (i>=2?d.furniture.find(p=>tableNo(p)===i&&smallTable(p.id)):d.starters[i]).r===0));
}
function updateBar(now){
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
 const barFree=bar.day!==shift.day&&openSpace([69,240,329,369])&&!starters.some(p=>overlap(box(p),[69,240,329,369]));
 if(barFree)choices.push(['Стойка · '+seats+' сидра\nЗакупка '+seats*drink.cost+' → счёт '+seats*drink.price+' сер.',()=>{
  if(bar.day===shift.day||cash<seats*drink.cost||shift.mode!=='open')return;
  cash-=seats*drink.cost;
  if(x<=236&&y<=369)[x,y]=layout.approach(244,396).at(-1);
  bar={...bar,day:shift.day,start:Date.now(),paid:0,item,cost:bar.cost+seats*drink.cost};
  goal();saveGame();
 },cash<seats*drink.cost]);
 popup('Бром · '+cash+' сер.','Компании',blocked?'Дождись свободного входа и открытой смены.':
  'На стол — один заказ. Закупка отдельно от ларя. За стойкой я сам налью и рассчитаю гостей раз за смену.'+
  (bar.day===shift.day?' Подано кружек '+bar.paid+' из '+seats+'.':'')+
  (!choices.length?' Нужен свободный стол в исходном повороте с местом вокруг.':''),
  'В зал',null,1);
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
  const kind=[0,2,1,4][j];
  const reverse=age>=27500, t=reverse?(30500-age)/3000:age/3000;
  if(t<1){
   const pos=walkPosition((reverse?1-t:t)*travel,reverse,0,layout.approach(a,363));
   layers.push([pos.bottom,()=>drawWalkingGuest(pos,age,kind)]);
  }else{
   layers.push([b+21,()=>prop(7,a-19,b-15,38)]);
   seatLayer(layers,0,kind,0,false,{sx:a,sy:b,r:3});
   if(bar.paid>j)layers.push([322,()=>dishAt(4,a,267,24)]);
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
