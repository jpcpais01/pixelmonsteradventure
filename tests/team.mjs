import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

import {xiaomi17} from './xiaomi17.mjs'
const mobile=process.env.XIAOMI==='1'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(mobile?xiaomi17:{viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {version}=await import('/package.json')
    document.querySelector('#version').textContent='v'+version
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    Object.assign(g.save,{created:true,party:Array.from({length:22},(_,id)=>makeMon(id,4+id%3))})
    document.querySelector('#launch').remove()
    r.paint(.03)
    window.teamTest={Game,g,r,ui}
    ui.action('party')
    await document.fonts.ready
  })
  const tap=action=>page.locator('[data-do="'+action+'"]').last()[mobile?'tap':'click']({timeout:5000})
  const lineup=()=>page.evaluate(()=>teamTest.g.lineup.map(i=>teamTest.g.party[i].id))
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync(process.env.SHOTS,{recursive:true})
    await page.waitForTimeout(300)
    await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
  }
  await shot('Initial')
  await tap('detail1');await tap('cell1')
  await tap('detail2');await tap('add')
  assert.deepEqual(await lineup(),[0,1,2])
  await tap('detail3');await tap('cell1')
  assert.deepEqual(await lineup(),[0,3,2])
  await tap('cell1');await tap('lead')
  assert.deepEqual(await lineup(),[3,0,2])
  await tap('cell7');await tap('remove')
  assert.deepEqual(await lineup(),[3,0])
  await tap('detail5');await tap('add')
  await tap('companion');await tap('backTeam')
  assert.deepEqual(await lineup(),[3,0,5])
  await tap('detail0')
  const layout=()=>page.evaluate(()=>teamTest.g.save.formation)
  const checkFit=async()=>{
    const overflow=await page.evaluate(()=>{
      const {r,ui}=teamTest
      r.resize();r.paint(.03);ui.draw()
      const p=document.querySelector('.panel')
      return Math.max(p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight)
    })
    assert.ok(overflow<=1,'Team menu overflow '+overflow)
  }
  await shot('Team')
  await checkFit()
  await tap('preset1')
  assert.deepEqual(await layout(),[5,2,8,1,7])
  await tap('cell2');await tap('cell8')
  await tap('cell5');await tap('cell4')
  assert.deepEqual(await layout(),[4,8,2,1,7])
  await tap('cell8');await tap('remove')
  assert.deepEqual((await layout()).slice(0,2),[4,2])
  await tap('add')
  assert.deepEqual((await layout()).slice(0,3),[4,2,8])
  assert.deepEqual(await lineup(),[3,5,0])
  await tap('detail6');await tap('cell8')
  await tap('detail1');await tap('cell2')
  await tap('detail5');await tap('cell8')
  assert.deepEqual(await lineup(),[3,0,5])
  await page.evaluate(()=>{
    const {g,ui}=teamTest
    g.onLevels=()=>{};g.save.xp=4800;g.save.support=[0,5,16,19];g.detail=0;ui.draw()
  })
  await tap('preset2')
  await checkFit()
  await shot('Full')
  await page.evaluate(()=>{
    const {g,ui}=teamTest
    g.save.xp=0;g.save.support=[0,5];ui.draw()
  })
  await tap('preset1')
  await tap('cell2');await tap('cell0')
  const result=await page.evaluate(()=>{
    const {Game}=teamTest,g=new Game()
    const ids=()=>g.lineup.map(i=>g.party[i].id).join()
    const check=(ok,message)=>{if(!ok)throw Error(message)}
    check(ids()==='3,0,5','lost lineup on reload')
    check(g.save.formation.join()==='5,0,8,1,7','lost formation on reload')
    const pack=g.wild.filter(w=>w.group===27)
    for(const w of g.wild)w.away=100
    const place=(w,x,y)=>Object.assign(w,{x,y,away:0,goal:undefined,speed:0,timer:1})
    Object.assign(g.hero,{x:0,y:7})
    g.resetPet()
    place(pack[0],53,7);place(pack[1],31,7);place(pack[2],49,10)
    g.grace=.2
    g.update(.01)
    check(!g.fight,'ignored grace')
    g.keys.add('d')
    for(let i=0;i<30&&!g.fight;i++)g.update(1/60)
    check(g.fight&&!g.pane&&!g.keys.size,'no direct proximity battle')
    check(g.keeper.preferred===g.fight.fighters[4],'wrong nearest target')
    const allies=g.fight.fighters.filter(f=>!f.side)
    check(allies[1].station.forward===-1&&allies[2].station.lateral===1,'wrong field positions')
    check(allies.map(f=>f.mon.id).join()===ids(),'wrong fighters')
    check(g.effects.filter(e=>e.kind==='summon').length===2,'supports did not materialize')
    for(const a of allies)check(g.world.walkable(a.x,a.y),'blocked spawn')
    g.lead(2);g.setSupport(1)
    check(ids()==='3,0,5','mid-battle lineup change')
    let steps=0
    while(g.fight&&steps++<3600)g.update(1/60)
    check(g.pane==='win'||g.pane==='lose','no result')
    const outcome=g.pane
    g.paneTo()
    Object.assign(g.hero,{x:0,y:7})
    const early=g.wild.find(w=>w.group===0)
    place(early,35,7)
    g.update(.01);check(!g.fight,'no post-battle grace')
    g.party[1].hp=0
    g.grace=0;g.update(.02)
    // A level-one wild can scale up once combat starts for the current quest.
    check(early.mon.level===1&&g.fight&&!g.pane&&g.group.includes(early),'level-one proximity encounter')
    check(g.team.length===2&&!g.team.includes(1),'fainted support joined the fight')
    const second=g.fight.fighters[1].station
    check(second.forward===1&&second.lateral===1,'fainted support shifted another position')
    check(ids()==='3,0,5','lost support after skipping it')
    g.finish('flee')
    place(pack[0],38,7);place(pack[1],40,7);place(pack[2],50,7)
    g.go(pack[2],true)
    check(g.fight&&!g.pane&&g.keeper.preferred===g.fight.fighters.at(-1),'tap did not prioritize the selected foe')
    return {outcome,steps,lineup:ids()}
  })
  console.log(result)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
