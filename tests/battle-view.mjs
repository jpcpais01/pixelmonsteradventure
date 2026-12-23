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
    const {random}=await import('/src/pixels.ts')
    const {Lens}=await import('/src/depth.ts')
    const lens=new Lens()
    lens.focus(0,0,700,400)
    for(const angle of [50,55,58,60,62,64]){
      lens.pitch(angle)
      for(const [x,y] of [[-60,80],[75,30],[87,-84]]){
        const q=lens.project(x,y),w=lens.unproject(q.x,q.y)
        if(Math.hypot(w.x-x,w.y-y)>.02)throw Error('Incorrect inverse at '+angle)
      }
    }
    const {version}=await import('/package.json')
    document.querySelector('#version').textContent='v'+version
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    const {nearby}=await import('/src/navigation.ts')
    window.reset=(id,n)=>{
      Math.random=random(107)
      if(g.fight)g.finish('flee')
      g.paneTo()
      const group=g.wild.filter(w=>w.group===id)
      const w=group[0]
      const party=[0,3,1,6,9].slice(0,n).map(id=>makeMon(id,4))
      Object.assign(g.save,{created:true,party,support:[3,1],time:45})
      // Build a future 5v5 encounter in the fixture only.
      if(n>3)Object.defineProperty(g,'lineup',{value:party.map((_,i)=>i),configurable:true})
      else delete g.lineup
      for(const a of group)Object.assign(a,a.home,{away:0})
      for(let j=group.length;j<n;j++){
        const home=nearby(g.world,{x:w.x+68,y:w.y+54*(j-3.5)})
        g.wild.push({...w,...home,home,mon:makeMon([10,5,8,7][j-1],4)})
      }
      Object.assign(g.hero,nearby(g.world,{x:w.x-82,y:w.y+12}),{angle:.1})
      g.grace=0;g.effects.length=0;g.resetPet()
      ui.draw();r.resize();r.paint(.01)
      g.interact(w)
      if(!g.fight)throw Error('no fight')
    }
    await document.fonts.ready
    window.crowd={g,r,ui}
  })
  const dir=process.env.SHOTS
  if(dir)mkdirSync(dir,{recursive:true})
  const tap=action=>page.locator('[data-do="'+action+'"]').tap()
  const capture=async name=>{
    if(dir)await page.screenshot({path:dir+'/'+name+'.png'})
  }
  for(const [id,n,width,height] of [[13,3,664,305],[26,5,664,305],[14,3,664,305],[17,5,664,305]]){
    await page.setViewportSize({width,height})
    await page.evaluate(([id,n])=>{
      document.documentElement.style.setProperty('--safe-area-inset-left',id===13?'67px':'0px')
      document.documentElement.style.setProperty('--safe-area-inset-right',id===13?'0px':'57px')
      reset(id,n)
    },[id,n])
    const measure=async frames=>page.evaluate(frames=>{
      const {g,r,ui}=crowd
      const check=(v,msg)=>{if(!v)throw Error(msg)}
      const dt=1/60
      for(let j=0;j<frames;j++){
        g.update(dt)
        if(j===frames-1){r.paint(dt);ui.update()}
        else r.camera(dt)
      }
      check(g.fight,'Missing encounter')
      check(r.scene&&r.scene.gl.getError()===0,'GL error')
      const pitch=Math.asin(r.lens.pitchSin)*180/Math.PI
      if(g.time-g.battleStart>1){
        check(pitch>=59.9&&pitch<65,'Wrong pitch')
        for(const f of g.fight.fighters)if(f.mon.hp){
          const q=r.screen(f)
          check(q.x>0&&q.x<innerWidth&&q.y>0&&q.y<innerHeight,'Fighter out of shot '+JSON.stringify(q))
        }
        check(r.scene.fading.size>0,'Missing tree fades')
      }
      const watched=g.watched,foe=watched&&g.fight.opponentOf(watched)
      const left=document.querySelector('.allies').getBoundingClientRect().left
      const right=innerWidth-document.querySelector('.opponents').getBoundingClientRect().right
      check(Math.abs(left-innerWidth*.03)<1&&Math.abs(right-innerWidth*.03)<1,'Uneven HUD margins')
      const cards=[...document.querySelectorAll('[data-unit]')]
      for(const card of cards){
        const {top,left,right,bottom}=card.getBoundingClientRect()
        check(top>=0&&left>=0&&right<=innerWidth+.5&&bottom<=innerHeight+.5,'Clipped card')
        const f=g.fight.fighters[+card.dataset.unit]
        check((card.getAttribute('aria-pressed')==='true')===(watched===f),'Watch mismatch')
        check(card.classList.contains('paired')===(foe===f),'Wrong target')
      }
      return {pitch,units:cards.length,watched:!!watched,paired:!!foe,rate:g.battleRate}
    },frames)
    for(let i=0;i<4;i++)await measure(20)
    const regular=await measure(0)
    assert.equal(regular.units,n*2)
    assert.equal(regular.rate,1)
    await page.evaluate(()=>{
      const {g,r}=crowd
      const {barX,bar,f}=r.battleView.badges[0]
      const picked=r.fighterAt((barX-r.x)*r.scale,(bar-r.y)*innerHeight/r.h)
      if(g.fight.fighters[picked]!==f||r.fighterAt(-100,-100)!==-1)throw Error('Incorrect field tap')
    })
    await capture(id+'-group')
    await page.evaluate(()=>{crowd.target=crowd.g.target})
    await tap('watch1')
    await tap('pace')
    const watch=await measure(6)
    assert.equal(watch.rate,.75)
    assert.ok(watch.watched&&watch.paired)
    await capture(id+'-watch')
    await tap('watch1')
    await tap('pace')
    assert.equal((await measure(1)).watched,false)
    assert.ok(await page.evaluate(()=>crowd.g.target===crowd.target))
    await tap('watch0')
    await page.evaluate(()=>{crowd.g.watched.mon.hp=0})
    assert.equal((await measure(2)).watched,false)
    console.log({id,width,...regular})
  }
  await page.evaluate(()=>{
    const {g,r}=crowd
    g.finish('flee')
    r.camera(1)
    if(Math.abs(r.lens.pitchSin-Math.sin(50*Math.PI/180))>.00001||g.watched||g.battleRate!==1)throw Error('Did not return to exploration')
    r.fallback()
    reset(13,3)
    for(let i=0;i<65;i++){g.update(1/60);r.camera(1/60)}
    r.paint(.016)
  })
  await capture('fallback')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
