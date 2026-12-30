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
const names=['Ремесленник','Гонец','Рыбак'];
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
 for(const g of d.tables)if(g&&!paid(g))expenses+=menu(g.item).cost;
 return {income,expenses:expenses+furnishingCost(d.furniture)+(d.build?.paid||0)};
}
function gameData(){
 return {version:7,build,upper,pantry,snapGrid,starters,decor,furniture,shift,task,inside,x,y,face,sitting,chair,hints,cash,served,tables,stock,sales};
}
function upgrade(data){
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
 if(!d||d.version!==7||!validExpansion(d)||!validFurniture(d)||!Array.isArray(d.decor)||d.decor.length!==2||!d.decor.every(i=>[0,1,2,3].includes(i))||!Number.isInteger(d.task)||d.task<0||d.task>5||
  !Number.isSafeInteger(d.cash)||d.cash<0||!Number.isSafeInteger(d.served)||d.served<0||d.served>1e9||
  !Array.isArray(d.sales)||d.sales.length!==36||d.sales.some(n=>!Number.isInteger(n)||n<0)||
  d.sales.reduce((a,b)=>a+b,0)!==d.served||!Array.isArray(d.stock)||d.stock.length>24||!d.stock.every(item)||
  !Array.isArray(d.tables)||d.tables.length!==(d.furniture.some(p=>p.id===3&&p.u!==null)?3:2)||
  !Number.isInteger(d.chair)||d.chair<0||d.chair>=d.tables.length||
  typeof d.inside!=='boolean'||typeof d.hints!=='boolean'||typeof d.sitting!=='boolean'||
  (d.sitting&&(!d.inside||d.tables[d.chair]))||
  (d.task<5&&(d.inside||d.served||d.stock.length||d.tables.some(Boolean))))return false;
 const limit=Date.now()+60000;
 for(const g of d.tables)if(g!==null&&(!g||!item(g.item)||![0,1,2].includes(g.kind)||
  !(waiting(g)||cooked(g)||paid(g))||!Number.isFinite(g.arrivedAt)||g.arrivedAt>limit||
  !Number.isFinite(g.departure)||g.departure>limit||(paid(g)&&(!d.sales[g.item]||g.departure<=0))))return false;
 if(d.tables.filter(cooked).length>1||d.tables.filter(paid).length>d.served)return false;
 const {income,expenses}=accounts(d);
 return validShift(d)&&d.cash===(d.task>=2?10:0)-(d.task>=3?5:0)+income-expenses;
}
let protectSave=false;
function saveGame(){
 if(!ready||protectSave)return;
 const data=gameData();
 try{
  localStorage.setItem(saveKey,JSON.stringify(data));
  saved=true;
 }catch{saved=false}
 $('#warning').hidden=saved;
}
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(saveKey));
  if(!data)return;
  if(!valid(data))throw Error();
  const d=upgrade(data);
  ({build,pantry,snapGrid,starters,decor,furniture,shift,task,cash,served,tables,stock,sales,hints,chair}=d);
  installLayout();
  setLevel(renovated()?2:task===5?1:0);
  if(d.inside)changeScene(true);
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
 if(shift.mode==='closed')return 'Нажми на часы · Итоги дня';
 if(sitting)return 'Коснись пола, чтобы встать';
 const i=targetTable(),g=tables[i];
 if(!g)return served?'Выбери меню в ларе':'Открой ларь справа от очага';
 if(cooked(g))return 'Отнеси '+menu(g.item).food.acc+' · Стол '+(i+1);
 if(entering(g))return 'Гость идёт к столу '+(i+1);
 if(tables.filter(waiting).length===3)return 'Три заказа · Выбери у очага';
 if(waiting(g))return tables.filter(waiting).length>1?'Два заказа · Выбери у очага':'Приготовь '+menu(g.item).food.acc+' у очага';
 return leaving(g)?'Гость уходит':'Заказ оплачен · +'+menu(g.item).total+' сер.';
}
// Only one visitor uses the doorway at a time. Stock is reserved on entry.
function updateService(){
 const now=Date.now();
 let changed=false;
 tables.forEach((g,i)=>{
  if(paid(g)&&now>=g.departure){tables[i]=null;changed=true}
 });
 const i=tables.findIndex((g,k)=>!g&&!(sitting&&chair===k));
 if(shift.mode==='closing')finishDay();
 if(!sample&&!plan&&shift.mode==='open'&&inside&&!upper&&stock.length&&i>=0&&!tables.some(g=>entering(g)||paid(g)&&g.departure-now<2*travel+settle)){
  let kind=(served+tables.filter(g=>g&&!paid(g)).length)%names.length;
  while(tables.some(g=>g?.kind===kind))kind=(kind+1)%names.length;
  tables[i]={item:stock.shift(),kind,state:'waiting',arrivedAt:now+travel+settle,departure:0};
  changed=true;
 }
 const phase=tables.map(g=>entering(g)?'in':leaving(g)?'out':g?.state).join('|');
 if(changed||phase!==lastPhase){lastPhase=phase;goal()}
 if(changed)saveGame();
}
function purchase(items){
 const cost=items.reduce((sum,i)=>sum+menu(i).cost,0);
 if(cash<cost||stock.length+items.length>capacity())return;
 cash-=cost;stock.push(...items);updateService();goal();saveGame();
}
function market(choice=0,count=1){
 popup('Ларь · '+cash+' сер. · Запас '+stock.length,'Меню таверны','','Купить',()=>purchase(items()));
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
 terms.textContent=suppliers[shift.vendor]+' · '+(shift.rate?'Кружка +1 сер.':'Обычная цена')+' ›';
 terms.onclick=()=>{dlg.close();tradePanel([choice,count])};
 box.append(terms);
 const groups=[
  group('Блюдо',foods.map(f=>f.name),()=>count>=4?-1:choice%3,i=>{choice=choice-choice%3+i;if(count>=4)count=1}),
  group('Бром подаст',drinks.map(d=>d.name),()=>count>=4?-1:Math.floor(choice/3),i=>{choice=choice%3+3*i;if(count>=4)count=1}),
  group('Порции',tables.length===3?['1','2','3','Дуэт','Трио']:['1','2','3','Дуэт'],()=>count-1,i=>count=i+1)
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
  const full=stock.length+items().length>capacity();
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
function cook(){
 const carried=tables.findIndex(cooked);
 if(carried>=0)return popup('Кухня','Блюдо готово','Отнеси заказ к столу '+(carried+1)+'.');
 const pending=tables.filter(waiting);
 if(!pending.length)return popup('Кухня','Очаг',stock.length?'Ждём нового гостя.':'Новых заказов нет. Припасы можно купить в ларе справа.');
 let g=pending[0];
 function describe(){
  const {food,drink}=menu(g.item);
  $('#category').textContent='Стол '+(tables.indexOf(g)+1)+' · '+names[g.kind];
  $('#heading').textContent=food.name;
  illustration(1);
  panelRows([[food.name,food.price+' сер.'],[drink.name,drink.price+' сер.'],['За заказ',(food.price+drink.price)+' сер.','profit']],food.stock+' отложены. Напиток подаст Бром.');
  plateLine(g.item);
 }
 popup('Кухня','','','Приготовить',()=>{
  if(!waiting(g)||!tables.includes(g)||tables.some(cooked))return;
  g.state='cooked';goal();saveGame();
 });
 describe();
 if(pending.length>1){
  const next=()=>pending[(pending.indexOf(g)+1)%pending.length];
  const button=document.createElement('button');
  button.id='otherOrder';
  function toggleLabel(){
   const alt=next();
   button.textContent='Выбрать стол '+(tables.indexOf(alt)+1)+' · '+menu(alt.item).food.name;
  }
  button.onclick=()=>{g=next();describe();toggleLabel()};
  toggleLabel();$('#back').before(button);
 }
}
function serve(i=0){
 const g=tables[i];
 if(!g)return popup('Первый зал','Свободный стол','Купи припасы в ларе справа.');
 if(entering(g))return popup('Стол '+(i+1),'Гость в пути','Дай гостю присесть за стол.');
 if(paid(g))return popup('Стол '+(i+1),names[g.kind],leaving(g)?'Гость идёт к выходу.':'Заказ оплачен.');
 const {food,drink,total,cost,points}=menu(g.item);
 if(waiting(g)){
  const other=tables.findIndex(cooked);
  if(other>=0)return popup('Стол '+(i+1),'Другое блюдо','Этот заказ ждут за столом '+(other+1)+'.');
  const line=['— С самого утра у горна.','— С рассвета на ногах.','— Сегодня на реке такой ветер!'][g.kind];
  return popup('Стол '+(i+1),names[g.kind],line+' Мне бы '+food.acc+' и '+drink.name.toLowerCase()+'.');
 }
 g.state='eating';cash+=total;served++;sales[g.item]++;
 g.departure=Math.max(Date.now()+9000,...tables.filter(t=>paid(t)&&t!==g).map(t=>t.departure+travel+settle));
 goal();saveGame();
 const line=['— Скажу ребятам в мастерской, что у вас снова кормят.','— Теперь и до северных ворот добегу. Спасибо, хозяин!','— Вот и согрелся. Пора проверять сети.'][g.kind];
 popup('Стол '+(i+1)+' · +'+total+' сер.',served===1?'Первая выручка':'Заказ оплачен',
  line+'\n\n'+food.name+' +'+food.price+' · '+drink.name+' +'+drink.price+'\nПрипасы −'+cost+' · Прибыль '+(total-cost)+' сер.\nРепутация +'+points+' · В кошельке '+cash+' сер.'+
  (served===1?'\n\nВ ларе выбери «Дуэт» для двух заказов. В кошельке открылся магазин мебели.':''),'К столу');
}
function openLedger(){
 const {income,expenses}=accounts(gameData());

 const lines=tables.map((g,i)=>{
  const label='Стол '+(i+1)+' · ';
  if(!g)return label+(sitting&&chair===i?'Хозяин':'Свободен');
  if(paid(g))return label+'Оплачен';
  const {food,drink}=menu(g.item);
  return label+food.name+' и '+drink.name.toLowerCase()+(cooked(g)?' · На подносе':'');
 });
 // Reserved ingredients stay in the pantry until the player cooks.
 const stores=foods.map(f=>{
  const free=stock.filter(i=>menu(i).food===f).length;
  const held=tables.filter(g=>waiting(g)&&menu(g.item).food===f).length;
  return free+held?f.stock+' × '+(free+held)+(held?' (в заказах '+held+')':''):null;
 }).filter(Boolean);
 for(const d of drinks){
  const n=stock.filter(i=>menu(i).drink.icon===d.icon).length;
  if(n)stores.push(d.name+' × '+n);
 }
 popup('Кошелёк · '+cash+' сер.','Книга хозяина','','Закрыть');
 const rows=task<2?['Ключ от таверны дяди']:[['От матери','+10 сер.','profit']];
 if(task>=3)rows.push(['Ремонт','−5 сер.','expense']);
 if(task===5){
  rows.push(['Выручка','+'+income+' сер.','profit'],['Закупки','−'+(expenses-(build?.paid||0))+' сер.','expense']);
  if(build)rows.push(['Ремонт этажа','−'+build.paid+' сер.','expense']);
  if(furniture.length)rows.push(['Из них мебель',furnishingCost(furniture)+' сер.']);
  rows.push(['Оплачено заказов',served],['Репутация',standing()],'Первый зал');
  lines.forEach(line=>{const [key,...rest]=line.split(' · ');rows.push([key,rest.join(' · ')])});
  rows.push(['Запас порций',stock.length+' / '+capacity()]);
  stores.forEach(line=>rows.push(line.split(' × ')));
 }
 panelRows(rows,saved?'Сохранено в этом браузере':'Автосохранение недоступно');
}
$('#ledger').onclick=()=>{openLedger();if(inside&&served&&upper!==1)extraAction(upper?'Мебель для комнаты':'Мебель для зала',()=>shop());
 if(upper)extraAction('Назначение комнаты',roomPanel);
 if(inside&&served&&!upper)extraAction(renovated()?'Подняться наверх':build?'Ремонт · '+remaining():'Смета Рудда',()=>renovated()?goHall(6):estimate());
 if(task===5)extraAction('Отчёт за день',shiftPanel)};
$('#guide').onclick=()=>{
 popup('Blackcrown Inn','Управление',upper?'Коснись двери для перехода. Выбери назначение комнаты через книгу хозяина. Переноси вещи между этажами через хранение. Для подачи блюда спустись в зал.':inside?
 'Коснись пола, чтобы пройти. В ларе справа покупай продукты и напитки. У очага выбери стол. Отнеси блюдо гостю с тем же номером. Бром сам подаст напитки. «Дуэт» даёт два разных заказа. Часы вверху открывают отчёт и управление сменой. Запас виден в кошельке. После первой продажи у Брома можно менять поставщика и цены. Мебель продаётся через кошелёк после первой продажи.':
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
icons.fish=['......w.....','..ggg..gg..g','.gswsggggggg','gsksggsggggg','.ggggagaa..g','...aaaa.....','wwwwwwwwwwww','.ssssssssss.'];
icons.kvass=['...gggg...','...kaak...','..kaaaak..','.kaabbabk.','.ksbbbbbk.','.ksbbbbbk.','.kabbbbbk.','..kkkkkk..'];
function drawTray(){
 const carried=tables.find(cooked);
 if(carried)icon(menu(carried.item).food.icon,x+20,y-38,2);
}
function drawOrder(){
 tables.forEach((g,i)=>{
  if(!g||leaving(g))return;
  const {food,drink}=menu(g.item),{tx,ty,sx,sy,r}=layout.points[i];
  if(cooked(g)&&!sitting)drawTray();
  if(entering(g))return;
  if(Date.now()>=g.arrivedAt+pour||paid(g))icon(drink.icon,tx+12,ty-(i===2?24:29),2);
  if(paid(g))icon(food.icon,tx-12,ty-(i===2?23:27),2);
  else{
   ctx.save();ctx.textAlign='left';ctx.translate(sx,sy-89);
   ctx.fillStyle='#11191bf5';ctx.strokeStyle=cooked(g)?'#ffcd68':'#b99058';ctx.lineWidth=2;
   ctx.beginPath();ctx.roundRect(-38,-21,76,42,9);ctx.fill();ctx.stroke();
   ctx.fillStyle='#ffdc96';ctx.font='bold 20px Georgia';ctx.fillText(String(i+1),-29,7);
   icon(food.icon,8,0,3);ctx.restore();
  }
 });
}
