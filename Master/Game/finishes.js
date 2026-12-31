// Colour washes on the floorboards and stone panels only. Cache one 2x layer.
const finishes=[
 [['Дуб',null],['Ясень','#788087'],['Вишня','#8a554c'],['Орех','#513528']],
 [['Камень',null],['Сланец','#52637a'],['Мох','#596b5f'],['Охра','#927451']]
];
let decor=[0,0],sample=null,roomCache=null;
const wornHall=loadImage('../Art/Hall/Worn.png');
function repairStage(){
 return !build||build.left>240+1e-6?0:build.left>120+1e-6?1:build.left>0?2:3;
}
function roomBackground(){
 const [floor,wall]=sample||decor;
 const stage=repairStage();
 if(!floor&&!wall&&stage!==1)return stage?roomImages[0]:wornHall;
 const key=floor*4+wall+16*stage;
 if(roomCache?.key===key)return roomCache.canvas;
 const canvas=document.createElement('canvas');
 canvas.width=1024;canvas.height=1536;
 const c=canvas.getContext('2d');
 c.drawImage(stage<2?wornHall:roomImages[0],0,0);
 if(stage===1){
  c.save();c.clip(new Path2D('M80 422H944L991 679V1443H33V679Z'));
  c.drawImage(roomImages[0],0,0);c.restore();
 }
 function wash(id,n,outline){
  if(!n)return;
  c.fillStyle=finishes[id][n][1];
  const mask=new Path2D(outline);
  c.globalCompositeOperation='color';c.globalAlpha=.72;c.fill(mask);
  c.globalCompositeOperation='multiply';c.globalAlpha=(n===3 && !id) ? .48 : .16;c.fill(mask);
 }
 wash(0,floor,'M80 422H106V407H369V414H408V407H915V422H944L991 679V1443H853V1428H816V1444H638V1428H601V1443H33V679Z');
 wash(1,wall,'M107 151L182 74H289L368 151V383H107Z M409 151L487 74H653L731 151V383H409Z M34 70H78V417L34 650V407L73 365V224L54 195L34 223Z M946 70H990V223L970 195L951 224V365L990 407V650L946 417Z');
 roomCache={key,canvas};return canvas;
}
function startSample(){
 sample=decor.slice();
 path=[];dest=null;
 $('main').classList.add('styling');
 $('#swatches').hidden=false;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=true;
 goal();
}
function sampleLabels(){
 $('#goal').textContent='Отделка зала · Предпросмотр';
 $('#floor').textContent='Пол · '+finishes[0][sample[0]][0];
 $('#wall').textContent='Стены · '+finishes[1][sample[1]][0];
}
function endSample(apply){
 if(apply)decor=sample.slice();
 sample=null;
 $('main').classList.remove('styling');
 $('#swatches').hidden=true;
 $('#guide').disabled=$('#bio').disabled=$('#clock').disabled=false;
 goal();saveGame();
}
$('#floor').onclick=()=>{sample[0]=(sample[0]+1)%4;sampleLabels()};
$('#wall').onclick=()=>{sample[1]=(sample[1]+1)%4;sampleLabels()};
$('#applyStyle').onclick=()=>endSample(true);
$('#cancelStyle').onclick=()=>endSample(false);
