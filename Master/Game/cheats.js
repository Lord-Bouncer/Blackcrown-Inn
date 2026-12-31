// Temporary QA tools. A test tab uses session storage only, including during pagehide.
const sandboxKey=saveKey+':trial';
const testing=(()=>{try{return sessionStorage.getItem(sandboxKey)!==null}catch{return false}})();
const readSlot=()=>testing?sessionStorage.getItem(sandboxKey):localStorage.getItem(saveKey);
function writeSlot(data){
 if(testing)sessionStorage.setItem(sandboxKey,JSON.stringify(data));
 else localStorage.setItem(saveKey,JSON.stringify(data));
}
let grant=0;
function switchSlot(data){
 try{
  if(data)sessionStorage.setItem(sandboxKey,JSON.stringify(data));
  else sessionStorage.removeItem(sandboxKey);
  ready=false;location.reload();
 }catch{popup('Читы','Нет доступа к памяти','Браузер не разрешил создать тестовую копию.')}
}
function chapterSave(route){
 const shift=firstDay();shift.mode='closed';shift.minute=1140;
 shift.history=[[1,12,72,60,36,0,0]];
 switchSlot({...gameData(),interior:newInterior(),bar:emptyBar(),task:5,inKitchen:false,inside:true,upper:0,pantry:false,build:{day:1,paid:24,left:0},
  legacy:route?{stage:'done',path:route,personal:null}:blankLegacy(),club:blankClub(),
  district:{done:[],tips:0},shift,served:12,sales:[12,...Array(35).fill(0)],cash:17,
  furniture:[],store:emptyStore(),stock:[],tables:[null,null],starters:originalTables(),decor:[0,0],grant:0,
  x:364,y:680,sitting:false,chair:0,face:1,hints:true});
}
function cheatPanel(){
 if(!testing){
  popup('Временный режим','Читы','Создать копию текущей игры в этой вкладке? В ней можно тестировать обе ветки и добавлять деньги. Основное сохранение останется отдельно. Возврат через кнопку «ТЕСТ».','Включить читы',()=>{
   saveGame();switchSlot({...gameData(),grant:0});
  });
  artwork(3);$('#back').textContent='Отмена';return;
 }
 popup('Только в этой вкладке','Читы','Переход к главе заменит тестовую копию. Для пропуска ночи нужен пустой ларь.','Вернуться в основную игру',()=>switchSlot(null));
 artwork(3);
 const tools=document.createElement('div');tools.className='extra trialTools';
 $('#ok').before(tools);
 const action=(title,fn,off=false)=>{
  const button=extraAction(title,fn);button.disabled=off;tools.append(button);
 };
 action('Уровень таверны',testLevels);
 action('+100 серебряных',()=>{grant+=100;cash+=100;goal();saveGame()});
 action('Перейти к 18:00',()=>{tickClock((1080-shift.minute)/2);saveGame()},task!==5||shift.mode!=='open'||shift.minute>=1080);
 action('Закрыть смену',()=>{stopEntry();saveGame()},task!==5||shift.mode!=='open');
 action('Следующий вечер',()=>{nextDay();tickClock(300);stopEntry();saveGame()},shift.mode!=='closed'||stock.length>0||shelves()>0);
 action('Встреча с Весперой',()=>chapterSave(null));
 action('Клуб · Законный путь',()=>chapterSave('law'));
 action('Клуб · Теневой путь',()=>chapterSave('shadow'));
 $('#back').textContent='Продолжить тест';
}
if(testing){
 $('#guide').textContent='ТЕСТ';$('#guide').classList.add('trial');
 $('#guide').setAttribute('aria-label','Читы');
}

function testLevels(){
 if(!testing)return;
 popup('ТЕСТ · I–III','Уровень таверны','Выбор уровня заменит тестовую копию. Основная игра сохранится.','Назад',cheatPanel);
 const list=document.createElement('div');
 list.className='extra trialTools';
 $('#ok').before(list);
 for(const [label,n] of [['I · Двор',0],['II · Первый зал',1],['III · После ремонта',2],['Полная посадка',3]]){
  list.append(extraAction(label,()=>trialStart(n)));
 }
 list.append(extraAction('Интерьер · I–VIII',styleMenu));
 if(task!==5)return;
 const jump=fn=>()=>{
  if(sitting)sit(false);
  changeScene(true);
  fn();goal();saveGame();
 };
 list.append(extraAction('Во двор',jump(()=>changeScene(false))),extraAction('В зал',jump(()=>{})));
 if(kitchenOpen)list.append(extraAction('На кухню',jump(()=>enterKitchen())));
 if(renovated()){
  list.append(extraAction('На площадку',jump(()=>enterFloor(1,true))),
   extraAction(pantry?'В кладовую':'В комнату',jump(()=>enterFloor(2,true))));
 }
}
function trialStart(n,look=0){
 if(!testing)return;
 const open=n>0, complete=n>=2;
 const d={...gameData(),interior:newInterior(),bar:emptyBar(),task:open?5:0,inside:open,upper:0,pantry:false,kitchenOpen:complete,inKitchen:false,
  x:open?364:256,y:open?680:688,face:1,sitting:false,chair:0,hints:true,
  build:complete?{day:1,paid:24,left:0}:null,club:blankClub(),legacy:blankLegacy(),district:{done:[],tips:0},
  shift:firstDay(),grant:0,served:open?12:0,sales:Array(36).fill(0),tables:[null,null],store:emptyStore(),
  furniture:[],decor:[0,0],stock:[],starters:originalTables(),snapGrid:true};
 d.sales[0]=d.served;
 if(n===3)fullHouse(d);
 if(look){
  d.interior.preview=look;
  if(look>=4)fiveTablesDemo(d);
 }
 const {income,expenses}=accounts(d);
 d.grant=Math.max(0,expenses-income);
 d.cash=(open?5:0)+d.grant+income-expenses;
 if(!valid(d))return popup('ТЕСТ','Ошибка','Сценарий не прошёл проверку.');
 switchSlot(d);
}
function fullHouse(d){
 d.furniture=[{id:3,u:404,v:560,r:0}];
 d.tables=[0,4,8].map((item,i)=>({kind:[0,1,2][i],item,party:i===2?2:4,
  state:'waiting',invited:false,arrivedAt:Date.now()-6000,departure:0}));
 d.bar={day:1,start:Date.now()-6000,item:3,guests:3,paid:3,income:9,cost:6};
}
