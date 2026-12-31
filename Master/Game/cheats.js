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
 switchSlot({...gameData(),task:5,inKitchen:false,inside:true,upper:0,pantry:false,build:{day:1,paid:24,left:0},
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
