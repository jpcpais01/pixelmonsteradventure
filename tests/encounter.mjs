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
    const {dist}=await import('/src/world.ts')
    const {random}=await import('/src/pixels.ts')
    const {version}=await import('/package.json')
    document.querySelector('#version').textContent='v'+version
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    const wild=g.wild.find(w=>w.group===0)
    const reset=(close,running)=>{
      Math.random=random(104)
      if(g.fight)g.finish('flee')
      g.paneTo()
      Object.assign(g.save,{created:true,close,party:[makeMon(0),makeMon(1),makeMon(5)],support:[1,5],time:45})
      Object.assign(g.hero,{x:0,y:7,angle:2.33})
      g.grace=0;g.effects.length=0
      g.resetPet()
      Object.assign(wild,{...wild.home,away:0,goal:undefined,timer:5,speed:0,angle:-.74})
      if(!running){
        Object.assign(g.hero,{x:wild.x+48,y:wild.y})
        g.resetPet()
      }else g.go(wild)
      ui.draw();r.resize()
    }
    const check=(ok,message)=>{if(!ok)throw Error(message)}
    window.measure=(close,running,hz)=>{
      reset(close,running)
      const dt=1/hz
      let start=0,previous=r.screen(g.hero)
      for(let i=0;i<3*hz&&!g.fight;i++){
        previous=r.screen(g.hero)
        if(running)g.update(dt)
        else g.go(wild,true)
        if(g.fight)break
        r.camera(dt)
      }
      check(g.fight&&!g.pane,'Battle did not start')
      const [leader,,,foe]=g.fight.fighters
      check(leader.field===g.pet&&foe.field===wild,'Lost field actors')
      for(const f of [leader,foe]){
        check(dist(f,f.field)<.001&&f.angle===f.field.angle,'Changed position or heading')
      }
      const width=r.w
      r.camera(dt)
      start=dist(previous,r.screen(g.hero))
      check(start<Math.max(1,130*r.scale*dt),'Camera jumped '+start+' pixels')
      check(width===r.w,'Instant zoom')
      const from={...g.hero}
      let maxSpeed=0,maxZoom=0,lastWidth=r.w
      for(let i=0;i<hz;i++){
        const pos={...g.hero}
        g.update(dt);r.camera(dt)
        const speed=dist(g.hero,pos)/dt
        maxSpeed=Math.max(speed,maxSpeed)
        if(!i&&!running)check(speed<40,'Keeper launched from rest')
        if(!i&&running)check(speed>45,'Keeper lost momentum')
        // The battle framing is between normal and close view. Allow
        // subpixel adjustments as the fighters spread during the transition.
        const reversal=close?lastWidth-r.w:r.w-lastWidth
        check(reversal*r.scale<.5,'Zoom reversed')
        maxZoom=Math.max(maxZoom,Math.abs(r.w/lastWidth-1)*hz)
        lastWidth=r.w
      }
      check(close?r.w>width:r.w<width,'Wrong battle zoom direction')
      check(maxZoom<1.6,'Zoom rate '+maxZoom)
      check(maxSpeed<=120&&dist(g.hero,from)>18,'Flank movement '+maxSpeed)
      return {close,running,hz,start,maxSpeed,maxZoom,travel:dist(g.hero,from)}
    }
    window.encounter={g,r,ui,reset}
    await document.fonts.ready
  })
  const results=await page.evaluate(()=>[measure(false,true,60),measure(true,true,60),measure(true,false,30),measure(false,false,120)])
  console.table(results)
  const dir=process.env.SHOTS
  const snap=name=>page.screenshot({path:dir+'/'+name+'.png'})
  await page.evaluate(()=>encounter.reset(false,true))
  if(dir){
    mkdirSync(dir,{recursive:true})
    for(let i=0;i<(process.env.CLIP?90:1);i++){
      await page.evaluate(()=>{
        const {g,r,ui}=encounter
        g.update(1/60);g.update(1/60);r.paint(1/30);ui.update()
      })
      await snap(String(i).padStart(3,'0'))
    }
  }
  for(const outcome of ['win','lose']){
    await page.evaluate(outcome=>{
      const {g,r,reset}=encounter
      if(outcome==='lose'){reset(false,false);g.interact(g.wild.find(w=>w.group===0))}
      for(let i=0;i<1500&&!g.pane;i++){
        if(outcome==='lose')for(const m of g.party)m.hp=0
        g.update(1/60);r.camera(1/60)
      }
      if(g.pane!==outcome)throw Error('Missing '+outcome)
      r.paint(1/60)
    },outcome)
    const panel=page.locator('.outcome')
    await panel.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    const box=await panel.boundingBox()
    assert.ok(box.width<=360&&box.height<=(outcome==='win'?220:132),JSON.stringify(box))
    if(dir)await snap(outcome)
    if(outcome==='win'){
      assert.match(await panel.innerText(),/21 XP each/)
      assert.equal(await panel.locator('[data-do=recruit]').count(),0)
      assert.equal(await panel.locator('[data-do="adv:gate:3"]').count(),1)
      assert.equal(await page.evaluate(()=>encounter.g.party.length),3)
    }else{
      assert.equal(await panel.locator('button').count(),1)
      await panel.locator('[data-do=close]').tap()
      assert.ok(await page.evaluate(()=>!encounter.g.pane&&encounter.g.party.every(m=>m.hp>0)))
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
