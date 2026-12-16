import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Game,saveKey,lighthouseDoor}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {dist}=await import('/src/world.ts')
    const {flightAltitude}=await import('/src/ride.ts')
    const {floor}=await import('/src/depth.ts')
    const {nearby}=await import('/src/navigation.ts')
    const {random}=await import('/src/pixels.ts')
    const {sprite}=await import('/src/sprites.ts')
    Math.random=random(528)
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    const saved=()=>JSON.parse(localStorage[saveKey]).pos
    const action=name=>document.querySelector('#overlay [data-do="'+name+'"]').click()
    const starter=makeMon(0,5),mount=makeMon(3,2)
    Object.assign(g.save,{created:true,party:[starter],quests:{index:6,progress:0}})
    g.trackQuest()
    check(!g.flight&&g.path.length,'no carrier should walk')
    g.save.party.push(mount)
    g.save.quests.index=0
    g.trackQuest()
    check(!g.flight&&g.path.length,'short trip should walk')
    g.save.quests.index=6
    g.go(g.questTarget)
    check(!g.flight&&g.path.length,'free map taps still walk')
    let flights=0,worst=100
    function travel(x,y,quest,hz,draw){
      Object.assign(g.hero,nearby(g.world,{x,y}))
      g.resetPet()
      g.save.quests.index=quest
      r.resize()
      const origin={x:g.hero.x,y:g.hero.y}
      const lead=g.party[0],wallet=g.save.coins,bag=g.save.loot.length
      if(quest===-1){
        g.save.quests.index=3;g.save.lights=7
        g.followSignal()
      }else if(!flights){
        g.paneTo('quests')
        check(document.querySelector('#overlay [data-do=trackQuest]').textContent.includes('Fly with Gale'),'quest CTA')
        action('trackQuest')
      }else g.trackQuest()
      const f=g.flight
      check(f&&f.mount===mount,'did not summon owned bird')
      check(!g.path.length&&document.querySelector('.passage'),'in-flight HUD')
      g.go({x:4,y:4});g.interact();g.trackQuest();g.paneTo('settings')
      check(!g.pane&&g.flight===f,'input interruption')
      const width=r.view.width
      let previous=0,frames=0
      while(g.flight&&frames++<hz*12){
        g.update(1/hz)
        if(!g.flight)break
        const a=f.sample()
        check(a.progress>=previous-1e-8&&a.progress<=1,'reversed')
        previous=a.progress
        if(draw&&frames%Math.ceil(hz/4)===0){
          r.paint(1/hz);ui.update()
          check(r.view.width===width,'reallocated canvas')
          check(!r.scene||!r.scene.gl.getError(),'WebGL error')
        }else r.camera(1/hz)
        if(r.scene){
          const q=r.lens.project(a.x,a.y,flightAltitude(f,a))
          const margin=Math.min(q.x,r.w-q.x,q.y,r.h-q.y)
          worst=Math.min(worst,Math.round(margin))
          check(margin>=22,'camera lost rider '+JSON.stringify([x,y,quest,a.progress,q,r.w,r.h]))
          if(a.height>.99)check(r.lens.cz>floor(a.x,a.y)+58,'camera did not rise')
        }
        if(frames===hz*2){
          g.persist()
          check(dist(origin,saved())===0,'saved airborne position')
        }
      }
      check(!g.flight&&g.pane===(quest===-1?'coast':'encounter'),'automatic arrival')
      check(!document.querySelector('.passage'),'stale flight HUD')
      check(g.world.walkable(g.hero.x,g.hero.y)&&dist(g.hero,saved())<.01,'unsafe landing')
      check(g.world.walkable(g.pet.x,g.pet.y)&&dist(g.hero,g.pet)<98,'leader missing')
      check(g.party[0]===lead&&wallet===g.save.coins&&bag===g.save.loot.length,'roster or inventory changed')
      if(quest===-1)check(dist(g.hero,lighthouseDoor)<49,'missed door')
      else check(g.group.includes(f.target)&&dist(g.hero,f.target)<90,'wrong encounter')
      flights++
    }
    travel(-400,130,6,60,true)
    g.save.party.reverse();mount.level=5;g.save.time=310
    travel(1560,-420,7,90,true)
    g.save.close=true;g.save.low=true
    for(const [x,y,q] of [[-750,380,15],[0,0,-1],[1512,-60,2],[850,-543,10],[-450,-495,3],[40,566,15],[1300,500,8]])
      travel(x,y,q,30,false)
    const c=document.createElement('canvas'),p=c.getContext('2d')
    c.width=c.height=256
    for(const evo of [false,true])for(let dir=0;dir<16;dir++)for(let frame=0;frame<32;frame++){
      p.clearRect(0,0,256,256)
      sprite(p,3,128,165,2,dir*Math.PI/8,frame/32,'wings',evo)
      const data=p.getImageData(0,0,256,256).data
      let count=0
      for(let i=3;i<data.length;i+=4)if(data[i])count++
      check(count>2000,'empty wing frame')
    }
    r.fallback();g.save.close=false
    travel(-640,30,4,60,true)
    return {flights,worst,wingFrames:1024}
  })
  console.log(result)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
