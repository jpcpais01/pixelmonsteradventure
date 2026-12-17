import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {xiaomi17} from './xiaomi17.mjs'

const mobile=process.env.XIAOMI==='1'
const output=process.env.SHOTS
if(output)mkdirSync(output,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(mobile?xiaomi17:{viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const snap=async key=>{
    if(!output)return
    await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))))
    await page.screenshot({path:output+'/'+key+'.png'})
  }
  const tap=key=>page.locator('[data-do="'+key+'"]').last()[mobile?'tap':'click']({timeout:5000})
  await page.evaluate(async()=>{
    const {Game,saveKey}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {makeMon,stats}=await import('/src/combat.ts')
    const {random}=await import('/src/pixels.ts')
    const {version}=await import('/package.json')
    const m=makeMon(0);m.hp=stats(m,true).hp/2
    localStorage[saveKey]=JSON.stringify({created:true,party:[m],spells:['heal','link','bolt']})
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    if(g.party[0].hp!==Math.ceil(stats(m).hp/2)||g.save.spells.includes('link')||g.save.spells.length!==3)throw Error('Legacy migration')
    document.querySelector('#version').textContent='v'+version
    document.querySelector('#launch').remove()
    await document.fonts.ready
    Object.assign(g.save,{party:[makeMon(0)],time:35})
    Math.random=random(114)
    window.test={g,r,ui,saveKey,makeMon,Game}
    window.paint=()=>{r.paint(.04);ui.update();document.querySelector('#toast').className=''}
    window.waitGame=fn=>{
      for(let i=0;i<60*96&&!fn();i++)g.update(1/60)
      if(g.trial&&Math.hypot(g.hero.x+1572,g.hero.y-348)>150)throw Error('Keeper left arena')
      if(!fn())throw Error('Timed out '+fn+' '+g.pane)
    }
    r.resize();ui.draw();r.paint(1)
    g.visitGate(3);waitGame(()=>g.pane==='starGate')
    g.startTrial('bond',3)
    if(g.fight)throw Error('Unseen recruitment')
    g.paneTo()
    g.trackQuest();waitGame(()=>g.fight)
    waitGame(()=>g.pane)
    if(g.pane!=='win'||g.party.length!==1||!(g.save.adventure.seen&8))throw Error('Wild loop')
    g.paneTo()
    Object.assign(g.hero,{x:53,y:-27});g.resetPet();ui.draw();r.paint(1);paint()
  })
  await snap('Willowbrook')
  await tap('journal')
  await tap('detail3')
  await tap('adv:gate:3')
  await page.evaluate(()=>{
    const {g,r,ui,makeMon}=test
    waitGame(()=>g.pane==='starGate')
    const home={x:g.hero.x,y:g.hero.y}
    g.save.adventure.seen=(1<<22)-1
    Object.assign(g.save,{party:[makeMon(0,12),makeMon(1,11),makeMon(2,11)],support:[1,2],xp:1200})
    g.guardianId=16
    Object.assign(g.hero,{x:0,y:0})
    g.startTrial('bond',16)
    if(g.fight)throw Error('Remote recruitment')
    Object.assign(g.hero,home)
    ui.draw();r.paint(1)
  })
  await snap('Star-Gate')
  const overflow=await page.evaluate(()=>{
    const p=document.querySelector('.starGate')
    return [p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight]
  })
  console.log({overflow})
  await tap('adv:select:6')
  await tap('adv:bond:6')
  await page.evaluate(()=>{
    const {g,r,saveKey}=test
    test.before=JSON.parse(localStorage[saveKey])
    if(g.fight.fighters.length!==4||!g.fight.fighters.at(-1).celestial)throw Error('Solo boss')
    g.finish('win')
    if(!g.fight)throw Error('Early payout')
    waitGame(()=>g.time-g.battleStart>=1.15);paint()
  })
  await snap('Arrival')
  await page.evaluate(()=>{waitGame(()=>test.g.time-test.g.battleStart>=4.5);paint()})
  await snap('Arena')
  await page.evaluate(()=>{
    const {g}=test
    waitGame(()=>g.fight.result)
    if(g.fight.result!=='win')throw Error('Defeat')
    if(g.party.length!==3)throw Error('Premature recruit')
  })
  const frames=process.env.CLIP&&output?Array.from({length:95},(_,i)=>[(i+1)/30,'Form-'+i]):
    [[.28,'Guardian'],[1.13,'Burst'],[1.78,'Companion'],[2.65,'Settled']]
  for(const [t,name] of frames){
    await page.evaluate(t=>{waitGame(()=>test.g.endIn+1e-8>=t);paint()},t)
    await snap(name)
  }
  await page.evaluate(()=>{
    const {g,r,saveKey,before}=test
    waitGame(()=>!g.fight)
    paint()
    const saved=JSON.parse(localStorage[saveKey])
    if(saved.party.length!==4||saved.party[3].id!==6||saved.party[3].level!==1)throw Error('Recruit')
    if(JSON.stringify(saved.pos)!==JSON.stringify(before.pos)||saved.wins!==before.wins||saved.party[0].hp!==before.party[0].hp)throw Error('Field state changed')
    if(r.scene.gl.getError())throw Error('GL error')
  })
  await snap('Return')
  await tap('recruit')
  assert.equal(await page.evaluate(()=>test.g.detail),3)
  await page.evaluate(()=>{
    const {g,saveKey,before}=test
    g.paneTo('starGate');g.startTrial('bond',6)
    if(g.fight)throw Error('Repeat recruit')
    g.startTrial('bond',16)
    for(const f of g.fight.fighters)if(!f.side)f.mon.hp=0
    waitGame(()=>!g.fight)
    const saved=JSON.parse(localStorage[saveKey])
    if(g.pane!=='lose'||saved.party.length!==4||saved.coins!==before.coins||saved.party[0].hp!==before.party[0].hp)throw Error('Defeat')
  })
  assert.deepEqual(overflow,[0,0])
  assert.deepEqual(errors,[])
  console.log('Discovery, travel, portal checks, trial, transformation, return and loss passed.')
}finally{await browser.close()}
