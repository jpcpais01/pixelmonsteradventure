import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const runs=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {simulate}=await import('/src/clock.ts')
    const {dist}=await import('/src/world.ts')
    const g=new Game()
    g.choose()
    g.grace=Infinity
    const results=[]
    for(const hz of [30,60,90,120,144]){
      const dt=1/hz
      Object.assign(g.hero,{x:0,y:7})
      g.resetPet()
      Object.assign(g.pet,{x:-46,y:7})
      g.go({x:390,y:7})
      let peak=0,stalls=0,blocked=0,drift=0,tail=0
      for(let i=0;i<hz*5;i++){
        const at={...g.pet}
        simulate(dt,g)
        peak=Math.max(peak,dist(at,g.pet)*hz)
        if(!g.world.walkable(g.pet.x,g.pet.y))blocked++
        if(i/hz>1&&i/hz<3){
          if(!g.pet.moving)stalls++
          drift=Math.max(drift,Math.abs(119-dist(at,g.pet)*hz))
        }
        if(i/hz>4&&g.pet.moving)tail++
      }
      const gap=dist(g.pet,g.hero)
      let maxGap=0
      for(const to of [{x:400,y:65},{x:235,y:7},{x:-170,y:100},{x:-364,y:4},{x:0,y:0}]){
        g.go(to)
        for(let i=0;i<hz*7;i++){
          const at={...g.pet}
          simulate(dt,g)
          peak=Math.max(peak,dist(at,g.pet)*hz)
          maxGap=Math.max(maxGap,dist(g.pet,g.hero))
          if(!g.world.walkable(g.pet.x,g.pet.y))blocked++
          if(!g.path.length&&!g.pet.moving)break
        }
      }
      results.push({hz,peak,stalls,blocked,tail,gap,drift,maxGap})
    }
    return results
  })
  console.table(runs)
  for(const r of runs){
    assert.equal(r.stalls+r.blocked+r.tail,0)
    assert.ok(r.peak<=164.01&&r.drift<.15)
    assert.ok(Math.abs(r.gap-46)<.5&&r.maxGap<72)
  }
}finally{await browser.close()}
