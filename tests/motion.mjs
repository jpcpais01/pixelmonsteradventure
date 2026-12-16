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
  const recovery=await page.evaluate(async()=>{
    const {Follow}=await import('/src/motion.ts')
    const {dist}=await import('/src/world.ts')
    const {clear}=await import('/src/navigation.ts')
    const body=(x,y)=>({x,y,angle:0,distance:0,moving:false})
    // Both arms of this corridor fall between the 8px navigation cells.
    // The follower must remember the exact corner until it passes it.
    const bend=(x,y)=>Math.abs(y+35)<=1.5&&x<=4.5||Math.abs(x-3)<=1.5&&y>=-36.5
    const paths=[
      {name:'narrow bend',hero:body(-39,-35),pet:body(-85,-35),walkable:bend,
        walk(h,step){if(h.x<3)h.x=Math.min(3,h.x+step);else h.y=Math.min(60,h.y+step)}},
      {name:'wall detour',hero:body(30,0),pet:body(-30,0),
        walkable:(x,y)=>Math.abs(x)>8||Math.abs(y)>24},
      {name:'isolated spawn',hero:body(18,30),pet:body(-23,30),recall:true,
        walkable:x=>Math.abs(x)>14},
      {name:'invalid spawn',hero:body(24,30),pet:body(0,30),recall:true,
        walkable:x=>Math.abs(x)>8},
      {name:'cross-river relocation',hero:body(-42,0),pet:body(-88,0),recall:true,
        walkable:x=>Math.abs(x)>8,walk(h,step,i){if(i===2)h.x=48}},
    ]
    const results=[]
    for(const hz of [60,144]){
      for(const path of paths){
        const follow=new Follow()
        const hero={...path.hero},pet={...path.pet}
        const world={walkable:path.walkable}
        let blocked=0,recalls=0,maxGap=0
        for(let i=0;i<3*hz;i++){
          path.walk?.(hero,119/hz,i)
          const previous={...pet}
          follow.update(hero,pet,world,1/hz)
          const distance=dist(previous,pet)
          if(!world.walkable(pet.x,pet.y))blocked++
          if(distance*hz>164.01){
            recalls++
            if(pet.distance!==previous.distance||pet.moving)throw Error('Recall counted as walking')
          }
          maxGap=Math.max(maxGap,dist(hero,pet))
        }
        results.push({name:path.name,hz,blocked,recalls,expected:+!!path.recall,
          maxGap,gap:dist(hero,pet),visible:clear(world,hero,pet),moving:pet.moving})
      }
    }
    return results
  })
  console.table(recovery)
  for(const r of recovery){
    assert.equal(r.blocked,0)
    assert.equal(r.recalls,r.expected)
    assert.ok(r.visible&&!r.moving&&r.gap<=46.25)
    if(r.name==='narrow bend')assert.ok(r.maxGap<60&&r.gap>45.75)
  }
}finally{await browser.close()}
