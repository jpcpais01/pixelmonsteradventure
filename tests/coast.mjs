import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Game,saveKey,lighthouseDoor}=await import('/src/game.ts')
    const {signals,mill,prize}=await import('/src/coastStory.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {route,clear}=await import('/src/navigation.ts')
    const {shore}=await import('/src/coast.ts')
    const {dist}=await import('/src/world.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {random}=await import('/src/pixels.ts')
    Math.random=random(521)
    // Migrate an existing keeper with a full original roster and progress.
    localStorage[saveKey]=JSON.stringify({created:true,party:Array.from({length:6},(_,i)=>makeMon(i,9)),support:[1,2],loot:[0,14],quests:{index:4,progress:1}})
    const g=new Game(),check=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify([g.pane,g.hero,g.pending,g.save.lights]))}
    check(g.save.lights===0&&g.save.loot.join(',')==='0,14','migration')
    for(let y=-620;y<=620;y++)check(!g.world.walkable(shore(y),y),'water')
    for(const start of [{x:840,y:8},{x:840,y:399}]){
      for(const to of [lighthouseDoor,{x:mill.x,y:mill.y+19},...signals.map(s=>({x:s.x,y:s.y+19}))]){
        const path=route(g.world,start,to)
        check(path.length&&dist(path.at(-1),to)<1&&path.every((p,i)=>clear(g.world,path[i-1]??start,p)),'route '+JSON.stringify(to))
      }
    }
    const travel=pane=>{
      for(let i=0;i<60*40&&!g.pane&&!(pane==='battle'&&g.fight);i++)g.update(1/60)
      check(pane==='battle'?g.fight&&!g.pane:g.pane===pane,'expected '+pane)
    }
    const history=JSON.stringify(g.save.quests)
    for(let i=0;i<3;i++){
      g.followSignal();travel('battle')
      check(g.group[0].group===signals[i].group,'guardian')
      if(i===0){
        g.finish('flee')
        check(!g.save.lights,'flee')
        g.followSignal();travel('battle')
      }
      travel('win')
      check(g.save.lights===(2<<i)-1,'light')
      check(g.party.some(m=>m.id===6+i),'link '+i)
    }
    g.followSignal();travel('coast')
    const coins=g.save.coins,xp=g.save.xp
    g.followSignal();g.followSignal()
    check(g.pane==='coastReward'&&g.save.lights===15&&g.save.coins===coins+prize.coins&&g.save.xp===xp+prize.xp,'claim once')
    const loaded=new Game()
    check(loaded.save.lights===15&&loaded.save.gear.items.some(a=>a.slot===6&&a.tier===3),'save')
    check(loaded.area===5&&loaded.party.length===9&&JSON.stringify(loaded.save.quests)===history,'independent progress')
    const r=new Renderer(loaded),ui=new UI(loaded,r)
    window.coast={g:loaded,r,ui}
    for(const low of [false,true]){
      loaded.save.low=low;r.resize();r.paint(.04)
      check(r.scene&&r.scene.gl.getError()===0,'render')
    }
    loaded.paneTo('map')
    return {lights:loaded.save.lights,party:loaded.party.map(m=>m.id),wins:loaded.save.wins}
  })
  console.log(result)
  for(const [width,height] of [[1280,800],[390,844],[844,390]]){
    await page.setViewportSize({width,height})
    for(const pane of ['journal','map','coast','party']){
      const overflow=await page.evaluate(pane=>{
        const {g,r,ui}=window.coast
        r.resize();g.paneTo(pane);ui.draw()
        const p=document.querySelector('.panel')
        return p.scrollWidth-p.clientWidth
      },pane)
      assert.ok(overflow<=1,JSON.stringify({width,pane,overflow}))
    }
  }
  await page.evaluate(()=>window.coast.g.paneTo('map'))
  const atlas=page.locator('.atlas canvas')
  await page.waitForTimeout(360)
  const box=await atlas.boundingBox()
  await page.mouse.click(box.x+box.width*3270/3980,box.y+box.height*1560/2592)
  // The keeper's position after the last battle can put the same pin
  // on either side of the flight threshold.
  const trip=await page.evaluate(()=>{
    const {g}=window.coast
    return {from:{x:g.hero.x,y:g.hero.y},walk:g.destination,flight:g.flight?.end,pane:g.pane}
  })
  console.log('Coast map trip',trip)
  assert.ok(!trip.pane&&Math.abs((trip.walk??trip.flight)?.x-1190)<18)
  await page.evaluate(()=>{
    const {g,r}=window.coast
    r.fallback();r.resize();r.paint(.033)
    g.paneTo('journal');g.detail=8;g.render()
  })
  assert.deepEqual(errors,[])
}finally{await browser.close()}
