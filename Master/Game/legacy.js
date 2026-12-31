// The business decision and the private conversation are independent.
const elf=loadImage('../Art/Hall/Vespera.png');
const blankLegacy=()=>({stage:'hidden',path:null,personal:null});
let legacy=blankLegacy(),entrance=null;
const chapters=['hidden','arrival','intro','choice','later','work','meeting','done'];
const titlesByPath={law:'Общество достойных',shadow:'Старые знакомые'};
function validLegacy(d){
 const q=d.legacy;
 if(!q||![undefined,"careful","direct","wit"].includes(q.tone)||!chapters.includes(q.stage)||![null,'tea','quiet'].includes(q.personal))return false;
 const chosen=['work','meeting','done'].includes(q.stage);
 if(chosen?!['law','shadow'].includes(q.path):q.path!==null)return false;
 if(['hidden','arrival','intro'].includes(q.stage)&&q.personal!==null)return false;
 return q.stage==='hidden'||(d.build?.left===0&&d.sales.reduce((n,v,i)=>n+v*menu(i).points,0)>=10);
}
const inHall=()=>!inKitchen&&inside&&!upper&&!plan&&!arranging&&!sample;
const evening=()=>shift.mode==='closed'&&shift.minute>=1080;
const due=()=>legacy.stage==='hidden'&&renovated()&&fame()>=10&&evening();
const met=()=>!['hidden','arrival'].includes(legacy.stage);
function remember(stage){
 legacy.stage=stage;goal();saveGame();
}
function updateLegacy(now){
 if(!ready||!inHall()||dlg.open||document.hidden)return;
 if(due()||legacy.stage==='arrival'){
  if(entrance===null){
   entrance=now;path=[];dest=null;remember('arrival');
  }
  if(now-entrance>=1850){
   entrance=null;remember('intro');introduction();
  }
 }
}
function drawElf(layers,now){
 if(!met()&&entrance===null||plan||sample)return;
 const t=entrance===null?1:Math.min(1,(now-entrance)/1500);
 const walking=t<1;
 const frame=walking?[0,1,2,1][Math.floor(t*12)%4]:entrance!==null?1:legacy.stage==='meeting'?2:0;
 const a=entrance===null?92:x<365?393:333,b=entrance===null?274:Math.round(742-62*t);
 layers.push([b,()=>{
  ctx.save();ctx.globalAlpha=Math.min(1,t*5);
  ctx.fillStyle='#160d0a88';ctx.beginPath();ctx.ellipse(a,b,15,4,0,0,7);ctx.fill();
  ctx.drawImage(elf,[220,622,1026][frame]-109,walking?848:430,218,396,a-22,b-79,44,80);
  if(entrance===null&&hints){
   ctx.fillStyle='#eacf95';ctx.font='bold 17px Georgia';ctx.textAlign='center';
   ctx.fillText(['intro','choice','meeting'].includes(legacy.stage)?'!':'✦',a,b-83);
  }
  ctx.restore();
 }]);
}
function scene(title,body,options,face=0,tag='Наследие дяди'){
 const [[label,action],...more]=options;
 popup(tag,title,body,label,action,face===-1?1:face===-2?0:-1);
 const speech=$('#speech');
 speech.replaceChildren(...body.split('\n\n').map(line=>ui('span',line.startsWith('—')||tag==='Путь хозяина'?'voice':'aside',line)));
 dlg.classList.add('story');$('#back').style.display='none';
 if(face===-3)artwork(Number(legacy.path==='shadow'));
 if(face>=0){
  illustration(3);dlg.classList.add('hasFace','elfScene');
  showFace(2+face);
 }
 for(const [text,fn] of more)extraAction(text,fn||(()=>{}));
}
function bromTalk(){
 const word=legacy.path==='shadow'&&legacy.stage==='work';
 scene('Бром',word?'Бром досуха вытер одну и ту же кружку уже трижды.\n\n— Она тебя за ответом прислала?':
  shift.mode==='open'?'— Садись с краю, тут сухо. Что у тебя?':'— Дверь на засове. Можем поговорить.',[
  ...(word?[['Спросить о чёрной короне',password]]:[]),
  ...(renovated()?[['Компании и стойка',counterPanel]]:[]),
  ['Поставки и цены',()=>tradePanel()],
  ['Спросить о дяде',()=>scene('Бром',met()?
   '— Я сколько раз говорил ему, чтобы не пускал их наверх. А в ту зиму замёрзла река. Двое из тех, кого я гнал, привезли нам муку. На своих спинах.':
   '— Видишь зарубку у кассы? Он там отмечал твой рост. Приезжал ты раз в году, а он после каждого письма добавлял по пальцу. Под конец ты у него в дверь не проходил.',
   [['К стойке',bromTalk]],-1,'За стойкой')],
  ['В зал',null]
 ],-1,'За стойкой');
}
function introduction(){
 scene('Бром','Бром поворачивает ключ в замке. С той стороны дважды стучат, выжидают и стучат ещё раз.\n\n— Веспера? Ты хоть раз можешь прийти, пока открыто?',[
  ['Отодвинуть засов',()=>scene('Веспера','— А днём у тебя тут полпристани.\n\nОна кладёт на стойку квитанцию, придерживая пальцем имя внизу. На кольце та же корона, что на твоём ключе.\n\n— Ты разбирал его бумаги? Мне нужен второй экземпляр.',[
   ['Сперва скажи, что мы ищем.',()=>confide('careful')],
   ['Ты знаешь, где мой дядя?',()=>confide('direct')],
   ['За копию тоже берут пошлину?',()=>confide('wit')],
   ['Сегодня закрыто. Приходи позже.',null]
  ],0)]
 ],-1);
}
function confide(tone){
 const replies={
  careful:'— Хороший вопрос. Я бы тоже не пустила незнакомку рыться в столе.',
  direct:'— Нет.\n\nОна убирает руку.\n\n— Ты, похоже, ждал, что я скажу «да». Прости.',
  wit:'— Смотря как ты плаваешь.\n\nУголок её рта чуть дёргается.'
 };
 scene('Веспера',replies[tone]+'\n\n— Это за перевозку. Дата — за день до его исчезновения. Край оторван. Названия пристани нет.',[
 ['Бром, у нас осталась копия?',()=>scene('Бром','— У нас? Он всё записывал на обороте меню.\n\nБром выдвигает ящик. Под связкой старых ключей лежит стопка засаленных листков.\n\n— Вот. Дата есть. А дальше у нас… тушёная репа.',[
  ['Сверить суммы на просвет',()=>scene('Веспера','— Стой. Он писал на листке сверху.\n\nОна проводит по бумаге боком уголька. Проступают цифры.\n\n— Сходится до медяка. Можно я оставлю тебе свою половину?',[
   ['Запереть обе бумаги в ларе',()=>{legacy.tone=tone;remember('choice');decision()}],
   ['Пока забери свою. Я тебя едва знаю.',()=>{legacy.tone='careful';remember('later')}]
  ],2)]
 ],-1)]
 ],tone==='wit'?2:1);
}
function decision(){
 if(legacy.path)return companion();
 scene('Веспера','— У купца есть книга пошлин. Он даст нам её посмотреть, если разрешишь его гильдии собираться наверху. Они записывают каждого, кто входит.\n\n— А знакомый с пристани сам был там в то утро. Увидит книгу у двери — развернётся.',[
  ['Пусть купец приносит книгу.',()=>confirmPath('law')],
  ['Впусти свидетеля без записи.',()=>confirmPath('shadow')],
  ['А Бром почему против?',()=>scene('Бром','— Прошлый раз они ушли через кухню. Стража пришла через парадную. Угадай, кто два дня просидел у них в участке?\n\nБром косится на Весперу.\n\n— Справедливости ради, на второй день она меня вытащила.',[['Я понял. Дай подумать.',decision]],-1)],
  ['Мне нужно время подумать',()=>{remember('later');scene('Веспера','— Ладно. Дай тогда тряпку. Я тут углём всю стойку измазала.',[['В зал',null]],2)}]
 ]);
}
function confirmPath(route){
 const law=route==='law';
 scene(law?'Честное дело':'Двойная жизнь',law?
 'Законный клуб гильдии. Взнос за встречу — 4 серебряных, при доверии от 2 — 6. Связной с пристани не придёт.':
 'Таверна продолжит работать. Тайный клуб принесёт 8 серебряных за встречу. После двух взносов стража насторожится. Придётся провести встречу без оплаты. Гильдия уйдёт.',[
  ['Подтвердить навсегда',()=>{
   if(legacy.path||!['choice','later'].includes(legacy.stage))return;
   legacy.path=route;remember('work');assignment();
  }],['Вернуться к выбору',decision]
 ],-2,'Путь хозяина');
 // A second tap from the preceding dialogue must never confirm a permanent choice.
 const accept=$('#ok'),handler=accept.onclick;
 accept.disabled=true;
 setTimeout(()=>{if(accept.onclick===handler)accept.disabled=false},800);
 const note=document.createElement('p');note.className='extra decisionWarning';
 note.textContent='Решение окончательное. Поиски дяди и отношения с Весперой продолжатся на обоих путях.';
 $('#speech').after(note);
}
function privateTalk(){
 const opening={careful:'— Я оценила, что ты не стал сразу мне верить. Хотя, признаюсь, на улице я успела прилично замёрзнуть.',direct:'— Ты тогда спросил про дядю. Я весь вечер подбирала слова. А вышло одно «нет».',wit:'— Я спросила на пристани. За чай пошлину пока не берут.'};
 if(legacy.personal)return scene('Веспера',legacy.personal==='tea'?
 '— Я заварила на двоих. Твоя чашка справа. Не перепутай, у меня там три ложки мёда.':
 'Она убирает с соседнего стула плащ. Рядом с её чашкой уже стоит вторая.',[['Вернуться',companion]],2,'После смены');
 const respond=answer=>{
  legacy.personal=answer;saveGame();
  scene('Веспера',answer==='tea'?
   '— У тебя есть бумага? Можно даже меню.\n\nПока заваривается чай, на обороте проступает целая улица.\n\n— Здесь я выросла. Хотела рисовать карты. А это кривое окошко — моё. Оно и правда такое.':
   'Она снимает перевязь с клинком и кладёт её на соседний стул. Какое-то время вы слушаете, как оседают угли.\n\nКогда ты тянешься за кочергой, она придерживает тебя за рукав.\n\n— Ещё минутку.',
   [['Вернуться',companion]],2,'После смены');
 };
 scene('Веспера',opening[legacy.tone]||'— Подвинешься? У тебя здесь самое тёплое место.',[
  ['Останься на чай. Расскажешь о себе?',()=>respond('tea')],
  ['Посидим немного в тишине?',()=>respond('quiet')],
  ['В другой раз',companion]
 ],1,'После смены');
}
function companion(){
 if(legacy.stage==='intro')return introduction();
 const law=legacy.path==='law';
 const pending=legacy.stage==='meeting';
 const text=legacy.stage==='done'?(law?'В книге пошлин осталась подпись дяди. Он оплатил переправу через Северный брод.':'Веспера хранит обрывок дорожной карты. На ней рукой дяди обведён Северный брод.'):
  pending?'Встреча назначена. Закрой двери после 18:00 и дождись ухода гостей.':
  legacy.path?'— Есть новости?':'— Я пока никому не ответила. Обсудим, кого позвать?';
 const choices=[];
 if(legacy.stage==='done')choices.push(['Книга клуба',clubPanel]);
 if(legacy.stage!=='done')choices.push(legacy.path?[titlesByPath[legacy.path],assignment]:['Обсудить будущее таверны',decision]);
 if(evening())choices.push(['Поговорить наедине',privateTalk]);
 choices.push(['В зал',null]);
 scene('Веспера',text,choices,2,legacy.path?(law?'Законный клуб':'Теневой клуб'):'У стойки');
}
function assignment(){
 const law=legacy.path==='law',pending=legacy.stage==='meeting';
 if(pending&&evening())return meeting();
 scene(titlesByPath[legacy.path],pending?'— Всё готово. Закрой двери после 18:00. Когда последний гость уйдёт, подойди ко мне.':
  law?'— Купец оставил заказ на доске. Пригласи его, накорми. Я попрошу, чтобы он задержался с книгой до закрытия.':
  '— У них с Бромом был уговор. Спроси его о чёрной короне. Если он не захочет отвечать, не дави. Я ему и так должна.',[
  ['В зал',null],
  ...(!pending&&law&&shift.mode==='open'?[['К доске',notices]]:[])
 ],0,'Веспера · Первое поручение');
}
function password(){
 scene('Бром','— Он спросит, сколько стоит чёрная корона. Отвечу «Две кружки, обе в долг».\n\n— Пароль мы с ним придумали лет восемь назад. Долг, между прочим, с тех пор так и висит.',[
  ['Договорились',()=>{remember('meeting');assignment()}],
  ['Позже',null]
 ],-1);
}
function meeting(){
 const law=legacy.path==='law';
 scene(titlesByPath[legacy.path],law?
 'Купец кладёт на стол книгу, но руки с неё не убирает.\n\n— По четвергам мне нужен верхний зал. И чтобы ваш гном перестал называть меня скрягой. Хотя бы при учениках.':
 'Гость кладёт на стойку две монеты.\n\n— Вот за те две. И плесни третью.\n\nБром прячет монеты в карман и впервые за вечер улыбается. Гость разворачивает на столе карту, прижав один угол кружкой.',[
  [law?'Уговорились. Покажите запись.':'Рассмотреть пометки',()=>scene('Северный брод',law?
   '— Вот сумма с квитанции. А в графе «переправа» — Северный брод.\n\nВеспера пододвигает книгу к тебе. Подпись ты узнаёшь сразу.':
   '— Видишь этот круг у переправы? Его обвёл твой дядя. Связной ждал его у Северного брода всю ночь. Он так и не пришёл.',[
    ['Что тебя связывало с дядей?',()=>scene('Веспера','— У него было два ключа от верхней комнаты. Один он отдал мне. Я решала, кого звать и кого за один стол лучше не сажать.\n\n— В тот последний вечер я сама составила список. Давай посмотрим, кто из них ещё в городе.',[
     ['Давай разберём его вместе.',()=>{remember('done');companion()}]
    ],1)]
   ],1,'Веспера · Первая зацепка')],
  ['Позже',null]
 ],-3,'После закрытия');
}
