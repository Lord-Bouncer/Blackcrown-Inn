// One serving uses one unit from each of the two bins and one prepaid drink.
// A drink lot remembers both the supplier and the price agreed at purchase.
const ingredientArt=loadImage('../Art/Hall/Ingredients.png');
function ingredientIcon(i){
 const c=ui('canvas','ingredient');
 c.width=c.height=108;c.setAttribute('aria-hidden','true');
 c.getContext('2d').drawImage(ingredientArt,512*(i%3),512*Math.floor(i/3),512,512,0,0,108,108);
 return c;
}
const ingredients=['Картофель','Морковь','Мясо','Лук','Окунь','Соль'];
const ingredientCost=[1,1,3,1,2,1];
const emptyStore=()=>({bins:[0,0,0,0,0,0],cups:[],limit:3,used:0});
let store=emptyStore();
function portions(s=store){
 const a=s.bins;
 return Math.min(s.cups.length,Math.min(a[0],a[1])+Math.min(a[2],a[3])+Math.min(a[4],a[5]));
}
const available=()=>stock.length+portions();
function shelves(s=store){
 const a=s.bins;
 return Math.max(s.cups.length,Math.max(a[0],a[1])+Math.max(a[2],a[3])+Math.max(a[4],a[5]));
}
// A full bin of a single ingredient must not strand the player without a sale.
function reserveSilver(s=store){
 if(stock.length||portions(s)||tables.some(g=>waiting(g)||cooked(g)))return 0;
 let cost=Infinity;
 for(let i=0;i<6;i+=2){
  if(s.bins[i]||s.bins[i+1]||shelves({...s,cups:[]})<Math.max(capacity(),shelves(s)))
   cost=Math.min(cost,(s.bins[i]?0:ingredientCost[i])+(s.bins[i+1]?0:ingredientCost[i+1]));
 }
 return cost+(s.cups.length?0:1);
}
function storedCost(s){
 return s.bins.reduce((sum,n,i)=>sum+n*ingredientCost[i],0)+s.cups.reduce((sum,i)=>sum+menu(i).drink.cost,0);
}
function validStore(d){
 const s=d.store;
 return !!s&&Array.isArray(s.bins)&&s.bins.length===6&&s.bins.every(n=>Number.isInteger(n)&&n>=0&&n<=24)&&
  Array.isArray(s.cups)&&s.cups.length<=24&&s.cups.every(n=>Number.isInteger(n)&&n>=0&&n<36&&n%3===0)&&
  [0,3,5].includes(s.limit)&&Number.isSafeInteger(s.used)&&s.used>=0&&s.used<=d.served+d.tables.length&&
  (d.served>0||(!s.used&&!shelves(s)))&&shelves(s)+d.stock.length<=(d.build?.left===0?24:18);
}
const rationed=()=>store.limit>0&&store.used>=store.limit;
const cupKind=n=>Math.floor(n/3)%3;
function rawOrder(recipe){
 const food=recipe%3,drink=cupKind(recipe);
 if(!store.bins[2*food]||!store.bins[2*food+1])return null;
 const n=store.cups.find(i=>cupKind(i)===drink);
 return n===undefined?null:n+food;
}
function reserveRaw(item){
 const k=item%3*2;
 store.bins[k]--;store.bins[k+1]--;
 store.cups.splice(store.cups.indexOf(item-item%3),1);
 store.used++;
}
function nextRaw(){
 if(rationed()||!store.cups.length)return null;
 for(let j=0;j<3;j++){
  const item=rawOrder((store.used+j)%3+cupKind(store.cups[0])*3);
  if(item!==null)return item;
 }
 return null;
}
function draftStore(cart,limit){
 const s={...store,bins:store.bins.map((n,i)=>n+cart[i]),cups:store.cups.slice(),limit};
 // Interleave drinks from the same delivery, preserving older lots first.
 for(let j=0;j<Math.max(...cart.slice(6));j++)
  for(let i=0;i<3;i++)if(j<cart[6+i])s.cups.push(offer(i*3));
 return s;
}
function provisionPanel(){
 if(!served||shift.mode!=='open')return;
 const cart=Array(9).fill(0);
 let page=0,limit=store.limit;
 popup('Ларь · '+cash+' сер.','Запас на несколько дней','','Купить',()=>{
  const {s,cost,error}=quote();
  if(error||shift.mode!=='open')return;
  cash-=cost;store=s;
  updateService();goal();saveGame();
 });
 illustration(2);
 const box=ui('div','extra bins');
 $('#ok').before(box);
 $('#back').textContent='К меню';
 $('#back').onclick=()=>{dlg.close();market()};
 const tabs=ui('div','binTabs'),list=ui('div','binList'),limits=ui('div','binTabs'),hint=ui('div','binHint');
 box.append(tabs,list,ui('small','','Из запаса за смену'),limits,hint);
 function option(row,text,fn){
  const btn=ui('button','',text);row.append(btn);btn.onclick=fn;return btn;
 }
 for(const [i,t] of ['Продукты','Напитки'].entries())option(tabs,t,()=>{page=i;render()});
 for(const n of [3,5,0])option(limits,n?String(n):'Без лимита',()=>{limit=n;refresh()});
 function quote(){
  const s=draftStore(cart,limit),cost=storedCost(s)-storedCost(store);
  const error=shelves(s)+stock.length>Math.max(capacity(),shelves()+stock.length)?'Ларь полон':
   cost>cash?'Не хватает '+(cost-cash)+' сер.':
   cost&&cash-cost<reserveSilver(s)?'Нужны блюдо и напиток':'';
  return {s,cost,error};
 }
 function refresh(){
  const {s,cost,error}=quote();
  [...limits.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',[3,5,0][i]===limit));
  for(const row of list.querySelectorAll('.binItem')){
   const i=+row.dataset.i;
   row.querySelector('b').textContent=cart[i]?'+'+cart[i]:'0';
   row.querySelector('button').disabled=!cart[i];
   row.lastChild.disabled=cart[i]+5>capacity();
   row.lastChild.previousSibling.disabled=cart[i]>=capacity();
  }
  const meals=portions(s);
  hint.textContent='Заказов в запасе '+meals+' · Мест '+(shelves(s)+stock.length)+' / '+capacity()+
   '\nСегодня выдано '+store.used+(limit?' из '+limit:'')+(!s.cups.length?' · Добавь напитки':!meals?' · Нужна пара продуктов':'');
  $('#ok').disabled=!!error||(!cost&&limit===store.limit);
  $('#ok').textContent=error||(cost?'Купить · '+cost+' сер.':'Применить лимит');
 }
 function render(){
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===page));
  list.replaceChildren();
  for(let i=page?6:0;i<(page?9:6);i++){
   const name=page?drinks[i-6].name:ingredients[i],price=page?menu(offer((i-6)*3)).drink.cost:ingredientCost[i];
   const qty=page?store.cups.filter(v=>cupKind(v)===i-6).length:store.bins[i];
   const row=ui('div','binItem');row.dataset.i=i;
   const label=ui('span','',name);
   label.append(ui('em','',price+' сер. · Есть '+qty));
   row.append(page?plate(i-3):ingredientIcon(i),label);
   option(row,'−',()=>{cart[i]--;refresh()}).setAttribute('aria-label','Убрать · '+name);
   row.append(ui('b'));
   option(row,'+',()=>{cart[i]++;refresh()}).setAttribute('aria-label','Добавить · '+name);
   option(row,'+5',()=>{cart[i]+=5;refresh()}).setAttribute('aria-label','Пять · '+name);
   list.append(row);
  }
  if(page)list.append(ui('p','','Бром подаст одну кружку к блюду. Списание при приёме заказа. Остатки переходят на завтра.'));
  refresh();
 }
 render();
}
