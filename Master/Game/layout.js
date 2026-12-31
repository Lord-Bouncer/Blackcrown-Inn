// Floor rectangles use a bottom centre in game pixels. Their depth is independent of sprite height.
const angles=loadImage('../Art/Hall/Angles.png'),seating=loadImage('../Art/Hall/Seating.png');
const originalTables=()=>[{id:4,u:144,v:528,r:0},{id:5,u:144,v:684,r:0}];
let starters=originalTables(),snapGrid=true,layout;
const fixedFloor=[[54,248,260,329],[110,187,209,276],[240,382,190,249],[362,485,321,371]];
const reserved=[...fixedFloor,[318,410,660,730],[388,464,205,234]];
const overlap=([l,r,t,b],[L,R,T,B])=>l<R&&L<r&&t<B&&T<b;
const smallTable=id=>[3,8,9].includes(id);
const tableNo=p=>p.id>=8?p.id-5:smallTable(p.id)?2:p.id-4;
function sizeOf(p){
 if(p.id===7)return [32,32];
 if(p.id===6)return p.r%2?[32,96]:[96,32];
 if(p.id===1)return [64,64];
 const dims=p.id<3?[64,32]:[smallTable(p.id)?128:192,64];
 return p.r%2?dims.reverse():dims;
}
function box(p){
 const [w,h]=sizeOf(p);
 return [p.u-w/2,p.u+w/2,p.v-h,p.v];
}
function within([l,r,t,b]){
 const margin=Math.max(22,42-(t-212)*.17);
 return l>=margin&&r<=512-margin&&t>=212&&b<=716;
}
function fitsFloor(p){
 const [l,r,t,b]=box(p);
 const [width,height]=p.id<3?fixtureSize(p):[0,0];
 const top=p.id<3?b-height:t-12;
 const overhang=Math.max(0,(width-(r-l))/2);
 if(p.room)return upperBounds([l-overhang,r+overhang,t,b]);
 const edge=Math.max(22,52-(Math.max(212,top)-212)*.17);
 return within([l,r,t,b])&&l-overhang>=edge&&r+overhang<=512-edge;
}
function tablePose(p){
 const [w,h]=sizeOf(p),cx=p.u,cy=p.v-h/2,r=p.r||0;
 const [ax,ay]=[[1,0],[0,1],[-1,0],[0,-1]][r];
 const arm=smallTable(p.id)?40:72;
 const sx=cx-arm*ax,sy=cy-arm*ay,tx=cx+22*ax,ty=cy+22*ay;
 return {sx,sy,tx,ty,r,w,h,short:smallTable(p.id)};
}
// One flood from the door proves that every interaction remains reachable.
// The same predecessor map supplies the guests' paths in both directions.
function solve(items,hero=null){
 const active=items.filter(p=>!p.room&&p.u!==null),rects=active.map(box);
 for(let i=0;i<rects.length;i++){
  const area=rects[i];
  if(!fitsFloor(active[i]))return {error:'За границей пола'};
  if(reserved.some(q=>overlap(q,area))||rects.slice(0,i).some(q=>overlap(q,area)))return {error:'Место занято'};
 }
 const mask=new Uint8Array(128*192);
 function block([l,r,t,b],mx,my){
  const first=Math.max(0,Math.ceil((l-mx)/4)),end=Math.min(128,Math.floor((r+mx)/4)+1);
  for(let j=Math.ceil((t-my)/4);j<=(b+my)/4;j++)mask.fill(1,j*128+first,j*128+end);
 }
 fixedFloor.forEach(q=>block(q,0,0));rects.forEach(q=>block(q,12,6));
 const key=(a,b)=>Math.round(b/4)*128+Math.round(a/4);
 const start=key(364,716),prev=new Int32Array(mask.length),queue=new Int32Array(mask.length);
 if(mask[start]||mask[key(364,680)])return {error:'Освободи вход'};
 queue[0]=start;prev[start]=-1;
 const steps=[-128,-1,1,128];
 let tail=1;
 for(let j=0;j<tail;j++){
  const k=queue[j];
  for(const delta of steps){
   const next=k+delta,col=next%128;
   if(next<56*128||next>=180*128||col<12||col>116||mask[next]||prev[next])continue;
   prev[next]=k;queue[tail++]=next;
  }
 }
 if(hero&&!prev[key(...hero)])return {error:'Оставь место герою'};
 const points=[];
 for(const i of [1,2,3,4,6]){
  const [a,b]=hallSpots[i].slice(3);
  if(!prev[key(a,b)])return {error:'Закрыт проход · '+hallSpots[i][0]};
 }
 const xy=k=>[(k%128)*4,(k>>7)*4];
 function near(a,b,dist){
  let best=0,score=dist*dist;
  for(let j=0;j<tail;j++){
   const k=queue[j],d=((k%128)*4-a)**2+((k>>7)*4-b)**2;
   if(d<score){best=k;score=d}
  }
  return best;
 }
 for(const p of active.filter(q=>q.id===6||q.id===7)){
  const [l,r,t,b]=box(p);
  const candidates=[[p.u,b+8],[l-16,(t+b)/2],[p.u,t-8],[r+16,(t+b)/2]];
  if(!candidates.some(([a,y],j)=>(j===p.r||p.id===7)&&prev[key(a,y)]))return {error:'Оставь подход к припасам'};
 }
 for(const p of active.filter(q=>isTable(q.id))){
  const pose=tablePose(p),{sx,sy,tx,ty}=pose;
  const seat=near(sx,sy+22,52),service=near(tx,ty+28,76);
  if(!seat||!service)return {error:'Оставь проход к столу'};
  const route=aisle(seat);
  if(route.length<2)return {error:'Освободи вход'};
  points[tableNo(p)]={...pose,seat:xy(seat),service:xy(service),route};
 }
 function aisle(seat){
  const route=[];
  for(let k=seat;k>0;k=prev[k]){
   const [a,b]=xy(k),last=route.at(-1),before=route.at(-2);
   if(before&&((before[0]===last[0]&&last[0]===a)||(before[1]===last[1]&&last[1]===b)))route.pop();
   route.push([a,b]);
  }
  return route.reverse();
 }
 const paths=new Map();
 function approach(a,b){
  const key=a+512*b;
  if(!paths.has(key))paths.set(key,aisle(near(a,b,700)));
  return paths.get(key);
 }
 return {points,mask,approach,sideDoor:xy(near(124,368,600))};
}
function installLayout(){
 layout=solve([...starters,...furniture]);
 if(layout.error)throw Error(layout.error);
 layout.points.forEach(({sx,sy,tx,ty,seat,service,r,short,route},i)=>{
  hallSpots[stools[i]]=['Табурет',sx,sy,...seat,24,28];
  hallSpots[desks[i]]=['Стол',tx,ty,...service,short?34:r%2?31:65,!short&&r%2?64:31];
  aisles[i]=route;
 });
}
function seatLayer(layers,i,person,offset,eating=false,pose=layout.points[i]){
 const {sx,sy,r}=pose;
 layers.push([sy+25,()=>{
  ctx.save();ctx.translate(sx,sy-59+offset);
  if(r===2)ctx.scale(-1,1);
  if(person>=3)localSprite(person,3,r===1?1:r===3?2:eating?3:0,0,73);
  else if(r%2){
   const col=person+1;
   ctx.drawImage(seating,Math.round(col*443.5),r===1?0:444,443,443,-42,-5,84,84);
  }else if(person<=0)ctx.drawImage(person<0?roomImages[8]:visitorSeat,338,148,521,991,-19,0,39,75);
  else ctx.drawImage(person===1?courier:fisher,62,1110,174,280,-24,-5,49,80);
  ctx.restore();
 }]);
}
