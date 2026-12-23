import {xiaomi17} from './xiaomi17.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(xiaomi17)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {version}=await import('/package.json')
    document.querySelector('#version').textContent='v'+version
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    Object.assign(g.save,{created:true,xp:720,party:Array.from({length:11},(_,id)=>makeMon(id,3))})
    document.querySelector('#launch').remove()
    r.paint(.03)
    ui.draw()
    // A wide field tap stays on foot even when a mount is unlocked.
    g.go({x:-620,y:7},false,false)
    if(!g.path.length||g.flight)throw Error('World tap summoned a mount')
    ui.update()
    if(document.querySelector('.routeCue').hidden)throw Error('Missing route cue')
    ui.action('cancelRoute')
    if(g.path.length||g.destination||g.pending||g.tracking)throw Error('Route did not clear')
    const pace=(force)=>{
      Object.assign(g.hero,{x:0,y:0})
      g.stop()
      g.stick.x=force
      for(let i=0;i<15;i++)g.update(1/60)
      return Math.hypot(g.hero.x,g.hero.y)
    }
    const ratio=pace(.4)/pace(1)
    if(Math.abs(ratio-.4)>.01)throw Error('Lost analog movement')
    g.stop()
    Object.assign(g.hero,{x:0,y:0});g.resetPet()
    window.travelTest={Game,g,r,ui}
    ui.action('map')
    await document.fonts.ready
  })
  const tap=action=>page.locator('[data-do="'+action+'"]').last().tap()
  const selected=()=>page.evaluate(()=>travelTest.g.mount?.id)
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync(process.env.SHOTS,{recursive:true})
    await page.waitForTimeout(300)
    await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
  }
  assert.equal(await selected(),3)
  await tap('mount9')
  assert.equal(await selected(),9)
  const overflow=[]
  {
    const {width}=xiaomi17.viewport
    const extra=await page.evaluate(()=>{
      const {r,ui}=travelTest
      r.resize();ui.draw()
      const p=document.querySelector('.panel')
      return Math.max(p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight)
    })
    if(extra>2)overflow.push([width,extra])
    await shot('Map-'+width)
  }
  await tap('mount3')
  assert.equal(await selected(),3)
  await tap('mount9')
  await page.evaluate(()=>travelTest.ui.action('journal'))
  await tap('detail9');await shot('Rillhart')
  await tap('detail10');await shot('Lumenray')
  // Test all approaches, including diagonal trails that skim the riverbank.
  const routes=await page.evaluate(async()=>{
    const {g}=travelTest
    const {landing,Flight}=await import('/src/flight.ts')
    const {route,clearTrail}=await import('/src/navigation.ts')
    const {dist}=await import('/src/world.ts')
    let samples=0
    for(const w of g.wild){
      const end=landing(g.world,g.hero,w,true)
      const path=route(g.world,g.hero,end,clearTrail)
      if(!path.length||dist(path.at(-1),end)>.1)throw Error('No trail to group '+w.group)
      const ride=new Flight(g.hero,end,w,g.mount,'',false,path)
      for(let j=0;j<=ride.duration*60;j++){
        const p=ride.sample(j/60)
        if(!g.world.walkable(p.x,p.y))throw Error('Blocked trail to group '+w.group)
        samples++
      }
    }
    return {destinations:g.wild.length,samples}
  })
  const result=await page.evaluate(()=>{
    const {Game,g,r,ui}=travelTest
    const check=(v,msg)=>{if(!v)throw Error(msg)}
    const reloaded=new Game()
    check(reloaded.mount?.id===9,'lost selection')
    check(reloaded.lineup.length===1,'travel changed battle team')
    g.paneTo()
    const m=g.mount
    g.party.find(c=>c.id===9).hp=0
    check(g.mount===m&&!g.party.includes(m),'mount depends on a combat creature')
    g.go({x:960,y:540})
    const ride=g.flight
    check(ride?.trail&&ride.mount===m,'ground path')
    let peak=0,frames=0
    const blocked=[]
    while(g.flight&&frames++<1800){
      const {x,y}=g.hero
      g.update(1/60)
      const p=ride.sample()
      check(!p.height&&!g.fight,'left ground or encountered while riding')
      if(!g.world.walkable(p.x,p.y))blocked.push([p.x,p.y])
      peak=Math.max(peak,Math.hypot(x-p.x,y-p.y)*60)
      if(frames===100||frames===112){r.paint(.016);ui.update()}
    }
    check(!g.flight&&!g.pane&&g.grace>g.time,'bad arrival')
    check(peak>160&&peak<=246,'bad gallop speed')
    check(Math.hypot(g.hero.x-ride.end.x,g.hero.y-ride.end.y)<.01,'missed pin')
    Object.assign(g.hero,{x:0,y:7})
    g.save.quests.index=6
    g.trackQuest()
    check(g.flight?.trail&&g.flight.mount===m,'quest gallop')
    for(let i=0;i<1800&&g.flight;i++)g.update(1/60)
    check(!g.flight&&g.fight,'did not reach encounter')
    return {peak,frames,blocked,segments:ride.trail.path.length}
  })
  console.log({routes,result,overflow,errors})
  assert.deepEqual(result.blocked,[])
  assert.deepEqual(overflow,[])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
