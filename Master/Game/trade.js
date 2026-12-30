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
 const vendorButton=extraAction('',()=>{});
 const rateButton=extraAction('',()=>{});
 $('#ok').before(vendorButton,rateButton);
 function preview(){
  const quote=menu(offer(0,vendor,rate));
  vendorButton.textContent='Поставщик · '+suppliers[vendor]+' ↔';
  rateButton.textContent=rate?'Кружка · Наценка +1 сер. ↔':'Кружка · Обычная цена ↔';
  panelRows([['Качество',vendor?'Отборное':'Обычное'],['Доплата поставщику',vendor?'1 сер.':'Нет'],
    'Цены за кружку',...drinks.map(d=>[d.name,(d.price+rate)+' сер.']),['Репутация за заказ','+'+quote.points,'profit']],
    (fame()>=10?'Ларь вмещает '+capacity()+' порц.':'При 10 очках ларь вместит '+(capacity()+6)+' порц.')+' Новые условия действуют со следующей закупки.');
 }
 vendorButton.onclick=()=>{vendor=1-vendor;preview()};
 rateButton.onclick=()=>{rate=1-rate;preview()};
 if(back){
  $('#back').textContent='Отменить и вернуться в ларь';
  $('#back').onclick=()=>{dlg.close();done()};
 }
 preview();
}
