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
    // Check both joints of each live blade throughout a running pass.
    // End-state checks alone do not catch a single flipped frame.
    const crossing={inversions:0,reversals:0,contacts:0}
    const prev=new Map()
    const tuft=plants.filter(t=>t.x>45&&t.x<135&&t.y>55&&t.y<138).sort((a,b)=>b.h-a.h)[0]
    for(let i=0;i<60;i++){
      Object.assign(g.hero,{x:tuft.x+(i-26)*1.8,y:tuft.y+(i-26)*.55,moving:true,angle:.29,distance:1.88*i})
      g.time+=1/60
      if(!i)r.camera(1)
      r.paint(1/60)
      const v=grass.data
      grass.visible.forEach((t,index)=>{
        if(Math.hypot(t.dx,t.dy)<=.1)return
        crossing.contacts++
        const y=k=>{
          const offset=index*36+k*12
          return r.lens.project(v[offset],v[offset+1],v[offset+2]).y
        }
        if(y(0)<y(1)||y(1)<y(2))crossing.inversions++
        const last=prev.get(t)
        if(last&&last[0]*t.targetX+last[1]*t.targetY<-.2)crossing.reversals++
        prev.set(t,[t.targetX,t.targetY])
      })
    }
    const player=press(g.hero),companion=press(g.pet)
    walker.away=0
    const wild=press(walker)
    g.interact(walker);g.start()
    const fighter=press(g.fight.fighters[0])
    return {crossing,player,companion,wild,fighter,gl:gl.getError(),plants:plants.length,
      stray:plants.filter(p=>road(p.x,p.y)<0||!g.world.walkable(p.x,p.y)).length,
      spawns:g.wild.length,species:new Set(g.wild.map(w=>w.mon.id)).size,
      packs:new Set(g.wild.map(w=>w.group)).size,
      largest:Math.max(...g.wild.map(w=>g.wild.filter(a=>a.group===w.group).length))}
  })
  console.log(result)
  assert.ok(result.crossing.contacts>50)
  assert.equal(result.crossing.inversions+result.crossing.reversals,0)
  assert.equal(result.spawns,126)
  assert.equal(result.packs,67)
  assert.equal(result.species,9)
  assert.equal(result.largest,3)
  assert.equal(result.gl,0)
  assert.equal(result.stray,0)
  for(const [pressed,released] of [result.player,result.companion,result.wild,result.fighter]){
    assert.ok(pressed>.55)
    assert.ok(released<.05)
  }
}finally{await browser.close()}
