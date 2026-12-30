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
