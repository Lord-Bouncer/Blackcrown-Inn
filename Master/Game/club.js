const clubArt=loadImage('../Art/Hall/Club.png');
const blankClub=()=>({members:[],trust:[0,0,0],meetings:0,last:0,coins:0,today:0,heat:0,favors:0});
let club=blankClub();
const rosters={
 law:[
  ['Марта','Переплётчица','Восстанавливает книги гильдии. Когда сгорел архив, спасла долговые расписки целой улицы.','Восстановить страницу','Под слоем старого клея Марта находит печать перевозчиков.'],
  ['Оррен','Судовладелец','Начал с одной лодки. Теперь его баржи первыми привозят в город весеннее зерно.','Сверить судовой журнал','Оррен отмечает причалы, где до сих пор помнят твоего дядю.'],
  ['Лисса','Писарь гильдии','Сверяет пошлины на переправе. Хочет, чтобы мелкие лавочники тоже могли спорить со сборщиками.','Проверить пошлины','Лисса показывает, как отличить печать гильдии от подделки.']
 ],
 shadow:[
  ['Шорох','Уличный гонец','Вырос у речных складов. Знает, кто первым слышит вести с северной дороги.','Узнать слухи','Шорох передаёт новость о смене караула. За столом спор сменяется осторожным шёпотом.'],
  ['Соль','Хозяйка ночной пристани','Сводит за одним столом враждующие артели. На её пристани никто не обнажает клинок.','Уладить спор','Соль добивается перемирия. Две артели расходятся через одну дверь.'],
  ['Филин','Оценщик редкостей','Когда-то составлял опись королевских кладовых. Узнаёт старые гербы по одному оттиску.','Опознать перстень','Филин узнаёт на кольце знак забытой речной заставы.']
 ]
};
const clubLimit=c=>c.meetings>=3?3:2;
function validClub(d){
 const c=d.club,n=v=>Number.isSafeInteger(v)&&v>=0;
 if(!c||!Array.isArray(c.members)||!Array.isArray(c.trust)||c.trust.length!==3||
  !c.trust.every(v=>n(v)&&v<=3)||!['meetings','last','coins','today','heat','favors'].every(k=>n(c[k]))||
  c.members.length>clubLimit(c)||new Set(c.members).size!==c.members.length||
  !c.members.every(i=>[0,1,2].includes(i))||c.last>d.shift.day||c.meetings>c.last||
  c.favors>c.meetings||c.today>c.coins||c.today>8||c.heat>2||
  c.trust.reduce((a,b)=>a+b,0)>c.meetings+c.favors)return false;
 if(d.legacy.stage!=='done')return !c.members.length&&!c.meetings&&!c.coins&&!c.today&&!c.last&&!c.heat;
 const shadow=d.legacy.path==='shadow',paid=c.meetings-c.favors;
 const today=c.last===d.shift.day;
 if((!c.meetings)!==(!c.last)||c.heat>paid||c.last&&today&&d.shift.mode!=='closed'||
    (today?(d.shift.history[0]?.[6]??0)!==c.today:c.today!==0))return false;
 return (shadow?[0,8]:[0,4,6]).includes(c.today)&&
  (shadow?c.coins===8*paid:c.coins>=4*paid&&c.coins<=6*paid&&!c.heat)&&
  (!c.members.includes(2)||Math.max(...c.trust.slice(0,2))>=2);
}
function artwork(row){
 $('#sceneArt').getContext('2d').drawImage(clubArt,0,Math.round(row*313.5)+5,1254,302,0,0,1024,244);
}
function clubWindow(title,tag,body,options,row=Number(legacy.path==='shadow')){
 popup(tag,title,body,'В зал');
 artwork(row);
 dlg.classList.add('clubSheet');
 for(const [text,fn,disabled] of options){
  const button=extraAction(text,fn);
  button.disabled=!!disabled;
  $('#ok').before(button);
 }
}
function clubPanel(){
 if(legacy.stage!=='done'||!inHall())return;
 const shadow=legacy.path==='shadow',list=rosters[legacy.path],c=club;
 const hint=c.last===shift.day?'Встреча проведена. Следующая — завтра.':!c.members.length?'Открой карточку и прими первого участника.':!evening()?'После 18:00 закрой смену, дождись ухода гостей и выбери участника.':'Выбери участника для встречи. За вечер можно принять одного.';
 const options=list.map(([name,job],i)=>{
  const member=c.members.includes(i),locked=i===2&&Math.max(...c.trust.slice(0,2))<2;
  return [locked?'Рекомендация · Нужно доверие 2':name+' · '+job+'\n'+(member?'В клубе · Доверие '+c.trust[i]+' / 3':'Заявка · '+(i===2?'По рекомендации':'Веспера')),()=>clubCard(i),locked];
 });
 if(c.favors>=2)options.push(['Архив Весперы',archive]);
 clubWindow(shadow?'Теневой клуб':'Закрытый клуб','Веспера · Клуб '+(clubLimit(c)===2?'I':'II'),hint,options);
 const rows=[['Места',c.members.length+' / '+clubLimit(c)],['Встречи',c.meetings+(c.meetings<3?' / 3 до расширения':'')],['Доверие Весперы',Math.min(3,c.favors)+' / 3'],['Взносы',c.coins+' сер.','profit']];
 if(shadow)rows.push(['Внимание стражи',c.heat+' / 2',c.heat===2?'expense':'']);
 panelRows(rows,hint);
}
function clubCard(i){
 const c=club,member=c.members.includes(i),full=c.members.length>=clubLimit(c);
 const [name,job,bio,service]=rosters[legacy.path][i],shadow=legacy.path==='shadow';
 const options=[],busy=c.last===shift.day;
 if(!member)options.push([full?'Нет мест': 'Принять в клуб',()=>{
  if(!c.members.includes(i)&&c.members.length<clubLimit(c)){c.members.push(i);saveGame()}
  clubPanel();
 },full]);
 else{
  const blocked=!evening()||busy;
  options.push(['Взнос · +'+dues(i)+' сер.',()=>clubPreview(i,false),blocked||c.heat===2],
   [service,()=>clubPreview(i,true),blocked],
   ['Исключить из клуба',()=>clubWindow('Исключить участника?',name,'Место освободится. Доверие сохранится, повторное вступление не даёт взноса.',[
    ['Исключить',()=>{c.members=c.members.filter(k=>k!==i);saveGame();clubPanel()}],['Отмена',()=>clubCard(i)]],2)]);
 }
 options.push(['К списку',clubPanel]);
 clubWindow(name,job,bio,options,2);
 const sponsor=i===2?rosters[legacy.path][c.trust[0]>=2?0:1][0]:'Веспера';
 const tip=busy?'Сегодня встреча уже прошла.':!evening()?'Встречи после закрытия с 18:00.':shadow&&c.heat===2?'Стража наблюдает за домом. Выбери услугу, чтобы снять подозрения.':'Выбери деньги или услугу.';
 panelRows([['Поручитель',sponsor],['Доверие',c.trust[i]+' / 3'],['Доступ',member?'Гостиная':'Заявка']],bio+(member?' '+tip:''));
}
function dues(i){return legacy.path==='shadow'?8:club.trust[i]>=2?6:4}
function clubPreview(i,favor){
 const c=club,day=shift.day,shadow=legacy.path==='shadow',fee=favor?0:dues(i);
 const [name,,,service,result]=rosters[legacy.path][i];
 const detail=favor?'Без оплаты. Доверие участника +2, Весперы +1. Две услуги открывают архив.'+(shadow?' Внимание стражи снизится до нуля.':''):
  'В кассу +'+fee+' сер. Доверие участника +1.'+(shadow?' Внимание стражи +1. При двух отметках нужна тихая встреча за услугу.':' При доверии от 2 следующие взносы составят 6 сер.');
 clubWindow(favor?service:'Вечерний взнос',name+' · День '+day,detail+' Предел доверия — 3. Одна встреча за вечер.',[
  ['Провести встречу',()=>{
   if(!evening()||day!==shift.day||c.last===day||!c.members.includes(i)||(!favor&&c.heat===2))return clubPanel();
   c.meetings++;c.last=day;c.today=fee;c.coins+=fee;cash+=fee;
   c.trust[i]=Math.min(3,c.trust[i]+(favor?2:1));
   if(favor){c.favors++;c.heat=0}else if(shadow)c.heat++;
   // The shift ledger has already closed by the time the club meets.
   const record=shift.history[0];
   if(record?.[0]===day){record[5]??=0;record[6]=fee}
   goal();saveGame();
   clubWindow(name,'Итоги встречи', (favor?result:shadow?'Восемь монет звякнули о стол. За окном задержался патруль.':'После долгого разговора о ценах на зерно гость оставляет взнос в книге клуба.')+
    (c.meetings===3?' Веспера добавила третье место в гостиной.':'')+
    (favor&&c.favors===2?' Веспера доверяет тебе ключ от своего архива.':''),
    [['К клубу',clubPanel]],3);
  }],['Отмена',()=>clubCard(i)]
 ],3);
}

function archive(){
 if(club.favors<2)return;
 const law=legacy.path==='law';
 const letter=law?'В книге гильдии две записи об одной переправе. Дядя заплатил за двоих. Вторая строка перечёркнута, но на обороте читается «картограф».':
 'В подкладке карты нашлась записка связного. «На берегу ждали двоих. Пришёл только картограф. Он не знал, что лодка уже оплачена».';
 const aside=legacy.personal==='tea'?'Ты вспоминаешь разговор за чаем. Веспера тоже когда-то мечтала рисовать карты.':
  legacy.personal==='quiet'?'Как в тот тихий вечер, вы долго сидите рядом, не произнося ни слова.':'Веспера оставляет ключ у тебя.';
 clubWindow('Двое у брода','Архив Весперы',letter+'\n\n'+aside,[
  ...(club.favors>=3?[['Прочитать приписку',()=>scene('Веспера','— Я знаю этот почерк. Он учил меня чертить берега. Столько лет прошло, а он всё ещё рисует северную стрелку в виде пера.',[['К клубу',clubPanel]],1,'Архив · Доверие 3')]]:[]),
  ['К клубу',clubPanel]
 ],2);
}
