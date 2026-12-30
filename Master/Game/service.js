// The first recipe and one seat. The economy is deliberately small for playtesting.
const prices = {inheritance:10, repair:5, vegetables:2, ale:1, soup:5, mug:1};
const saveKey='blackcrown-inn:game';
const orderCost=prices.vegetables+prices.ale;
const receipt=prices.soup+prices.mug;
let cash=0, served=0, order='empty', departure=0, saved=true;
let lastPhase='';
function gameData(){
 return {version:1,task,inside,x,y,face,sitting,hints,cash,served,order,departure,arrivedAt};
}
function valid(d){
 if(!d||d.version!==1||!Number.isInteger(d.task)||d.task<0||d.task>5||
    !Number.isSafeInteger(d.cash)||d.cash<0||!Number.isSafeInteger(d.served)||d.served<0||
    !['empty','waiting','cooked','eating'].includes(d.order)||
    (d.task<5&&(d.inside||d.order!=='empty'||d.served))||!Number.isFinite(d.departure)||
    typeof d.inside!=='boolean'||typeof d.hints!=='boolean'||typeof d.sitting!=='boolean')return false;
 const working=['waiting','cooked'].includes(d.order);
 const balance=(d.task>=2?prices.inheritance:0)-(d.task>=3?prices.repair:0)+
  d.served*(receipt-orderCost)-(working?orderCost:0);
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
 if(order==='waiting')return 'Свари похлёбку у очага';
 if(order==='cooked')return 'Отнеси похлёбку гостю';
 if(order==='eating')return 'Гость обедает · +'+receipt+' сер.';
 return served?'Купи припасы для нового гостя':'Открой ларь справа от очага';
}
function updateService(){
 const phase=entering()?'entry':leaving()?'exit':order;
 if(phase!==lastPhase){lastPhase=phase;goal()}
 if(order==='eating'&&Date.now()>=departure){
  order='empty';departure=0;arrivedAt=0;goal();saveGame();
 }
}
function supplies(){
 if(entering())return popup('Ларь','Запасы','Овощи уже в ларе. Бром подаст эль, когда гость сядет.');
 if(leaving())return popup('Ларь','Запасы','Гость направляется к выходу. Через мгновение можно будет заказать припасы.');
 if(order!=='empty')return popup('Ларь','Запасы',order==='waiting'?
  'Картофель и морковь на одну порцию. За эль отвечает Бром. Пора к очагу.':
  'Последние овощи ушли в котелок. Сначала освободи стол для нового гостя.');
 if(cash<orderCost)return popup('Ларь','Мало серебра','На покупку нужно '+orderCost+' серебряных.');
 popup('Ларь · '+cash+' сер.','Закупить припасы','Картофель и морковь — '+prices.vegetables+' сер.\nКружка эля — '+prices.ale+' сер.\n\nХватит на один заказ. Когда припасы будут здесь, Бром впустит гостя и подаст ему эль.',
  'Купить за '+orderCost+' сер.',()=>{
   if(order!=='empty'||cash<orderCost||sitting)return;
   cash-=orderCost;order='waiting';arrivedAt=Date.now()+travel+settle;goal();saveGame();
  });
}
function cook(){
 if(order!=='waiting')return popup('Кухня','Очаг',order==='cooked'?'Похлёбка уже готова. Отнеси её к столу.':
  order==='eating'?'Пока гость обедает, можно погреться у огня.':'Котелок пуст. Закупи овощи и эль в ларе у правой стены.');
 popup('Кухня · 1 порция','Похлёбка','Картофель и морковь есть в запасе. Овощи пойдут в котелок, а за горячую похлёбку гость заплатит '+prices.soup+' серебряных.',
  'Приготовить',()=>{
   if(order!=='waiting')return;
   order='cooked';goal();saveGame();
  });
}
function serve(){
 if(entering())return popup('Первый зал','Стол занят','Дай гостю присесть за стол.');
 if(leaving())return popup('Первый зал','До встречи','Гость уже расплатился и идёт к выходу.');
 if(order==='waiting')return popup('Гость','Ремесленник','— У вас так пахнет очагом, что я с улицы свернул. Мне бы миску горячей похлёбки.');
 if(order!=='cooked')return popup('Первый зал','Ремесленник','Гость обедает. Он уже расплатился.');
 // Transition before showing the receipt. Reloading or tapping again cannot pay twice.
 order='eating';cash+=receipt;served++;departure=Date.now()+9000;
 goal();saveGame();
 popup('Получено '+receipt+' сер.',served===1?'Первая выручка':'Заказ оплачен',
  '— Вот это другое дело! Скажу ребятам в мастерской, что у вас снова кормят.\n\nПохлёбка +'+prices.soup+' · Эль +'+prices.mug+'\nПрипасы −'+orderCost+' · Прибыль '+(receipt-orderCost)+' сер.\nВ кошельке '+cash+' сер.','К столу');
}
function openLedger(){
 const inventory={empty:'Ларь пуст',waiting:'Картофель, морковь · 1 порция',cooked:'Похлёбка готова',eating:'Стол занят · оплачено'};
 const report=task<2?'Ключ от таверны дяди':('От матери +'+prices.inheritance+' сер.'+(task>=3?'\nРемонт −'+prices.repair+' сер.':''));
 popup('Кошелёк · '+cash+' сер.','Книга хозяина',report+(task===5?
  '\n\n'+inventory[order]+'\nЗаказов оплачено — '+served+'\nВыручка +'+served*receipt+' сер.\nЗакупки −'+(served+Number(['waiting','cooked'].includes(order)))*orderCost+' сер.':'')+
  '\n\n'+(saved?'Прогресс сохраняется в этом браузере.':'Сохранение недоступно.'),'Закрыть');
}
$('#ledger').onclick=openLedger;
$('#guide').onclick=()=>{
 popup('Blackcrown Inn','Управление',inside?
 'Коснись пола, чтобы пройти. В ларе справа покупай продукты и эль. Нажми на очаг, затем на гостя. Бром сам разливает эль. Свободный табурет можно занять.':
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
 mug:['.wwwwww...','wwwwwwww..','kggggggkkk','kgagagak.k','kgaaagak.k','kgaaagak.k','kgaaagakkk','kgagagak..','kssssssk..','.kkkkkk...'],
 soup:['...w...w....','..w...w.....','...w...w....','..kkkkkkkk..','.kggoggagok.','kgogggoggagk','kssssssssssk','.kbbbbbbbbk.','..kbaaabbk..','...kkkkkk...']
};
const palette={k:'#291813',a:'#b87737',b:'#79432e',s:'#f6c684',g:'#f9a22c',o:'#d44e1b',w:'#fff4ce'};
function icon(name,cx,cy,size){
 const rows=icons[name];
 rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
  if(ch==='.')return;
  ctx.fillStyle=palette[ch];ctx.fillRect(Math.round(cx+(i-row.length/2)*size),Math.round(cy+(j-rows.length/2)*size),size,size);
 }));
}
function drawOrder(){
 if(order==='empty'||leaving())return;
 if(order==='cooked')icon('soup',x+20,y-38,2);
 if(entering())return;
 if(Date.now()>=arrivedAt+pour||order==='eating')icon('mug',194,467,2);
 if(order==='eating')icon('soup',164,469,2);
 else{
  ctx.fillStyle='#171d1ff5';ctx.strokeStyle=order==='cooked'?'#ffcd68':'#b99058';ctx.lineWidth=2;
  ctx.beginPath();ctx.roundRect(94,385,54,44,10);ctx.fill();ctx.stroke();
  icon('soup',121,407,3);
 }
}
