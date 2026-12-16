import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:960,height:600}})
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {road}=await import('/src/world.ts')
    const g=new Game(),r=new Renderer(g)
    g.choose()
    if(!r.scene)throw Error('WebGL scene required')
    const {grass,gl}=r.scene
    const plants=grass.tufts
    const site=plants.find(t=>t.x>45&&t.x<135&&t.y>55&&t.y<138&&t.h>10)
    const home={x:site.x+2,y:site.y+3}
    const clear={x:0,y:0}
    const bend=()=>Math.hypot(site.dx,site.dy)
    const run=n=>{for(let i=0;i<n;i++){g.time+=1/30;r.paint(1/30)}}
    const press=actor=>{
      Object.assign(actor,home)
      r.camera(1);run(7)
      const peak=bend()
      Object.assign(actor,clear)
      r.camera(1);run(36)
      return [peak,bend()]
    }
    const walker=g.wild.find(w=>w.mon.id===0)
    for(const w of g.wild)w.away=1
    Object.assign(g.pet,clear)
    const player=press(g.hero),companion=press(g.pet)
    walker.away=0
    const wild=press(walker)
    g.interact(walker);g.start()
    const fighter=press(g.fight.fighters[0])
    return {player,companion,wild,fighter,gl:gl.getError(),plants:plants.length,
      stray:plants.filter(p=>road(p.x,p.y)<0||!g.world.walkable(p.x,p.y)).length,
      spawns:g.wild.length,species:new Set(g.wild.map(w=>w.mon.id)).size,
      packs:new Set(g.wild.map(w=>w.group)).size,
      largest:Math.max(...g.wild.map(w=>g.wild.filter(a=>a.group===w.group).length))}
  })
  console.log(result)
  assert.equal(result.spawns,37)
  assert.equal(result.species,6)
  assert.equal(result.largest,3)
  assert.equal(result.gl,0)
  assert.equal(result.stray,0)
  for(const [pressed,released] of [result.player,result.companion,result.wild,result.fighter]){
    assert.ok(pressed>.55)
    assert.ok(released<.05)
  }
}finally{await browser.close()}
