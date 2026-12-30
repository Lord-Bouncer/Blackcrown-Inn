// Floor fixtures use 32px cells. Protect the two service aisles and all approach points.
const furnishings=loadImage('../Art/Hall/Bar-T1.png');
const catalog=[
 {name:'Шкаф для кружек',cost:9,crop:[83,42,486,590]},
 {name:'Разливная бочка',cost:7,crop:[733,73,407,553]},
 {name:'Сервировочная тумба',cost:6,crop:[38,750,570,442]},
 {name:"Стол с табуретом · III",cost:12,crop:[685,695,510,490]}
];
const anchors=[];
for(let u=192;u<=224;u+=32)anchors.push([u,416]);
for(let v=480;v<=640;v+=32)anchors.push([432,v]);
let furniture=[],plan=null;
function furnishingCost(items){
 return items.reduce((sum,p)=>sum+catalog[p.id].cost,0);
}
function blockedBy(p,u,v){
 if(p.id===3)return p.u!==null&&u>=338&&u<=480&&v>=510&&v<=562;
 return p.u!==null&&Math.abs(u-p.u)<47&&v>=p.v-36&&v<=p.v+10;
}
function cells(id){return id===3?[[432,544]]:anchors}
function allowed(items,u,v,id){
 return cells(id).some(([a,b])=>a===u&&b===v)&&
  items.every(p=>p.u===null||Math.abs(p.u-u)>=96||Math.abs(p.v-v)>=96);
}
function validFurniture(d){
 if(!Array.isArray(d.furniture)||d.furniture.length>18||(d.task<5&&d.furniture.length))return false;
 if(d.furniture.filter(p=>p?.id===3).length>1)return false;
 return d.furniture.every((p,i)=>p&&[0,1,2,3].includes(p.id)&&
  ((p.u===null&&p.v===null)||allowed(d.furniture.slice(0,i),p.u,p.v,p.id)));
}
function paintPiece(c,id,u,v,width){
 const crop=catalog[id].crop,h=Math.round(width*crop[3]/crop[2]);
 c.drawImage(furnishings,...crop,u-width/2,v-h,width,h);
}
function shop(owned=false){
 if(!inside||plan)return;
 popup('Кошелёк · '+cash+' сер.',owned?'Моя мебель':'Мебель для зала',
  owned?'Выбери предмет для перестановки.':'Простая обстановка · I\nНажми на предмет, чтобы примерить его в зале.',
  owned?'В магазин':'Моя мебель · '+furniture.length,()=>shop(!owned));
 if(!owned)extraAction('Отделка пола и стен',startSample);
 const list=document.createElement('div');list.className='extra goods';
 $('#ok').before(list);
 const entries=owned?furniture:catalog.map((_,id)=>({id}));
 entries.forEach((p,i)=>{
  const item=catalog[p.id],button=document.createElement('button');
  const pic=document.createElement('canvas');
  pic.width=96;pic.height=116;paintPiece(pic.getContext('2d'),p.id,48,112,78);
  const title=document.createElement('span');
  title.textContent=item.name;
  const note=document.createElement('small');
  note.textContent=owned?(p.u===null?'На хранении':'В зале · № '+(i+1)):item.cost+' сер.';
  title.append(note);button.append(pic,title);list.append(button);
  if(p.id===3&&((owned&&p.u!==null&&(tables[2]||sitting&&chair===2))||(!owned&&furniture.some(f=>f.id===3)))){
   button.disabled=true;note.textContent=owned?'Место занято':'Уже куплен';
  }
  button.onclick=()=>{dlg.close();previewPiece(p.id,owned?i:-1)};
 });
 if(owned&&!entries.length)$('#speech').textContent='Купленные вещи появятся здесь.';
}
function freePlace(u,v){
 return allowed(furniture.filter((_,k)=>k!==plan.index),u,v,plan.id)&&!blockedBy({u,v,id:plan.id},x,y);
}
function previewPiece(id,index){
 path=[];dest=null;
 const p=furniture[index];
 plan={id,index,u:p?.u??null,v:p?.v??null};
 if(plan.u===null){
  const found=cells(plan.id).find(([a,b])=>freePlace(a,b));
  if(found)[plan.u,plan.v]=found;
 }
 $('main').classList.add('placing');
 $('#tools').hidden=false;
 $('#storePiece').hidden=index<0||p.u===null;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=true;
 goal();
}
function showPlan(){
 const item=catalog[plan.id],buy=plan.index<0;
 const message=plan.u===null?(plan.id===3?'Освободи место справа':'Нет места · Переставь мебель'):
  buy&&shift.mode!=='open'?'Покупки доступны в рабочее время':
  buy&&furniture.length>=18?'Хранилище заполнено':
  buy&&cash<item.cost?'Не хватает '+(item.cost-cash)+' сер.':
  buy&&cash-item.cost<3&&!stock.length&&!tables.some(g=>waiting(g)||cooked(g))?'Оставь 3 сер. на продукты':'';
 $('#goal').textContent=message||'Коснись метки на полу';
 $('#placePiece').disabled=!!message;
 $('#placePiece').textContent=buy?'Купить · '+item.cost+' сер.':'Поставить';
 $('#title').textContent=item.name;
}
function endPlan(){
 plan=null;
 $('main').classList.remove('placing');
 $('#tools').hidden=true;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=false;
 goal();saveGame();
}
$('#cancelPiece').onclick=endPlan;
$('#storePiece').onclick=()=>{
 if(!plan||plan.index<0)return;
 if(plan.id===3){
  if(tables[2]||sitting&&chair===2)return;
  tables.pop();chair=0;
 }
 furniture[plan.index]={id:plan.id,u:null,v:null};endPlan();
};
$('#placePiece').onclick=()=>{
 if(!plan)return;
 showPlan();
 if($('#placePiece').disabled||!freePlace(plan.u,plan.v))return;
 const {id,u,v,index}=plan;
 if(index<0){cash-=catalog[id].cost;furniture.push({id,u,v})}
 else furniture[index]={id,u,v};
 if(id===3&&tables.length===2)tables.push(null);
 endPlan();
};
function movePlan(a,b){
 const pos=cells(plan.id).find(([u,v])=>Math.abs(a-u)<=16&&Math.abs(b-v+16)<=16&&freePlace(u,v));
 if(!pos){$('#goal').textContent='Выбери свободную метку';return}
 [plan.u,plan.v]=pos;showPlan();
}
function drawFixture(layers,id,u,v){
 if(id===3){
  layers.push([552,()=>prop(7,351,513,38)],[554,()=>paintPiece(ctx,3,431,555,78)]);
 }else layers.push([v,()=>paintPiece(ctx,id,u,v,68)]);
}
function addFurniture(layers){
 furniture.forEach(({id,u,v},i)=>{
  if(u!==null&&plan?.index!==i)drawFixture(layers,id,u,v);
 });
 if(plan&&plan.u!==null)drawFixture(layers,plan.id,plan.u,plan.v);
}
function placeMarkers(){
 ctx.save();
 for(const [u,v] of cells(plan.id)){
  if(!freePlace(u,v))continue;
  const selected=plan.u===u&&plan.v===v;
  ctx.fillStyle=selected?'#fac775':'#8bd2af';
  ctx.strokeStyle='#121711';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(u,v-16,selected?9:7,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(selected){ctx.strokeStyle='#ffda8b';ctx.strokeRect(u-34,v-32,68,33)}
 }
 ctx.restore();
}
