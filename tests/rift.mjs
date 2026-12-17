import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

import {xiaomi17} from './xiaomi17.mjs'
const out=process.env.SHOTS
if(out)mkdirSync(out,{recursive:true})
const mobile=process.env.XIAOMI==='1'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(mobile?xiaomi17:{viewport:{width:1440,height:900}})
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
      Object.assign(g.save,{created:true,xp:0,party,support:party.slice(1).map(m=>m.id),time:45})
      for(const a of group)Object.assign(a,a.home,{away:0})
      for(let j=group.length;j<n;j++){
        const home=nearby(g.world,{x:w.x+68,y:w.y+54*(j-3.5)})
        g.wild.push({...w,...home,home,mon:makeMon([12,14,10,5][j-1],4)})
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

  for(const [group,count,low] of [[17,5,false],[90,3,false],[17,5,true]]){
    await page.evaluate(([group,count,low])=>{
      crowd.g.save.low=low
      reset(group,count)
    },[group,count,low])
    const capture=out&&process.env.CLIP&&group===17&&!low
    for(const frame of capture?Array.from({length:103},(_,i)=>i+1):[14,25,32,39,49,66,103]){
      const state=await page.evaluate(frame=>{
        const {g,r,ui}=crowd
        while(Math.round((g.time-g.battleStart)*60)<frame){
          g.update(1/60)
          if(Math.round((g.time-g.battleStart)*60)===frame){r.paint(1/60);ui.update()}
          else r.camera(1/60)
        }
        const effects=g.effects.filter(e=>e.kind==='summon')
        return {active:[...r.rifts.values()].filter(a=>a.active).length,
          slots:r.rifts.size,expected:effects.filter(e=>e.age>e.victim.landAt-.72).length,
          gl:r.scene.gl.getError(),alpha:r.p.globalAlpha}
      },frame)
      assert.equal(state.alpha,1)
      assert.equal(state.gl,0)
      assert.equal(state.slots,state.expected)
      if(low||frame===103)assert.equal(state.active,0)
      else if(frame===32)assert.equal(state.active,count-1)
      if(out&&!low)await page.screenshot({path:out+'/Rift-'+group+'-'+frame+'.png'})
    }
  }
  assert.deepEqual(errors,[])
  console.log('Projected rifts, landing, cleanup and reduced effects passed.')
}finally{await browser.close()}
