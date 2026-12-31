// The business decision and the private conversation are independent.
const elf=loadImage('../Art/Hall/Vespera.png');
const blankLegacy=()=>({stage:'hidden',path:null,personal:null});
let legacy=blankLegacy(),entrance=null;
const chapters=['hidden','arrival','intro','choice','later','work','meeting','done'];
const titlesByPath={law:'Общество достойных',shadow:'Старые знакомые'};
function validLegacy(d){
 const q=d.legacy;
 if(!q||!chapters.includes(q.stage)||![null,'tea','quiet'].includes(q.personal))return false;
 const chosen=['work','meeting','done'].includes(q.stage);
 if(chosen?!['law','shadow'].includes(q.path):q.path!==null)return false;
 if(['hidden','arrival','intro'].includes(q.stage)&&q.personal!==null)return false;
 return q.stage==='hidden'||(d.build?.left===0&&d.sales.reduce((n,v,i)=>n+v*menu(i).points,0)>=10);
}
const inHall=()=>inside&&!upper&&!plan&&!sample;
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
 $('#back').style.display='none';
 if(face>=0){
  illustration(3);dlg.classList.add('hasFace','elfScene');
  const portrait=$('#portrait');portrait.style.display='block';
  portrait.getContext('2d').drawImage(elf,[34,429,822][face],0,384,417,0,2,164,178);
 }
 for(const [text,fn] of more)extraAction(text,fn||(()=>{}));
}
function introduction(){
 scene('Бром','— А я уж надеялся, что ты больше никогда не переступишь этот порог.',[
  ['Обернуться',()=>scene('Веспера','— И тебе добрый вечер, старый друг.\n\nОна медленно снимает перчатку. На пальце поблёскивает знакомый знак с твоего ключа.\n\n— Так ты его племянник… Как же ты на него похож.',[
   ['Откуда у тебя это кольцо?',()=>confide(true)],['Ты знаешь, где мой дядя?',()=>confide(false)]
  ],2)]
 ],-1);
}
function confide(ring){
 scene('Веспера',(ring?'— Он дал его мне в тот вечер, когда доверил ключи от клуба.':'— Если бы знала, я бы пришла вместе с ним. В ночь исчезновения он велел мне закрыть клуб.')+
 '\n\n— Наверху за одним столом сидели люди, которые на улице перерезали бы друг другу горло. Твой дядя решал их споры. Я была его левой рукой. Без моего слова сюда не входили.',[
 ['Бром, ты знал?',()=>scene('Бром','— Я наливал им эль. И видел, как стража однажды уводила наших людей. У тебя уже есть своё дело, парень. Не бери на себя ещё и его долги.',[
  ['Выслушать Весперу',()=>{remember('choice');decision()}]
 ],-1)]
 ],1);
}
function decision(){
 if(legacy.path)return companion();
 scene('Веспера','— Бром прав насчёт долгов. Поэтому решать тебе. Могу собрать здесь честных торговцев. Или вернуть старый круг и принимать тех, кто живёт вне закона.\n\n— Я помогу тебе найти дядю в любом случае.',[
  ['Я хочу вести честное дело',()=>confirmPath('law')],
  ['Я продолжу дело своего дяди',()=>confirmPath('shadow')],
  ['Мне нужно время подумать',()=>{remember('later');scene('Веспера','— Тогда до завтра. Или до той ночи, когда решишься. Буду у стойки рядом с Бромом.',[['В зал',null]],2)}]
 ]);
}
function confirmPath(route){
 const law=route==='law';
 scene(law?'Честное дело':'Двойная жизнь',law?
 'Таверна и законный закрытый клуб. Рост медленнее. При угрозах помогут стража и деловые связи. Теневые поручения закроются.':
 'Таверна останется открытой. Тайный клуб сулит больший доход и риск конфликта с короной. Задания законного клуба закроются.',[
  ['Подтвердить навсегда',()=>{
   if(legacy.path||!['choice','later'].includes(legacy.stage))return;
   legacy.path=route;remember('work');assignment();
  }],['Вернуться к выбору',decision]
 ],law?2:0,'Путь хозяина');
 // A second tap from the preceding dialogue must never confirm a permanent choice.
 const accept=$('#ok'),handler=accept.onclick;
 accept.disabled=true;
 setTimeout(()=>{if(accept.onclick===handler)accept.disabled=false},800);
 const note=document.createElement('p');note.className='extra decisionWarning';
 note.textContent='Выбор необратим. Бром и Веспера останутся с тобой. Оба пути сохраняют поиски дяди и возможность сблизиться с Весперой.';
 $('#speech').after(note);
}
function privateTalk(){
 if(legacy.personal)return scene('Веспера',legacy.personal==='tea'?
 '— Заварила на двоих. С тех пор как ты предложил мне остаться после смены, я снова полюбила здешние тихие вечера.':
 '— Сегодня можно просто посидеть рядом. Удивительно, как редко мне это удавалось.',[['Вернуться',companion]],2,'После смены');
 const respond=answer=>{
  legacy.personal=answer;saveGame();
  scene('Веспера',answer==='tea'?
   '— Только без мяты. Чуть не забыла, что могу выбирать.\n\nОна улыбается и придвигает к тебе вторую чашку.\n\n— Я когда-то хотела рисовать карты. Начала с этого квартала. Даже набережную помню по окнам.':
   'Она снимает перевязь с клинком и кладёт её на соседний стул. Какое-то время вы слушаете, как оседают угли.\n\n— Спасибо. Обычно люди спешат заполнить тишину.',
   [['Вернуться',companion]],2,'После смены');
 };
 scene('Веспера','— Столько лет я знала, о чём говорить с каждым за этим столом. А сейчас мы вдвоём, и я не знаю, с чего начать.',[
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
  legacy.path?'— Слушаю тебя, хозяин.':'— Ты уже решил, что делать с клубом?';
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
  law?'— Начнём с купца. Он хранит старые книги гильдии. Пригласи его через доску и подай именно то, о чём он попросит. Я договорюсь о встрече с его товарищами.':
  '— Старый связной твоего дяди согласен прийти без свиты. Но только если Бром назовёт вторую половину пароля. Спроси его о чёрной короне.',[
  ['В зал',null],
  ...(!pending&&law&&shift.mode==='open'?[['К доске',notices]]:[])
 ],0,'Веспера · Первое поручение');
}
function password(){
 scene('Бром','— «Чёрная корона не блестит». А ответ… «Пока горит последний огонь».\n\n— Передам связному сам. Если станет жарко, я в двух шагах.',[
  ['Договорились',()=>{remember('meeting');assignment()}],
  ['Позже',null]
 ],-1);
}
function meeting(){
 const law=legacy.path==='law';
 scene(titlesByPath[legacy.path],law?
 'Купец раскладывает у очага книги гильдии. Двое его спутников просят место для еженедельных встреч. Веспера замечает на полях знакомую печать.':
 '— Пока горит последний огонь.\n\nЧеловек в мокром плаще садится спиной к стене. Из рукава он достаёт свёрнутую карту. Веспера молча кивает.',[
  [law?'Сверить печать с кольцом':'Развернуть карту',()=>scene('Северный брод',law?
   '— Подпись твоего дяди. Накануне исчезновения он заплатил за переправу через Северный брод. Вот зачем нам нужны были эти книги.':
   '— Видишь этот круг у переправы? Его обвёл твой дядя. Связной ждал его у Северного брода всю ночь. Он так и не пришёл.',[
    ['Запомнить зацепку',()=>{remember('done');companion()}]
   ],1,'Веспера · Первая зацепка')],
  ['Позже',null]
 ],0,'После закрытия');
}
