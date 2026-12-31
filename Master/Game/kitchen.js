// The side room shares the order book and supplies with the hall.
const kitchenArt=loadImage('../Art/Hall/Kitchen.png');
let kitchenOpen=false,inKitchen=false;
const kitchenStops=[[432,384],[224,296],[256,432],[408,284],[96,292],[108,632]];
function kitchenWalk(a,b){
 return a>=48&&a<=448&&b>=272&&b<=708&&
  !(a>=120&&a<=392&&b>=468&&b<=600)&&!(a<=220&&b>=652);
}
function kitchenDoor(orderGuest){
 if(!served||!inHall()||entrance!==null)return;
 if(sitting)sit(false);
 const [u,v]=atBar()?counterAisle():layout.sideDoor;
 path=route(u,v);dest={u,v,i:11,orderGuest};
}
function openSideDoor(orderGuest){
 if(!kitchenOpen){
  popup('Бром · Боковая дверь','Старая кухня','— Нашёл ключ от боковой двери. Я прочистил дымоход. Плита тянет, полки крепкие. Перенесём котёл? В зале останется камин.','Открыть кухню · бесплатно',()=>enterKitchen(),1);
  $('#back').textContent='Позже';
 }else enterKitchen(orderGuest);
}
function enterKitchen(orderGuest){
 kitchenOpen=inKitchen=true;sitting=false;path=[];dest=null;
 [x,y,face]=[432,384,2];goal();saveGame();
 if(orderGuest)kitchenGo(1,orderGuest);
}
function exitKitchen(){
 inKitchen=false;path=[];dest=null;
 [x,y]=atBar()?counterAisle():layout.sideDoor;face=3;goal();saveGame();
}
function kitchenGoal(){
 const count=tables.filter(cooked).length,pending=tables.filter(waiting).length;
 $('#seat').textContent=pending?'К плите':count?'Выдача':'Запасы';
 $('#leave').textContent='В зал';
 $('#goal').textContent=pending?'К плите · Заказов '+pending:count?'На подносе · '+count+' · Вернись в зал':shift.mode!=='open'?'Часы · Итоги смены':'Коснись стола, чтобы узнать рецепты';
}
function kitchenGo(i,orderGuest,a,b){
 const [u,v]=i<0?[a,b]:kitchenStops[i];
 path=route(u,v);dest={i,u,v,orderGuest};
}
function kitchenTap(a,b){
 if(a>=432&&b>=245&&b<=440)return kitchenGo(0);
 if(b<260)return kitchenGo(a<145?4:a<360?1:3);
 if(a>130&&a<380&&b>=452&&b<=595)return kitchenGo(2);
 if(a<=214&&b>=650)return kitchenGo(5);
 kitchenGo(-1,null,a,b);
}
function kitchenAction(i,orderGuest){
 face=i===5?0:1;
 if(!i)return exitKitchen();
 if(i===1)return cook(orderGuest);
 if(i===2){
  popup('Разделочный стол','Рецепты','','К плите',()=>kitchenGo(1));
  illustration(1);
  panelRows(foods.map((f,k)=>[f.name,Math.min(store.bins[2*k],store.bins[2*k+1])+' порц.','recipeLine']),
   'Свободные продукты без напитков. Для принятых заказов всё уже отложено.');
  dlg.querySelectorAll('.recipeLine').forEach((row,k)=>{
   row.prepend(plate(k));
   row.querySelector('span').append(ui('small','',foods[k].stock));
  });
  extraAction('Открыть запасы',supplies);return;
 }
 if(i===3){
  popup('Окно выдачи','Заказы Брома','',tables.some(cooked)?'Нести в зал':tables.some(waiting)?'К плите':'Вернуться',
   tables.some(cooked)?exitKitchen:tables.some(waiting)?()=>kitchenGo(1):null);
  panelRows(tables.map((g,k)=>['Стол '+(k+1),!g?'Свободен':paid(g)?'Оплачен':menu(g.item).food.name+(cooked(g)?' · Готово':' · Ждут')]),'Напитки Бром разносит сам.');
  return;
 }
 supplies();
}
function kitchenSign(a,b,label){
 ctx.save();ctx.translate(a,b);
 ctx.fillStyle='#1e140df2';ctx.strokeStyle='#dca660';ctx.lineWidth=2;
 ctx.font='bold 21px system-ui';ctx.textAlign='center';
 const w=ctx.measureText(label).width+22;
 ctx.beginPath();ctx.roundRect(-w/2,-16,w,32,5);ctx.fill();ctx.stroke();
 ctx.fillStyle='#ffe2a5';ctx.fillText(label,0,7);ctx.restore();
}
function drawKitchenDoor(){
 ctx.save();ctx.beginPath();ctx.moveTo(0,262);ctx.lineTo(14,262);ctx.lineTo(45,291);ctx.lineTo(45,394);ctx.lineTo(14,426);ctx.lineTo(0,426);ctx.closePath();ctx.clip();ctx.translate(46,262);ctx.scale(-1,1);
 ctx.drawImage(kitchenArt,931,499,93,376,0,0,46,164);ctx.restore();
 glow(21,359,54,.25);
}
function drawKitchen(now){
 ctx.drawImage(kitchenArt,0,0,512,768);
 glow(230,194,88,.19+.035*Math.sin(now/111));warmAir(228,161,now,1.3);
 drawPath();drawHero();drawTray();shadeScene();
 if(hints){
  kitchenSign(221,95,'Плита');kitchenSign(411,110,'Выдача');
  kitchenSign(94,147,'Запасы');kitchenSign(253,547,'Рецепты');
  kitchenSign(470,274,'Зал ›');
 }
}
