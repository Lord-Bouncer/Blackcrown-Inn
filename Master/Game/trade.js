// A block of nine recipes per combination of quality and markup.
// Keeping the original nine first preserves old receipts and prepaid meals.
const suppliers=['Рынок','Пивоварня'];
function offer(i,vendor=shift.vendor,rate=shift.rate){
 return i+9*(vendor+2*rate);
}
function menu(i){
 const food=foods[i%3],base=drinks[Math.floor(i/3)%3];
 const vendor=Math.floor(i/9)%2,rate=Math.floor(i/18);
 const drink={...base,cost:base.cost+vendor,price:base.price+rate};
 return {food,drink,vendor,rate,cost:food.cost+drink.cost,total:food.price+drink.price,points:1+vendor-rate};
}
function fame(){
 return sales.reduce((points,n,i)=>points+n*menu(i).points,0);
}
function capacity(){return (fame()>=10?18:12)+(stockroom()?6:0)}
function standing(){
 const points=fame();
 return (points>=10?'Известны в квартале':points>=4?'На слуху':'Первые гости')+' · '+points;
}
function tradePanel(back){
 let vendor=shift.vendor,rate=shift.rate;
 const done=()=>{if(back)market(...back)};
 popup('Репутация · '+fame(),'Поставки Брома','','Применить',()=>{
  shift.vendor=vendor;shift.rate=rate;saveGame();done();
 });
 dlg.classList.add('trade');
 const controls=ui('div','extra contracts');
 document.querySelector('#stats').before(controls);
 function options(label,labels,selected,set){
  const row=ui('div','switches');
  controls.append(ui('small','',label),row);
  labels.forEach((text,i)=>{
   const b=ui('button','',text);row.append(b);
   b.onclick=()=>{set(i);preview()};
  });
  return ()=>[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',selected()===i));
 }
 const supply=options('Поставщик · за кружку',['Рынок\nОбычное','Пивоварня\nОтборное +1 сер.'],()=>vendor,i=>vendor=i);
 const markup=options('Цена в зале',['Обычная','+1 сер.'],()=>rate,i=>rate=i);
 const cups=ui('div','cups');controls.append(cups);
 function preview(){
  supply();markup();cups.replaceChildren();
  drinks.forEach((d,i)=>{
   const cup=ui('div','',d.name);cup.prepend(plate(i+3));
   cup.append(ui('b','',(d.price+rate)+' сер.'));cups.append(cup);
  });
  const quote=menu(offer(0,vendor,rate));
  panelRows([['Репутация за заказ','+'+quote.points,'profit']], 'Со следующей закупки. Запасы в ларе сохранят прежние цены.');
 }
 if(back){
  $('#back').textContent='К ларю';
  $('#back').onclick=()=>{dlg.close();done()};
 }
 preview();
}
