"""Render both occupancy states on every tier and check old decoration anchors."""
from pathlib import Path
import base64
import os
from playwright.sync_api import sync_playwright

out = Path(os.getenv("SHOTS", "/tmp/hall-art"))
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    js = page.evaluate
    page.goto(os.getenv("GAME_URL", "http://127.0.0.1:3000/"))
    page.wait_for_function("ready")
    js("sessionStorage.setItem(sandboxKey,JSON.stringify({...gameData(),grant:0}))")
    page.reload()
    page.wait_for_function("ready")
    js("requestAnimationFrame=()=>0;switchSlot=d=>window.preset=d;Date.now=()=>1800000000000")
    for n in range(1,9):
        for full in (0,1):
            # Also stress the early styles with a late-game crowd in memory.
            result = js("""([n,full])=>{
              trialStart(n>2?2:1,n);
              if(full)fiveTablesDemo(preset);
              else {preset.tables=[null,null];preset.bar=emptyBar();preset.furniture=[]}
              ({task,served,shift,inside,interior,build,kitchenOpen,starters,tables,bar,furniture,x,y}=preset);
              installLayout();setLevel(n>2?2:1);syncGifts();
              ctx.setTransform(2,0,0,2,0,0);
              // Compare opaque silhouettes on each scanline, ignoring the lantern's glow.
              function edge(paint,first){
                ctx.save();ctx.clearRect(0,0,512,768);paint();ctx.restore();
                const data=ctx.getImageData(0,524,512,328).data;
                return Array.from({length:328},(_,y)=>{
                  for(let j=0;j<512;j++){
                    const x=first?j:511-j;
                    if(data[4*(512*y+x)+3]>=192)return x;
                  }
                  return first?512:-1;
                });
              }
              const door=edge(drawKitchenDoor,false);
              const barEdge=edge(()=>{drawBackBar(3000);drawCounter(3000)},true);
              const gaps=door.flatMap((x,i)=>x>=0&&barEdge[i]<512?[(barEdge[i]-x-1)/2]:[]);
              if(!gaps.length||Math.min(...gaps)<8)throw Error('Bar touches kitchen at tier '+n);
              const rug=textile(382,260);
              if(rug.width!==764||rug.height!==520)throw Error('Undersized hall rug');
              drawHall(3000);
              const visible=interior.pieces.filter(q=>q.a!==null);
              return {tier:tier(),invalid:visible.filter(q=>designError(q)),
                ids:visible.map(q=>q.id),image:map.toDataURL().split(',')[1]};
            }""",[n,full])
            assert result['tier']==n and not result['invalid'], (n,result['invalid'])
            if n==8:
                assert 15 not in result["ids"]  # Keep the statue off the occupied stool.
            for first,ids in [(2,[0,30]),(3,[3,4]),(4,[5]),(5,[7]),(6,[9,20]),(7,[17])]:
                if first<=n:
                    assert set(ids)<=set(result['ids']), (n,ids,result['ids'])
            (out/f'z{full}{n}.png').write_bytes(base64.b64decode(result['image']))
    assert js("""()=>{
        const old=[[6,55,411],[31,55,110],[11,410,84],[3,290,538],[0,193,96],[4,314,79]];
        delete interior.placement;
        interior.pieces=old.map(([id,a,b])=>({id,a,b,r:0}));
        syncGifts();
        const state=JSON.stringify(interior);
        syncGifts();
        return state===JSON.stringify(interior)&&interior.pieces.length===old.length&&
          interior.pieces.slice(0,3).every(p=>p.a===null)&&
          interior.pieces.slice(3).every(p=>p.a!==null&&!designError(p))&&
          !!designError({id:7,a:119,b:56,r:0})&&!!designError({id:6,a:55,b:411,r:0});
    }""")
    assert not errors,errors
    print("16 hall frames, fixture clearances and one-time migration PASS")
    browser.close()
