// The pattern is woven at 2 physical pixels per map unit. Never enlarge a catalogue thumbnail.
const textileCache=new Map();
function textile(width,height){
 const W=2*width,H=2*height,key=W+'x'+H;
 if(textileCache.has(key))return textileCache.get(key);
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const g=canvas.getContext('2d'),runner=W<H,small=Math.min(W,H)<250;
 const left=runner?1:10,top=runner?10:1,w=W-2*left,h=H-2*top;
 const red='#702c27',blue='#222a32',dark='#301b1b',gold='#ba8a50',cream='#d3b479',rust='#98452f',sage='#617064';
 const unit=Math.min(w,h)/500;
 let seed=431;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function rect(x,y,a,b,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
 function poly(radii,col,phase=0){
  g.fillStyle=col;g.beginPath();
  radii.forEach((v,i)=>{const a=i*2*Math.PI/radii.length+phase;g.lineTo(Math.round(v*Math.cos(a)),Math.round(v*Math.sin(a)))});
  g.closePath();g.fill();
 }
 function star(n,r,inner,col){
  poly(Array.from({length:2*n},(_,i)=>i%2?inner:r),col);
 }
 function bloom(x,y,r,ink){
  g.save();g.translate(x,y);
  star(8,r,r*.61,dark);star(8,r*.89,r*.52,ink);star(4,r*.61,r*.31,red);
  star(4,r*.27,r*.18,cream);g.restore();
 }
 for(let i=1;i<(runner?w:h);i+=3){
  const n=4+Math.floor(rnd()*6),c=rnd()>.5?'#976a43':'#b68b5c';
  if(runner){rect(i,10-n,2,n,c);rect(i,H-10,2,n,c)}
  else{rect(10-n,i, n,2,c);rect(W-10,i,n,2,c)}
 }
 g.translate(left,top);
 const border=small?20:Math.round(unit*54);
 for(const [f,c] of [[0,dark],[.045,gold],[.08,red],[.16,gold],[.2,dark],[.23,blue],[.77,dark],[.8,gold],[.84,red],[.94,gold],[1,dark],[1.04,red]]){
  const d=Math.round(f*border);rect(d,d,w-2*d,h-2*d,c);
 }
 for(let side=0;side<4;side++){
  g.save();g.translate([0,w,w,0][side],[0,0,h,h][side]);g.rotate(Math.PI*side/2);
  const length=side%2?h:w,n=Math.round((length-border)/(border*.62));
  for(let i=0;i<n;i++){
   const x=border/2+i*(length-border)/n;
   bloom(x,border/2,border*.27,i%2?sage:gold);
   rect(x+border*.28,border*.47,3,3,cream);
  }
  g.restore();
 }
 const step=small?32:Math.round(unit*64);
 g.save();g.beginPath();g.rect(border+2,border+2,w-2*border-4,h-2*border-4);g.clip();
 for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
  const x=w/2+step*(i+(j%2)*.5),y=h/2+step*j*.68;
  if(x<0||x>w||y<0||y>h)continue;
  bloom(x,y,step*.18,j%2?'#9c6441':'#a66c49');
  rect(x+step*.48,y-2,4,4,'#a1623d');
 }
 for(const x of [border,w-border])for(const y of [border,h-border]){
  g.save();g.translate(x,y);const r=Math.min(w,h)*.225;
  for(const [scale,c] of [[1,dark],[.97,gold],[.93,blue],[.76,sage],[.72,blue]])star(4,r*scale,r*.64*scale,c);
  bloom(0,0,r*.59,gold);g.restore();
 }
 g.restore();
 for(const y of runner?[h*.23,h*.5,h*.77]:[h/2]){
  g.save();g.translate(w/2,y);
  const r=Math.min(w*.37,h*(runner ? .136 : .34));
  g.scale(r/100,r/100);
  for(const [k,c] of [[100,dark],[97,gold],[94,blue],[85,sage],[82,blue],[62,gold],[60,dark],[57,rust]]){
   star(8,k,k*.73,c);
  }
  for(let j=0;j<8;j++){
   bloom(72,0,10,gold);bloom(40,0,9,cream);g.rotate(Math.PI/4);
  }
  star(8,38,19,blue);bloom(0,0,26,cream);g.restore();
 }
 const pixels=g.getImageData(0,0,W,H),d=pixels.data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const k=4*(y*W+x);
  const f=.94+(.5-rnd())*.19+((x+y)%2 ? .048 : -.048)+.04*Math.sin(y*.17);
  for(let j=0;j<3;j++)d[k+j]*=f;
 }
 g.putImageData(pixels,0,0);textileCache.set(key,canvas);return canvas;
}
function drawWeave(c,x,y,width,height){
 c.save();c.shadowOffsetY=2;c.shadowBlur=3;c.shadowColor='#100906b0';
 c.drawImage(textile(width,height),x-width/2,y-height/2,width,height);c.restore();
}
