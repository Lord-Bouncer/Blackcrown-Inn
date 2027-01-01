// The first opening follows the prologue. Only visible play advances the calendar.
const opens=8*60,closes=22*60;
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
function firstDay(){
 return {day:1,minute:opens,mode:'open',base:[0,0,0,0],history:[],vendor:0,rate:0};
}
let shift=firstDay();
function validShift(d){
 const s=d.shift,amount=n=>Number.isSafeInteger(n)&&n>=0;
 if(!s||!amount(s.day)||!s.day||!Number.isFinite(s.minute)||s.minute<opens||s.minute>closes||
    !['open','closing','closed'].includes(s.mode)||![0,1].includes(s.vendor)||![0,1].includes(s.rate)||
    !Array.isArray(s.base)||s.base.length!==4||!s.base.every(amount)||!Array.isArray(s.history)||
    s.history.length>7||!s.history.every(r=>Array.isArray(r)&&[5,6,7].includes(r.length)&&r.every(amount)))return false;
 if(s.mode==='closed'&&d.tables.some(Boolean))return false;
 const totals=totalsFor(d);
 return s.base.every((n,i)=>n<=totals[i]);
}
function totalsFor(d){
 const {income,expenses}=accounts(d);
 const used=d.sales.reduce((sum,n,i)=>sum+n*menu(i).cost,0);
 return [d.served+(d.bar?.guests||0),income,expenses,used+(d.bar?.cost||0)-barDeposit(d)];
}
function today(){
 return totalsFor(gameData()).map((n,i)=>n-shift.base[i]);
}
function clockText(){
 const minutes=Math.floor(shift.minute);
 return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function displayClock(){
 const active=task===5;
 $('#brand').hidden=active;
 $('#clock').hidden=!active;
 if(!active)return;
 const label=shift.mode==='open'?'Открыто':shift.mode==='closing'?'Закрываемся':'Закрыто';
 $('#clock').textContent='День '+shift.day+' · '+clockText()+' · '+label+' ▾';
 $('#clock').dataset.mode=shift.mode;
 $('#title').textContent=inKitchen?'Кухня':upper?upperName():inside?'Первый зал':titles[level];
}
function finishDay(){
 if(shift.mode!=='closing'||tables.some(Boolean)||atBar())return;
 shift.mode='closed';
 shift.history.unshift([shift.day,...today(),earnedToday()]);
 shift.history.length=Math.min(shift.history.length,7);
 goal();saveGame();
}
function stopEntry(){
 if(shift.mode!=='open')return;
 updateBarPayments(Date.now());cancelBarQueue();
 shift.mode='closing';
 finishDay();goal();saveGame();
}
function nextDay(){
 if(shift.mode!=='closed')return;
 shift.day++;store.used=0;district.done=[];club.today=0;
 shift.minute=opens;
 shift.base=totalsFor(gameData());
 shift.mode='open';
 updateService();goal();saveGame();
}
function tickClock(seconds){
 if(task!==5||sample||plan||arranging||dlg.open||document.hidden||shift.mode!=='open')return;
 const start=shift.minute,prev=Math.floor(start);
 shift.minute=Math.min(closes,shift.minute+seconds*2);
 advanceWorks(shift.minute-start);
 if(shift.minute>=closes)stopEntry();
 else if(prev!==Math.floor(shift.minute)){
  displayClock();
  if(Math.floor(shift.minute)%5===0)saveGame();
 }
}
function extraAction(label,action){
 const button=document.createElement('button');
 button.className='extra';button.textContent=label;
 button.onclick=()=>{dlg.close();action()};
 $('#back').before(button);
 return button;
}
const signed=n=>(n>0?'+':'')+n;
function report([count,income,expense,used]){
 return 'Гостей обслужено · '+count+'\nВыручка · '+income+' сер.\nЗакупки · '+expense+' сер.\nИзменение кассы · '+signed(income-expense)+' сер.\nПрибыль от продаж · '+signed(income-used)+' сер.';
}
function historyPanel(){
 const rows=shift.history.map(([day,n,revenue,spent,used,tips=0,fees=0])=>
  'День '+day+'   ·   '+n+' чел.   ·   '+signed(revenue+tips+fees-spent)+'   ·   '+signed(revenue-used));
 popup('Книга хозяина','Последние смены','День   ·   Гости   ·   Касса   ·   Прибыль\n\n'+rows.join('\n')+
  '\n\nКасса учитывает клубные взносы, чаевые, продукты, мебель и ремонт. Прибыль учитывает только стоимость проданных порций.','К смене',shiftPanel);
}
function shiftPanel(){
 const closed=shift.mode==='closed',closing=shift.mode==='closing';
 const header=weekdays[(shift.day-1)%7]+' · День '+shift.day+' · '+clockText();
 const details=report(today())+'\nВ кошельке · '+cash+' сер.\n\n'+
  (closed?'Запас на утро · '+available()+' порц.':closing?'Новых гостей не впускаем. Дождись ухода последних посетителей.':
  'В 22:00 Бром закроет вход. Можно закончить смену раньше. Все заказы останутся за столами до расчёта.');
 popup(header,closed?'Итоги дня':closing?'Последние гости':'Рабочий день',details,
  closed?'Открыть день '+(shift.day+1):closing?'К гостям':'Закончить смену',
  closed?nextDay:closing?null:()=>popup('День '+shift.day,'Закрыть двери?',
   'Бром перестанет впускать гостей до завтра. Обслужи тех, кто уже в зале. Запасы останутся в ларе.',
   'Закрыть двери',()=>{stopEntry();if(shift.mode==='closed')shiftPanel()}));
 const [n,revenue,spent,used]=today(),tips=earnedToday(),fees=club.today;
 dlg.classList.add('daySheet');
 panelRows([['Обслужено гостей',n],['Выручка',revenue+' сер.','profit'],['Закупки',(spent-repairToday())+' сер.','expense'],
  ...(repairToday()?[['Ремонт этажа',repairToday()+' сер.','expense']]:[]),
  ...(fees?[['Клубные взносы','+'+fees+' сер.','profit']]:[]),
  ...(tips?[['Чаевые','+'+tips+' сер.','profit']]:[]),
  ['Изменение кассы',signed(revenue+tips+fees-spent)+' сер.'],['Прибыль от продаж',signed(revenue-used)+' сер.','profit'],['В кошельке',cash+' сер.']],details.split('\n\n').at(-1));
 if(due()||legacy.stage==='arrival'){
  $('#ok').textContent='Вернуться в зал · Стук в дверь';
  $('#ok').onclick=()=>{dlg.close();if(!inside)changeScene(true);else if(inKitchen)exitKitchen();else if(upper)enterFloor(0)};
 }else if(renovated()&&fame()>=10&&legacy.stage==='hidden'){
  $('#speech').textContent+=' Бром ждёт гостью после закрытия. Заверши смену не раньше 18:00.';
 }
 if(shift.history.length)document.querySelector('#ok').before(extraAction('История смен',historyPanel));
}
$('#clock').onclick=shiftPanel;
function shadeScene(){
 if(task!==5)return;
 const dark=shift.mode==='closed'?1:Math.max(0,Math.min(1,(shift.minute-16*60)/300));
 if(!dark)return;
 ctx.save();
 ctx.fillStyle='rgba(9,15,45,'+dark*(inside ? .30 : .47)+')';
 ctx.fillRect(0,0,512,768);
 ctx.globalCompositeOperation='screen';
 if(inKitchen)glow(225,189,147,.4*dark);else if(upper)glow(180,195,120,.35*dark);
 else if(inside){
  glow(191,115,109,.30*dark);glow(310,220,135,.32*dark);
 }else{
  glow(spots[4][1],spots[4][2],116,.38*dark);
 }
 ctx.restore();
}
