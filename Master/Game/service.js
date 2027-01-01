const prices={inheritance:10,repair:5};
const saveKey='blackcrown-inn:game';
const foods=[
 {name:'Похлёбка',acc:'похлёбку',stock:'Картофель и морковь',icon:'soup',cost:2,price:5},
 {name:'Жаркое',acc:'жаркое',stock:'Мясо и лук',icon:'roast',cost:4,price:8},
 {name:'Рыба',acc:'рыбу',stock:'Окунь и соль',icon:'fish',cost:3,price:6}
];
const drinks=[
 {name:'Эль',icon:'mug',cost:1,price:1},
 {name:'Сидр',icon:'cider',cost:2,price:3},
 {name:'Квас',icon:'kvass',cost:1,price:2}
];
const names=['Ремесленник','Гонец','Рыбак','Травница','Купец','Стражница'];
let cash=0,served=0,saved=true,chair=0,lastPhase='';
let tables=[null,null],stock=[],sales=Array(36).fill(0);
const waiting=g=>g?.state==='waiting';
const cooked=g=>g?.state==='cooked';
const paid=g=>g?.state==='eating';
function accounts(d){
 let income=0,expenses=0;
 d.sales.forEach((n,i)=>{
  income+=n*menu(i).total;
  expenses+=n*menu(i).cost;
 });
 for(const i of d.stock)expenses+=menu(i).cost;
 for(const g of d.tables)if(g&&!paid(g))expenses+=covers(g)*menu(g.item).cost;
 return {income:income+(d.interior?.sold||0)+(d.bar?.income||0),expenses:expenses+(d.interior?.spent||0)+(d.bar?.cost||0)+storedCost(d.store)+furnishingCost(d.furniture)+(d.build?.paid||0)};
}
function gameData(){
 return {version:12,interior,bar,kitchenOpen,inKitchen,store,...(testing?{grant}:{}),club,legacy,district,build,upper,pantry,snapGrid,starters,decor,furniture,shift,task,inside,x,y,face,sitting,chair,hints,cash,served,tables,stock,sales};
}
function upgrade(data){
 const q=beforeDistrict(data);
 const d=q?.version===7?{...q,version:8,district:{tips:0,done:[]}}:q;
 const old=d?.version===8?{...d,version:9,legacy:blankLegacy()}:d;
 const v10=old?.version===9?{...old,version:10,club:blankClub()}:old;
 const v11=v10?.version===10?{...v10,version:11,store:emptyStore()}:v10;
 return v11?.version===11?{...v11,version:12,kitchenOpen:false,inKitchen:false}:v11;
}
function beforeDistrict(data){
 const d=beforeExpansion(data);
 return d?.version===6?{...d,version:7,build:null,upper:0,pantry:false}:d;
}
function beforeExpansion(data){
 const d=beforeBarrels(data);
 if(d?.version!==5||!Array.isArray(d.furniture)||d.furniture.length>18)return d;
 const next={...d,version:6};
 if(validFurniture(next))return next;
 // Grow old barrels into empty floor only. Keep other furniture and the player's balance intact.
 const displaced=[];
 next.furniture=d.furniture.map((p,i)=>{
  if(p?.id!==1||!Number.isInteger(p.u)||!Number.isInteger(p.v)||p.u<0||p.u>512||p.v<0||p.v>768)return p;
  displaced.push(i);
  return {...p,u:null,v:null};
 });
 if(!validFurniture(next))return d;
 for(const i of displaced){
  const old=d.furniture[i],p=next.furniture[i];
  const options=[[old.u,old.v]];
  for(let v=304;v<=688;v+=32)for(let u=64;u<=448;u+=32)options.push([u,v]);
  const distance=([u,v])=>(u-old.u)**2+(v-old.v)**2;
  for(const [u,v] of options.sort((a,b)=>distance(a)-distance(b))){
   p.u=u;p.v=v;
   if(!solve([...next.starters,...next.furniture]).error)break;
   p.u=p.v=null;
  }
 }
 return next;
}
function beforeBarrels(data){
 const d=beforeLayout(data);
 if(d?.version!==4||!Array.isArray(d.furniture))return d;
 const pieces=d.furniture.map(p=>p&&({...p,r:0,...(p.id===3&&p.u!==null?{u:408,v:560}:{})}));
 return {...d,version:5,starters:originalTables(),snapGrid:true,furniture:pieces};
}
function beforeLayout(data){
 const d=legacySave(data);
 if(d?.version===4&&d.decor===undefined)return {...d,decor:[0,0]};
 if(d?.version!==3)return d;
 if(!Array.isArray(d.sales)||d.sales.length!==9)return null;
 return {...d,version:4,decor:[0,0],furniture:[],shift:firstDay(),sales:[...d.sales,...Array(27).fill(0)]};
}
function legacySave(d){
 if(!d||![1,2].includes(d.version))return d;
 const map=[0,1,3,4],old=d.version===1;
 const i=old?0:d.bundle,r=old?0:d.reserve,counts=old?[0,0,0]:d.sales;
 if(![0,1,2,3].includes(i)||![0,1,2].includes(r)||!Array.isArray(counts)||counts.length!==3||
   !['empty','waiting','cooked','eating'].includes(d.order)||(d.order==='empty'&&r))return null;
 const sold=Array(9).fill(0);
 counts.forEach((n,j)=>sold[map[j+1]]=n);
 sold[0]=d.served-counts.reduce((a,b)=>a+b,0);
 const guest=d.order==='empty'?null:{state:d.order,item:map[i],kind:(d.served-Number(d.order==='eating'))%2,
  arrivedAt:d.arrivedAt??0,departure:d.departure};
 return {...d,version:3,chair:0,tables:[guest,null],stock:Array(r).fill(map[i]),sales:sold};
}
function valid(data){
 const d=upgrade(data);
 const item=i=>Number.isInteger(i)&&i>=0&&i<36;
 if(!d||d.version!==12||!validExpansion(d)||!validFurniture(d)||!Array.isArray(d.decor)||d.decor.length!==2||!d.decor.every(i=>[0,1,2,3].includes(i))||!Number.isInteger(d.task)||d.task<0||d.task>5||
  !Number.isSafeInteger(d.cash)||d.cash<0||!Number.isSafeInteger(d.served)||d.served<0||d.served>1e9||
  !Array.isArray(d.sales)||d.sales.length!==36||d.sales.some(n=>!Number.isInteger(n)||n<0)||
  d.sales.reduce((a,b)=>a+b,0)!==d.served||!Array.isArray(d.stock)||d.stock.length>24||!d.stock.every(item)||
  !Array.isArray(d.tables)||d.tables.length!==2+d.furniture.filter(p=>smallTable(p.id)&&p.u!==null).length||
  !Number.isInteger(d.chair)||d.chair<0||d.chair>=d.tables.length||
  typeof d.inside!=='boolean'||typeof d.hints!=='boolean'||typeof d.sitting!=='boolean'||
  (d.sitting&&(!d.inside||d.tables[d.chair]))||
  (d.task<5&&(d.inside||d.served||d.stock.length||d.tables.some(Boolean))))return false;
 const limit=Date.now()+60000;
 for(const g of d.tables)if(g!==null&&(!g||!item(g.item)||!Number.isInteger(g.kind)||g.kind<0||g.kind>=names.length||
  !(waiting(g)||cooked(g)||paid(g))||!Number.isFinite(g.arrivedAt)||g.arrivedAt>limit||
  !Number.isFinite(g.departure)||g.departure>limit||(paid(g)&&(!d.sales[g.item]||g.departure<=0))))return false;
 if(typeof d.inKitchen!=='boolean'||typeof d.kitchenOpen!=='boolean'||(d.kitchenOpen&&!d.served)||
  (d.inKitchen&&(!d.kitchenOpen||d.upper||!d.inside||d.sitting))||
  !validStore(d)||(!d.kitchenOpen&&d.tables.filter(cooked).length>1)||d.tables.filter(paid).length>d.served)return false;
 const {income,expenses}=accounts(d);
 if(testing?!Number.isSafeInteger(d.grant)||d.grant<0:d.grant!==undefined)return false;
 return validInterior(d)&&validShift(d)&&validParties(d)&&validLegacy(d)&&validDistrict(d)&&validClub(d)&&d.cash===(d.grant||0)+d.club.coins+(d.task>=2?10:0)-(d.task>=3?5:0)+income+d.district.tips-expenses;
}
let protectSave=false;
function saveGame(){
 if(!ready||protectSave)return;
 syncGifts();
 const data=gameData();
 try{
  writeSlot(data);
  saved=true;
 }catch{saved=false}
 $('#warning').hidden=saved;
}
function restore(){
 try{
  const data=JSON.parse(readSlot());
  if(!data)return;
  if(!valid(data))throw Error();
  const d=upgrade(data);
  ({interior=newInterior(),bar=emptyBar(),grant=0,kitchenOpen,store,club,legacy,district,build,pantry,snapGrid,starters,decor,furniture,shift,task,cash,served,tables,stock,sales,hints,chair}=d);
  installLayout();
  setLevel(renovated()?2:task===5?1:0);
  if(d.inside)changeScene(true);
  if(d.inKitchen)enterKitchen();
  if(d.upper)enterFloor(d.upper,true);
  if(Number.isFinite(d.x)&&Number.isFinite(d.y)&&walk(d.x,d.y)){
   x=d.x;y=d.y;face=[0,1,2,3].includes(d.face)?d.face:1;
  }
  sitting=d.sitting;
 }catch{
  protectSave=true;saved=false;
  $('#warning').textContent='Сохранение не прочитано. Автозапись остановлена. Загрузи копию через меню.';
  $('#warning').hidden=false;
 }
}
function targetTable(){
 const i=tables.findIndex(cooked);
 if(i>=0)return i;
 const j=tables.findIndex(waiting);
 return j>=0?j:Math.max(0,tables.findIndex(Boolean));
}
function serviceGoal(){
 if(legacy.stage==='arrival')return 'Кто-то открыл дверь…';
 if(legacy.stage==='intro'||legacy.stage==='choice')return 'Поговори с Весперой у стойки';
 if(evening()&&legacy.stage==='meeting')return 'Встреча · Подойди к Веспере';
 if(shift.mode==='closed')return 'Нажми на часы · Итоги дня';
 if(sitting)return 'Коснись пола, чтобы встать';
 const i=targetTable(),g=tables[i];
 if(!g&&atBar())return bar.paid===barSeats()?'Бром получил оплату за напитки':'Бром обслуживает гостей';
 if(!g&&portions()&&rationed())return 'Лимит смены · Измени в ларе или закрой день';
 if(!g&&shelves()&&!available())return store.cups.length?'Ларь · Не хватает продуктов':'Ларь · Нужны напитки';
 if(!g)return served?'Выбери меню в ларе':'Открой ларь справа от очага';
 if(cooked(g))return 'Отнеси '+menu(g.item).food.acc+' · Стол '+(i+1);
 if(entering(g)&&g.party)return 'Компания идёт к столу '+(i+1);
 if(entering(g))return 'Гость идёт к столу '+(i+1);
 if(tables.filter(waiting).length>3)return 'Заказов · '+tables.filter(waiting).length+' · Выбери блюдо';
 if(tables.filter(waiting).length===3)return 'Три заказа · Коснись метки блюда';
 if(waiting(g))return tables.filter(waiting).length>1?'Два заказа · Коснись метки блюда':'Приготовь '+menu(g.item).food.acc+(kitchenOpen?' на кухне':' у очага');
 return leaving(g)?'Гость уходит':'Заказ оплачен · +'+(covers(g)*menu(g.item).total+(g.invited?gratuity:0))+' сер.';
}
// Only one visitor uses the doorway at a time. Stock is reserved on entry.
function updateService(){
 const now=Date.now();
 let changed=false;
 updateBar(now);
 tables.forEach((g,i)=>{
  if(paid(g)&&now>=g.departure){tables[i]=null;changed=true}
 });
 const i=freeSeat();
 if(shift.mode==='closing')finishDay();
 if(!sample&&!plan&&!arranging&&!(dlg.open&&dlg.querySelector('.requests,.invitation,.barPlan,.counterChoices'))&&shift.mode==='open'&&inside&&!upper&&i>=0&&(stock.length||(!dlg.open&&!rationed()&&portions()))&&!doorwayBusy(now)){
  const pool=served>=3||tables.length>3?names.length:3;
  let kind=(served+tables.filter(g=>g&&!paid(g)).length)%pool;
  while(tables.some(g=>g?.kind===kind))kind=(kind+1)%pool;
  if(stock.length)admit(i,kind,stock.shift(),now);
  else{
   const item=nextRaw();
   reserveRaw(item);
   admit(i,kind,item,now);
  }
  changed=true;
 }
 const phase=(atBar(now)?'bar':'')+tables.map(g=>entering(g)?'in':leaving(g)?'out':g?.state).join('|');
 if(changed||phase!==lastPhase){lastPhase=phase;goal()}
 if(changed)saveGame();
 if(dlg.open&&dlg.querySelector('.requests')&&now-lastBoardRefresh>300){lastBoardRefresh=now;refreshNotices()}
}
function purchase(items){
 const cost=items.reduce((sum,i)=>sum+menu(i).cost,0);
 if(cash<cost||stock.length+shelves()+items.length>capacity())return;
 cash-=cost;stock.push(...items);updateService();goal();saveGame();
}
function market(choice=0,count=1){
 popup('Ларь · '+cash+' сер. · Запас '+available(),'Меню таверны','','Купить',()=>purchase(items()));
 const box=$('#market');
 box.hidden=false;box.replaceChildren();
 function items(){
  return (count===5?[0,4,8]:count===4?[0,8]:Array(count).fill(choice)).map(i=>offer(i));
 }
 function group(title,options,read,write){
  const label=document.createElement('small'),row=document.createElement('div');
  label.textContent=title;box.append(label,row);
  options.forEach((name,i)=>{
   const button=document.createElement('button');
   button.textContent=name;
   if(title!=='Порции')button.prepend(plate(i+(title==='Блюдо'?0:3)));
   button.onclick=()=>{write(i);refresh()};
   row.append(button);
  });
  return ()=>[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===read())));
 }
 const terms=document.createElement('button');
 terms.className='terms';
 terms.textContent=suppliers[shift.vendor]+' · '+(shift.rate?'+1':'цены')+' ›';
 terms.onclick=()=>{dlg.close();tradePanel([choice,count])};
 const links=ui('div','supplyLinks'),bulk=ui('button','bulk','Запас на дни ›');
 bulk.onclick=()=>{dlg.close();provisionPanel()};
 links.append(bulk,terms);box.append(links);
 const groups=[
  group('Блюдо',foods.map(f=>f.name),()=>count>=4?-1:choice%3,i=>{choice=choice-choice%3+i;if(count>=4)count=1}),
  group('Бром подаст',drinks.map(d=>d.name),()=>count>=4?-1:Math.floor(choice/3),i=>{choice=choice%3+3*i;if(count>=4)count=1}),
  group('Порции',tables.length>=3?['1','2','3','Дуэт','Трио']:['1','2','3','Дуэт'],()=>count-1,i=>count=i+1)
 ];
 const summary=document.createElement('output');
 box.append(summary);
 function refresh(){
  groups.forEach(update=>update());
  const {food,drink}=menu(offer(choice));
  const cost=items().reduce((s,i)=>s+menu(i).cost,0);
  const total=items().reduce((s,i)=>s+menu(i).total,0);
  summary.innerText=(count===5?'Три блюда · Эль, сидр и квас\nПохлёбка, жаркое и рыба':count===4?'Два разных заказа\nПохлёбка с элем, рыба с квасом':
   food.stock+' · '+food.cost*count+' сер.\n'+drink.name+' · '+drink.cost*count+' сер.')+
   '\nВыручка '+total+' · Прибыль '+(total-cost)+' сер.';
  const full=stock.length+shelves()+items().length>capacity();
  $('#ok').disabled=cash<cost||full;
  $('#ok').textContent=full?'В ларе мало места':cash<cost?'Не хватает '+(cost-cash)+' сер.':'Купить за '+cost+' сер.';
 }
 refresh();
}
function supplies(){
 if(shift.mode!=='open')return shiftPanel();
 if(served)return market();
 if(tables.some(Boolean))return popup('Ларь','Запасы','Припасы для первого гостя уже куплены. После расчёта откроется меню.');
 popup('Ларь · '+cash+' сер.','Закупить припасы','Картофель и морковь — 2 сер.\nКружка эля — 1 сер.\n\nБром впустит гостя и подаст ему эль.',
  'Купить за 3 сер.',()=>purchase([0]));
}
function cook(preferred){
 const carried=tables.findIndex(cooked);
 if(carried>=0&&(!inKitchen||!tables.some(waiting)))return popup('Кухня','Блюдо готово','Отнеси заказ к столу '+(carried+1)+'.');
 const pending=tables.filter(waiting);
 if(!pending.length)return popup('Кухня',inKitchen?'Плита':'Очаг',available()?(rationed()&&!stock.length?'Лимит выдачи на сегодня исчерпан. Измени его в ларе или закрой смену.':'Ждём нового гостя.'):inKitchen?'Пока нет заказов. Припасы на полках слева.':'Новых заказов нет. Припасы можно купить в ларе справа.');
 let g=pending.includes(preferred)?preferred:pending[0];
 function describe(){
  const {food,drink}=menu(g.item),n=covers(g);
  $('#category').textContent='Стол '+(tables.indexOf(g)+1)+' · '+names[g.kind]+(n>1?' · ×'+n:'');
  $('#heading').textContent=food.name;
  illustration(1);
  panelRows([['Порций',n],['Счёт за стол',n*(food.price+drink.price)+' сер.','profit']],food.stock+' отложены.'+(g.invited?' Чаевые за подачу +2 сер.':''));
  const row=ui('div','extra plateLine');row.append(plate(g.item%3));$('#stats').prepend(row);
 }
 popup('Кухня','','','Приготовить',()=>{
  if(!waiting(g)||!tables.includes(g)||(!inKitchen&&tables.some(cooked)))return;
  g.state='cooked';goal();saveGame();
 });
 describe();
 if(pending.length>1){
  if(inKitchen)extraAction('Приготовить все · '+pending.length,()=>{
   for(const order of pending)if(tables.includes(order)&&waiting(order))order.state='cooked';
   goal();saveGame();
  });
  const tabs=document.createElement('div');tabs.className='extra kitchenTabs';
  $('#stats').before(tabs);
  const buttons=pending.map(order=>{
   const button=document.createElement('button');
   const title=document.createElement('strong');
   title.textContent='Стол '+(tables.indexOf(order)+1);
   button.append(plate(order.item%3),title,menu(order.item).food.name);
   button.onclick=()=>{g=order;describe();select()};
   tabs.append(button);
   return button;
  });
  function select(){
   const current=pending.indexOf(g);
   buttons.forEach((button,j)=>{
    button.setAttribute('aria-pressed',j===current);
    button.id=j===(current+1)%buttons.length?'otherOrder':'';
   });
  }
  select();
 }
}
function serve(i=0){
 const g=tables[i];
 if(!g)return popup('Первый зал','Свободный стол','Купи припасы в ларе справа.');
 if(entering(g))return popup('Стол '+(i+1),'Гость в пути','Дай гостю присесть за стол.');
 if(paid(g))return popup('Стол '+(i+1),names[g.kind],leaving(g)?'Гость идёт к выходу.':'Заказ оплачен.');
 const {food,drink,...quote}=menu(g.item), n=covers(g);
 const total=n*quote.total,cost=n*quote.cost,points=n*quote.points;
 if(waiting(g)){
  if(n>1)return popup('Стол '+(i+1),'Компания · '+n+' чел.',food.name+' и '+drink.name.toLowerCase()+' на каждого. Общий счёт '+total+' сер.');
  const other=tables.findIndex(cooked);
  if(other>=0)return popup('Стол '+(i+1),'Другое блюдо','Этот заказ ждут за столом '+(other+1)+'.');
  const line=g.kind>=3?tales[g.kind-3][(shift.day-1)%2]:['— С самого утра у горна.','— С рассвета на ногах.','— Сегодня на реке такой ветер!'][g.kind];
  return popup('Стол '+(i+1),names[g.kind],line+' Мне бы '+food.acc+' и '+drink.name.toLowerCase()+'.');
 }
 const bonus=g.invited?gratuity:0;
 if(bonus){district.done.push(g.kind);district.tips+=bonus}
 g.state='eating';cash+=total+bonus;served+=n;sales[g.item]+=n;
 const booked=g.invited&&g.kind===4&&legacy.stage==='work'&&legacy.path==='law';
 if(booked)legacy.stage='meeting';
 g.departure=Math.max(Date.now()+9000,...tables.filter(t=>paid(t)&&t!==g).map(t=>t.departure+travel+settle));
 goal();saveGame();
 const line=g.kind>=3?tales[g.kind-3][2]:['— Скажу ребятам в мастерской, что у вас снова кормят.','— Теперь и до северных ворот добегу. Спасибо, хозяин!','— Вот и согрелся. Пора проверять сети.'][g.kind];
 popup('Стол '+(i+1)+' · '+(g.party?'Компания ×'+n:names[g.kind]),served===1?'Первая выручка':'Заказ оплачен','','В зал');
 const tutorial=booked?' Купец согласился на встречу. Поговори с Весперой после закрытия с 18:00.':served===3?' Слева от фонаря появилась доска с просьбами гостей.':
  served===1?' Слева от стойки открылась кухня. В ларе доступны «Дуэт» и запас на дни.':'';
 panelRows([[food.name,'+'+n*food.price+' сер.'],[drink.name,'+'+n*drink.price+' сер.'],
  ...(bonus?[['Чаевые','+'+bonus+' сер.','profit']]:[]),
  ['Получено','+'+(total+bonus)+' сер.','profit'],['Себестоимость',cost+' сер.'],
  [bonus?'Прибыль с чаевыми':'Прибыль',(total+bonus-cost)+' сер.','profit'],
  ['Репутация','+'+points],['В кошельке',cash+' сер.']],line+tutorial);
 plateLine(g.item);
}
function openLedger(page='home'){
 const {income,expenses}=accounts(gameData());

 const lines=tables.map((g,i)=>{
  const label='Стол '+(i+1)+' · ';
  if(!g)return label+(sitting&&chair===i?'Хозяин':'Свободен');
  if(paid(g))return label+'Оплачен';
  const {food,drink}=menu(g.item);
  return label+(g.party?'×'+g.party+' · ':'')+food.name+(cooked(g)?' · На подносе':'');
 });
 // Reserved ingredients stay in the pantry until the player cooks.
 const stores=foods.map(f=>{
  const free=stock.filter(i=>menu(i).food===f).length;
  const held=tables.reduce((n,g)=>n+(waiting(g)&&menu(g.item).food===f?covers(g):0),0);
  return free+held?f.stock+' × '+(free+held)+(held?' (в заказах '+held+')':''):null;
 }).filter(Boolean);
 for(const d of drinks){
  const n=stock.filter(i=>menu(i).drink.icon===d.icon).length;
  if(n)stores.push(d.name+' × '+n);
 }
 popup('Кошелёк · '+cash+' сер.','Книга хозяина','','Закрыть');
 const savedText=saved?'Сохранено в этом браузере':'Автосохранение недоступно';
 const rows=task<2?['Ключ от таверны дяди']:[['От матери','+10 сер.','profit']];
 if(task>=3)rows.push(['Ремонт','−5 сер.','expense']);
 if(task!==5)return panelRows(rows,savedText);
 ledgerTabs(page);
 if(page==='home'){
  ledgerHome();
   const hintsByStage={hidden:fame()<10?'Репутация '+fame()+' / 10':'Закрой смену с 18:00 и зайди в зал',
    arrival:'Стук в дверь',intro:'Поговори с гостьей у стойки',choice:'Поговори с Весперой',later:'Решение отложено',
    work:legacy.path==='law'?'Обслужи купца по просьбе с доски':'Спроси Брома о чёрной короне',
    meeting:'Встреча после закрытия с 18:00',done:'Зацепка · Северный брод'};
  const goalText=renovated()?'Наследие дяди · '+hintsByStage[legacy.stage]:
   served?'Репутация · '+standing():'Загляни в ларь у правой стены.';
  panelRows([],saved?goalText:'Автосохранение недоступно');
  return;
 }
 if(page==='cash'){
  rows.push(['Выручка','+'+income+' сер.','profit'],['Закупки','−'+(expenses-(build?.paid||0)-furnishingCost(furniture))+' сер.','expense']);
  if(interior.sold)rows.push(['Из них за декор','+'+interior.sold+' сер.']);
  if(testing&&grant)rows.push(['Тестовые деньги','+'+grant+' сер.']);
  if(club.coins)rows.push(['Клубные взносы','+'+club.coins+' сер.','profit']);
  if(district.tips)rows.push(['Чаевые','+'+district.tips+' сер.','profit']);
  if(build)rows.push(['Ремонт этажа','−'+build.paid+' сер.','expense']);
  if(furniture.length)rows.push(['Мебель','−'+furnishingCost(furniture)+' сер.','expense']);
  rows.push(['Обслужено за столами',served]);
  if(bar.day){
   rows.push(['У стойки',bar.guests+' чел.'],['Выручка Брома',bar.income+' сер.']);
   if(queuedRounds())rows.push(['Предоплата в закупках',barDeposit(gameData())+' сер.']);
  }
  return panelRows(rows,savedText);
 }
 if(page==='chest'){
  if(shelves()&&served){
   const rows=[['Запас на дни',portions()+' порц.'],['Выдано за смену',store.used+(store.limit?' / '+store.limit:'')]];
   for(let j=0;j<3;j++){
    const i=2*j;
    rows.push([ingredients[i]+' / '+ingredients[i+1].toLowerCase(),store.bins[i]+' / '+store.bins[i+1]]);
   }
   for(let j=0;j<3;j++)rows.push([drinks[j].name,store.cups.filter(v=>cupKind(v)===j).length]);
   rows.push(['Быстрые наборы',stock.length]);
   panelRows(rows,'Свободные продукты без уже принятых заказов.');
   if(inside&&!upper&&shift.mode==='open')$('#ok').before(extraAction('Докупить продукты',provisionPanel));
   return;
  }
  panelRows([['Свободно порций',stock.length+' / '+capacity()],...stores.map(line=>line.split(' × '))],
   stores.length?'Ингредиенты для принятых заказов уже отложены.':'Пока пусто. Пополни припасы в ларе.');
  const images=ui('div','plateLine');
  [...foods,...drinks].forEach((item,i)=>{
   if(stores.some(line=>line.startsWith(item.stock||item.name)))images.append(plate(i));
  });
  $('#stats').prepend(images);
  return;
 }
 panelRows(lines.map(line=>{const [key,...rest]=line.split(' · ');return [key,rest.join(' · '),'orderRow']}),
  inside&&!upper?(kitchenOpen?'Коснись заказа, чтобы подойти к плите или гостю.':'Коснись заказа, чтобы подойти к очагу или гостю.'):'Для подачи вернись в зал.');
 if(inside&&!upper){
  const carrying=!kitchenOpen&&tables.some(cooked);
  dlg.querySelectorAll('.orderRow').forEach((row,i)=>{
   const g=tables[i];
   if(!g||paid(g))return;
   const button=document.createElement('button');
   button.className='orderRoute';
   button.disabled=carrying&&!cooked(g);
   const name=document.createElement('strong'),action=document.createElement('span');
   name.textContent='Стол '+(i+1)+' · '+names[g.kind]+(g.invited?' · +2 сер.':'');
   action.textContent=(g.party?'×'+g.party+' · ':'')+menu(g.item).food.name+'   ·   '+
    (cooked(g)?'Подать ›':carrying?'Поднос занят':kitchenOpen?'К плите ›':'К очагу ›');
   button.append(name,action);
   button.onclick=()=>{
    if(tables[i]!==g||paid(g))return;
    dlg.close();
    if(cooked(g)){
     if(inKitchen)exitKitchen();
     goHall(desks[i]);
    }
    else if(inKitchen)kitchenGo(1,g);
    else if(kitchenOpen)kitchenDoor(g);
    else goHall(3,null,null,g);
   };
   row.replaceWith(button);
  });
 }
}
$('#ledger').onclick=()=>openLedger();
$('#guide').onclick=()=>{
 if(testing)return cheatPanel();
 popup('Blackcrown Inn','Управление',upper?'Коснись двери для перехода. Выбери назначение комнаты через книгу хозяина. Переноси вещи между этажами через хранение. Для подачи блюда спустись в зал.':inside?
 kitchenOpen?'Коснись заказа, чтобы пройти на кухню. Плита готовит одно блюдо или сразу все. Заказы с галочкой можно разносить в любом порядке. На столе лежат рецепты, полки и ларь открывают общий запас.':
 'Ларь — закупка. Очаг — готовка. Для подачи коснись гостя. Бром разносит напитки.\n\nКошелёк — заказы и управление залом. Часы — завершение смены.':
 'Коснись земли, чтобы идти. Нажми на предмет, и герой сам подойдёт. Золотой ромб показывает цель. Нажми на кошелёк, чтобы открыть книгу хозяина.',
 hints?'Скрыть метки':'Показать метки',()=>{hints=!hints;saveGame()});
 extraAction('Читы · Тестовая копия',cheatPanel);
 $('#reset').hidden=false;$('#files').hidden=false;
};
$('#reset').onclick=()=>{
 if(testing)return;
 dlg.close();
 popup('Новая игра','Начать заново?','Сохранение в этом браузере будет удалено. Герой снова окажется у ворот.','Удалить прогресс',()=>{
  try{localStorage.removeItem(saveKey)}catch{}
  ready=false;location.reload();
 });
 $('#back').textContent='Отмена';
};
$('#backup').onclick=()=>{
 if(testing)return;
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(gameData())],{type:'application/json'}));
 link.download='Blackcrown-Inn.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
$('#restore').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';
 if(testing||!file)return;
 try{
  if(file.size>8192)throw Error();
  const data=JSON.parse(await file.text());
  if(!valid(data))throw Error();
  dlg.close();
  popup('Сохранение','Загрузить игру?','В файле '+data.cash+' сер., заказов выполнено — '+data.served+'. Текущая игра будет заменена.', 'Загрузить',()=>{
   try{
    writeSlot(data);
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
