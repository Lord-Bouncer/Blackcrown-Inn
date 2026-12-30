const prices={inheritance:10,repair:5};
const saveKey='blackcrown-inn:game';
// Bundle index = food + 2 * drink. Keep index 0 identical to the opening order.
const foods=[
 {name:'Похлёбка',acc:'похлёбку',stock:'Картофель и морковь',icon:'soup',cost:2,price:5},
 {name:'Жаркое',acc:'жаркое',stock:'Мясо и лук',icon:'roast',cost:4,price:8}
];
const drinks=[
 {name:'Эль',icon:'mug',cost:1,price:1},
 {name:'Сидр',icon:'cider',cost:2,price:3}
];
let bundle=0,reserve=0;
const sales=[0,0,0]; // Non-default bundles. The rest of served are opening orders.
function menu(i=bundle){
 const food=foods[i%2],drink=drinks[Math.floor(i/2)];
 return {food,drink,cost:food.cost+drink.cost,total:food.price+drink.price};
}
function accounts(n,counts,index,portions){
 const quantities=[n-counts.reduce((a,b)=>a+b,0),...counts];
 let income=0,expenses=portions*menu(index).cost;
 quantities.forEach((q,i)=>{
  income+=q*menu(i).total;
  expenses+=q*menu(i).cost;
 });
 return {income,expenses};
}
function beginOrder(){
 order='waiting';arrivedAt=Date.now()+travel+settle;departure=0;
}
function purchase(i,count){
 const cost=menu(i).cost*count;
 if(order!=='empty'||cash<cost||sitting)return;
 cash-=cost;bundle=i;reserve=count-1;beginOrder();goal();saveGame();
}
function market(){
 let choice=bundle,count=1;
 popup('Ларь · '+cash+' сер.','Меню таверны','','Купить',()=>purchase(choice,count));
 const box=$('#market');
 box.hidden=false;box.replaceChildren();
 function group(title,options,read,write){
  const label=document.createElement('small'),row=document.createElement('div');
  label.textContent=title;box.append(label,row);
  options.forEach((name,i)=>{
   const button=document.createElement('button');
   button.textContent=name;button.onclick=()=>{write(i);refresh()};
   row.append(button);
  });
  return ()=>[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===read())));
 }
 const groups=[
  group('Блюдо',foods.map(f=>f.name),()=>choice%2,i=>choice=choice-choice%2+i),
  group('Бром подаст',drinks.map(d=>d.name),()=>choice>>1,i=>choice=choice%2+2*i),
  group('Гостей по очереди',['1','2','3'],()=>count-1,i=>count=i+1)
 ];
 const summary=document.createElement('output');
 box.append(summary);
 function refresh(){
  groups.forEach(update=>update());
  const {food,drink,total,cost}=menu(choice);
  summary.innerText=food.stock+' · '+food.cost*count+' сер.\n'+drink.name+' · '+drink.cost*count+' сер.\nВыручка '+total*count+' · Прибыль '+(total-cost)*count+' сер.';
  $('#ok').disabled=cash<cost*count;
  $('#ok').textContent=cash<cost*count?'Не хватает '+(cost*count-cash)+' сер.':'Купить за '+cost*count+' сер.';
 }
 refresh();
}
let cash=0, served=0, order='empty', departure=0, saved=true;
let lastPhase='';
function gameData(){
 return {version:2,bundle,reserve,sales:[...sales],task,inside,x,y,face,sitting,hints,cash,served,order,departure,arrivedAt};
}
function valid(d){
 if(!d||![1,2].includes(d.version)||!Number.isInteger(d.task)||d.task<0||d.task>5||
    !Number.isSafeInteger(d.cash)||d.cash<0||!Number.isSafeInteger(d.served)||d.served<0||
    !['empty','waiting','cooked','eating'].includes(d.order)||
    (d.task<5&&(d.inside||d.order!=='empty'||d.served))||!Number.isFinite(d.departure)||
    typeof d.inside!=='boolean'||typeof d.hints!=='boolean'||typeof d.sitting!=='boolean')return false;
 const working=['waiting','cooked'].includes(d.order);
 const {bundle:i,reserve:r,sales:counts}=d.version===1?{bundle:0,reserve:0,sales:[0,0,0]}:d;
 if(![0,1,2,3].includes(i)||![0,1,2].includes(r)||(d.order==='empty'&&r)||
    !Array.isArray(counts)||counts.length!==3||counts.some(n=>!Number.isSafeInteger(n)||n<0)||
    counts.reduce((a,b)=>a+b,0)>d.served||d.served>1e9)return false;
 const {income,expenses}=accounts(d.served,counts,i,r+Number(working));
 const balance=(d.task>=2?prices.inheritance:0)-(d.task>=3?prices.repair:0)+income-expenses;
 return d.cash===balance && (d.order!=='eating'||(d.served>0&&d.departure<=Date.now()+60000));
}
function saveGame(){
 if(!ready)return;
 const data=gameData();
 try{
  localStorage.setItem(saveKey,JSON.stringify(data));
  saved=true;
 }catch{saved=false}
 $('#warning').hidden=saved;
}
function restore(){
 try{
  const d=JSON.parse(localStorage.getItem(saveKey));
  if(!d)return;
  if(!valid(d))throw Error();
  if(d.version===2){bundle=d.bundle;reserve=d.reserve;sales.splice(0,3,...d.sales)}
  task=d.task;cash=d.cash;served=d.served;order=d.order;departure=d.departure;hints=d.hints!==false;
  if((order==='waiting'||order==='cooked')&&Number.isFinite(d.arrivedAt)){
   arrivedAt=Math.min(d.arrivedAt,Date.now()+travel+settle);
  }
  setLevel(task===5?1:0);
  if(d.inside)changeScene(true);
  if(Number.isFinite(d.x)&&Number.isFinite(d.y)&&walk(d.x,d.y)){
   x=d.x;y=d.y;face=[0,1,2,3].includes(d.face)?d.face:1;
  }
  sitting=inside&&order==='empty'&&d.sitting===true;
 }catch{$('#warning').hidden=false}
}
function serviceGoal(){
 if(sitting)return 'Коснись пола, чтобы встать';
 if(entering())return 'Гость идёт к столу';
 if(leaving())return 'Гость уходит';
 if(order==='waiting')return 'Приготовь '+menu().food.acc+' у очага';
 if(order==='cooked')return 'Отнеси '+menu().food.acc+' гостю';
 if(order==='eating')return 'Гость обедает · +'+menu().total+' сер.';
 return served?'Купи припасы для нового гостя':'Открой ларь справа от очага';
}
function updateService(){
 const phase=entering()?'entry':leaving()?'exit':order;
 if(phase!==lastPhase){lastPhase=phase;goal()}
 if(order==='eating'&&Date.now()>=departure){
  if(reserve){reserve--;beginOrder()}
  else{order='empty';departure=0;arrivedAt=0}
  goal();saveGame();
 }
}
function supplies(){
 const {food,drink}=menu();
 if(order!=='empty')return popup('Ларь','Запасы',food.name+' и '+drink.name.toLowerCase()+'\n'+
  (order==='waiting'?food.stock+' для очага.':order==='cooked'?'Блюдо готово к подаче.':'Заказ оплачен.')+
  '\n\nВ запасе ещё порций — '+reserve+'. '+(reserve?'Следующий гость войдёт, когда освободится стол.':'После ухода гостя можно пополнить запасы.'));
 if(served)return market();
 popup('Ларь · '+cash+' сер.','Закупить припасы','Картофель и морковь — 2 сер.\nКружка эля — 1 сер.\n\nХватит на один заказ. Бром впустит гостя и подаст ему эль.',
  'Купить за 3 сер.',()=>purchase(0,1));
}
function cook(){
 const {food,drink}=menu();
 if(order!=='waiting')return popup('Кухня','Очаг',order==='cooked'?'Отнеси готовое блюдо к столу.':
  order==='eating'?'Пока гость обедает, можно погреться у огня.':'Котелок пуст. Закупи припасы в ларе у правой стены.');
 popup('Кухня · 1 порция',food.name,food.stock+' есть в запасе.\n\n'+food.name+' · '+food.price+' сер.\n'+drink.name+' · '+drink.price+' сер.\nНапиток подаст Бром.',
 'Приготовить',()=>{
  if(order!=='waiting')return;
  order='cooked';goal();saveGame();
 });
}
function serve(){
 if(entering())return popup('Первый зал','Стол занят','Дай гостю присесть за стол.');
 if(leaving())return popup('Первый зал','До встречи','Заказ оплачен. Гость идёт к выходу.');
 const {food,drink,total,cost}=menu(),runner=isCourier();
 const name=runner?'Гонец':'Ремесленник';
 if(order==='waiting')return popup('Гость',name,(runner?'— С рассвета на ногах. Успею поесть до следующей заставы?':'— У вас так пахнет очагом, что я с улицы свернул.')+' Мне бы '+food.acc+'.');
 if(order!=='cooked')return popup('Первый зал',name,'Гость обедает. Заказ оплачен.');
 order='eating';cash+=total;served++;departure=Date.now()+9000;
 if(bundle)sales[bundle-1]++;
 goal();saveGame();
 popup('Получено '+total+' сер.',served===1?'Первая выручка':'Заказ оплачен',
  (runner?'— Теперь и до северных ворот добегу. Спасибо, хозяин!':'— Вот это другое дело! Скажу ребятам в мастерской, что у вас снова кормят.')+
  '\n\n'+food.name+' +'+food.price+' · '+drink.name+' +'+drink.price+'\nПрипасы −'+cost+' · Прибыль '+(total-cost)+' сер.\nВ кошельке '+cash+' сер.'+
  (served===1?'\n\nВ ларе теперь можно выбрать меню.':reserve?'\nЕщё порций в запасе — '+reserve+'.':''),'К столу');
}
function openLedger(){
 const {food,drink}=menu();
 const stock=reserve+Number(order==='waiting'||order==='cooked');
 const {income,expenses}=accounts(served,sales,bundle,stock);
 const report=task<2?'Ключ от таверны дяди':('От матери +'+prices.inheritance+' сер.'+(task>=3?'\nРемонт −'+prices.repair+' сер.':''));
 popup('Кошелёк · '+cash+' сер.','Книга хозяина',report+(task===5?
  '\n\n'+(order==='empty'?'Ларь пуст':food.name+' · '+drink.name+'\n'+(order==='waiting'?'У очага':order==='cooked'?'Готово к подаче':'Оплачено')+' · В запасе ещё '+reserve)+
  '\nЗаказов оплачено — '+served+'\nВыручка +'+income+' сер.\nЗакупки −'+expenses+' сер.':'')+
  '\n\n'+(saved?'Прогресс сохраняется в этом браузере.':'Сохранение недоступно.'),'Закрыть');
}
$('#ledger').onclick=openLedger;
$('#guide').onclick=()=>{
 popup('Blackcrown Inn','Управление',inside?
 'Коснись пола, чтобы пройти. В ларе справа покупай продукты и напитки. Нажми на очаг, затем на гостя. Бром сам подаст напитки. После первого заказа выбери меню в ларе. Свободный табурет можно занять.':
 'Коснись земли, чтобы идти. Нажми на предмет, и герой сам подойдёт. Золотой ромб показывает цель. Нажми на кошелёк, чтобы открыть книгу хозяина.',
 hints?'Скрыть метки':'Показать метки',()=>{hints=!hints;saveGame()});
 $('#reset').hidden=false;$('#files').hidden=false;
};
$('#reset').onclick=()=>{
 dlg.close();
 popup('Новая игра','Начать заново?','Сохранение в этом браузере будет удалено. Герой снова окажется у ворот.','Удалить прогресс',()=>{
  try{localStorage.removeItem(saveKey)}catch{}
  ready=false;location.reload();
 });
 $('#back').textContent='Отмена';
};
$('#backup').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(gameData())],{type:'application/json'}));
 link.download='Blackcrown-Inn.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
$('#restore').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(!file)return;
 try{
  if(file.size>8192)throw Error();
  const data=JSON.parse(await file.text());
  if(!valid(data))throw Error();
  dlg.close();
  popup('Сохранение','Загрузить игру?','В файле '+data.cash+' сер., заказов выполнено — '+data.served+'. Текущая игра будет заменена.', 'Загрузить',()=>{
   try{
    localStorage.setItem(saveKey,JSON.stringify(data));
    ready=false;location.reload();
   }catch{popup('Сохранение','Не удалось загрузить','Проверь, разрешено ли браузеру хранить данные.') }
  });
  $('#back').textContent='Отмена';
 }catch{
  dlg.close();
  popup('Сохранение','Файл не подходит','Выбери сохранение Blackcrown Inn. Текущая игра не изменилась.');
 }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()});
window.addEventListener('pagehide',saveGame);
// Small original pixel icons, drawn in logical game coordinates.
const icons={
 roast:['.........ww.','........wwww','...kkkk.kw..','..kgaookk...','.kggoaook...','.kaoaaoak...','..kaoaak....','wkkbbbkkwww.','.sssssssss..','..kkkkkkk...'],
 cider:['..kkkkkk..','..kwwwwk..','..kggggkkk','..krogrk.k','..krorrk.k','..krorrkkk','..krrrrk..','..kssssk..','..kkkkkk..'],

 mug:['.wwwwww...','wwwwwwww..','kggggggkkk','kgagagak.k','kgaaagak.k','kgaaagak.k','kgaaagakkk','kgagagak..','kssssssk..','.kkkkkk...'],
 soup:['...w...w....','..w...w.....','...w...w....','..kkkkkkkk..','.kggoggagok.','kgogggoggagk','kssssssssssk','.kbbbbbbbbk.','..kbaaabbk..','...kkkkkk...']
};
const palette={r:'#b32919',k:'#291813',a:'#b87737',b:'#79432e',s:'#f6c684',g:'#f9a22c',o:'#d44e1b',w:'#fff4ce'};
function icon(name,cx,cy,size){
 const rows=icons[name];
 rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
  if(ch==='.')return;
  ctx.fillStyle=palette[ch];ctx.fillRect(Math.round(cx+(i-row.length/2)*size),Math.round(cy+(j-rows.length/2)*size),size,size);
 }));
}
function drawOrder(){
 if(order==='empty'||leaving())return;
 if(order==='cooked')icon(menu().food.icon,x+20,y-38,2);
 if(entering())return;
 if(Date.now()>=arrivedAt+pour||order==='eating')icon(menu().drink.icon,194,467,2);
 if(order==='eating')icon(menu().food.icon,164,469,2);
 else{
  ctx.fillStyle='#171d1ff5';ctx.strokeStyle=order==='cooked'?'#ffcd68':'#b99058';ctx.lineWidth=2;
  ctx.beginPath();ctx.roundRect(94,385,54,44,10);ctx.fill();ctx.stroke();
  icon(menu().food.icon,121,407,3);
 }
}
