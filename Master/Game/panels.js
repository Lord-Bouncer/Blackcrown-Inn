const scenes=loadImage('../Art/Hall/Scenes.png'),dishes=loadImage('../Art/Hall/Dishes.png');
function illustration(index){
 const c=$('#sceneArt');
 c.getContext('2d').drawImage(scenes,0,index*256+6,1024,244,0,0,1024,244);
}
function illustrate(kind,title,portrait){
 let index=0;
 if(/Очаг|Блюдо|Похлёбка|Рыба|Жаркое/.test(title)||kind==='Кухня')index=1;
 else if(/Меню таверны|Закупить|Запасы|порци/.test(title)||kind.startsWith('Стол'))index=2;
 else if(/день|смен|дня|гости|двери|таверна/i.test(title)||kind.startsWith('Двор'))index=3;
 else if(/Бром|Поставки/.test(title))index=4;
 else if(/мебель|Мебель|Рудд|ремонта|Ремонт|Кладовая|комната/.test(title))index=5;
 illustration(index);
 const art=$('#sceneArt').getContext('2d');
 if(/ремонт/i.test(title))art.drawImage(works,71,650,433,570,714,5,183,241);
 if(/Кладовая|Свободная комната/.test(title))art.drawImage(works,10,120,700,400,654,44,340,195);
 dlg.dataset.scene=index;
 dlg.classList.toggle('hasFace',portrait>=0);
 $('#stats').hidden=true;$('#stats').replaceChildren();$('#speech').hidden=false;
}
function plate(index){
 const c=document.createElement('canvas');c.width=c.height=108;c.setAttribute('aria-hidden','true');
 c.getContext('2d').drawImage(dishes,512*(index%3),512*Math.floor(index/3),512,512,0,0,108,108);
 return c;
}
function panelRows(rows,caption=''){
 const block=$('#stats');
 block.hidden=false;block.replaceChildren();
 for(const row of rows){
  const line=document.createElement('div');
  if(typeof row==='string'){
   line.className='sectionTitle';line.textContent=row;
  }else{
   const [label,value,style='']=row;
   const term=document.createElement('span'),number=document.createElement('b');
   term.textContent=label;number.textContent=value;line.className=style;
   if(/Доверие|Внимание стражи/.test(label)&&String(value).includes('/')){
    const [current,max]=value.split('/').map(Number);
    const bar=ui('progress');bar.max=max;bar.value=current;
    bar.setAttribute('aria-label',label);number.append(bar);line.classList.add('rank');
   }
   line.append(term,number);
  }
  block.append(line);
 }
 $('#speech').hidden=!caption;
 $('#speech').textContent=caption;
}
function plateLine(item){
 const row=document.createElement('div');row.className='plateLine';
 row.append(plate(item%3),plate(3+Math.floor(item/3)%3));
 $('#stats').prepend(row);
}

// Copy the original portrait pixels once. CSS scales them to the screen.
function showFace(id){
 const p=$('#portrait'),[image,x,y,w,h]=id<2?
  [actors,id?939:641,944,id?302:289,294]:[elf,[34,429,822][id-2],0,384,417];
 p.width=w;p.height=h;p.style.display='block';
 p.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
}
function ui(tag,cls='',text=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;
}
function meter(label,value,max){
 const box=ui('div','gauge'),track=ui('progress');
 track.max=max;track.value=value;track.setAttribute('aria-label',label);
 box.append(ui('span','',label),ui('b','',value+(label==='Репутация'?'':' / '+max)),track);
 return box;
}
const glyphs={
 home:'M2 11L12 3 22 11M5 10V21H19V10M10 21V14H14V21',
 tables:'M3 16H21M5 16A7 7 0 0 1 19 16M2 19H22M12 9V6M10 6H14',
 cash:'M8 8L6 3 12 5 18 3 16 8Q28 22 12 21Q-4 22 8 8ZM7 8H17M14 12H10V15H14V18H10',
 chest:'M3 11V8Q3 5 6 5H18Q21 5 21 8V19H3ZM3 11H21M7 5V19M17 5V19M12 11V14',
 chair:'M6 13V5Q12 1 18 5V13M4 13H20V16H4ZM6 16V21M18 16V21M10 6V10M14 6V10',
 crown:'M3 6L8 11 12 4 16 11 21 6 18 17H6ZM6 20H18M12 11V14',
 guests:'M8 5a4 4 0 1 0 .1 0M2 20Q2 14 8 14T14 20M15 5a4 4 0 0 1 0 8M16 14Q22 14 22 20',
 stairs:'M2 20V16H7V12H12V8H17V4H22V20ZM3 10L10 3M5 3H10V8',
 quill:'M3 21L17 7M7 17Q4 6 21 3L19 10 15 11 17 12Q14 17 7 17ZM13 21H21',
 star:'M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9Z'
};
function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d',glyphs[key]);svg.append(path);return svg;
}
function ledgerTabs(page){
 dlg.classList.add('book');
 const tabs=ui('nav','extra ribbon');
 const pending=tables.filter(g=>g&&!paid(g)).length;
 for(const [id,title] of [['home','Обзор'],['tables','Столы'+(pending?' · '+pending:'')],['cash','Касса'],['chest','Ларь']]){
  const btn=ui('button','',title);
  btn.prepend(icon(id));btn.setAttribute('aria-pressed',id===page);
  btn.onclick=()=>openLedger(id);tabs.append(btn);
 }
 $('#banner').after(tabs);
}
function ledgerHome(){
 const gauges=ui('div','extra gauges'),links=ui('div','extra shortcuts');
 gauges.append(meter('Репутация',fame(),10),meter('Порции',available(),capacity()));
 $('#stats').before(gauges,links);
 const link=(title,label,key,action)=>{
  const button=ui('button','',title);
  button.setAttribute('aria-label',label);button.prepend(icon(key));
  button.onclick=()=>{dlg.close();action()};links.append(button);
 };
 if(!inKitchen&&inside&&served&&upper!==1)link('Мебель',upper?'Мебель для комнаты':'Мебель для зала','chair',()=>shop());
 if(!inKitchen&&inside&&!upper&&served>=3)link('Гости квартала','Гости квартала','guests',notices);
 if(!inKitchen&&inside&&served&&!upper){
  const name=renovated()?'Подняться наверх':build?'Ремонт · '+remaining():'Смета Рудда';
  link(renovated()?'Наверх':name,name,'stairs',()=>renovated()?goHall(6):estimate());
 }
 if(upper)link('Комната','Назначение комнаты','home',roomPanel);
 link('Отчёт за день','Отчёт за день','quill',shiftPanel);
 if(!inKitchen&&inside&&!upper&&met())link('Веспера','Веспера · '+(titlesByPath[legacy.path]||'Наследие дяди'),'star',companion);
 if(!inKitchen&&inside&&!upper&&legacy.stage==='done')link('Книга клуба','Книга клуба','crown',clubPanel);
}
