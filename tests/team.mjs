import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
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
    Object.assign(g.save,{created:true,party:Array.from({length:11},(_,id)=>makeMon(id,4+id%3))})
    document.querySelector('#launch').remove()
    r.paint(.03)
    window.teamTest={Game,g,r,ui}
    ui.action('party')
    await document.fonts.ready
  })
  const tap=action=>page.locator('[data-do="'+action+'"]').last().tap()
  const lineup=()=>page.evaluate(()=>teamTest.g.lineup.map(i=>teamTest.g.party[i].id))
  const shot=async name=>{
    if(!process.env.SHOTS)return
    mkdirSync(process.env.SHOTS,{recursive:true})
    await page.waitForTimeout(300)
    await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})
  }
  await tap('fill1');await tap('add')
  await tap('detail2');await tap('add')
  assert.deepEqual(await lineup(),[0,1,2])
  await tap('detail3');await tap('swap');await tap('swap0')
  assert.deepEqual(await lineup(),[0,3,2])
  await tap('slot1');await tap('lead')
  assert.deepEqual(await lineup(),[3,0,2])
  await tap('slot2');await tap('remove')
  assert.deepEqual(await lineup(),[3,0])
  await tap('detail5');await tap('add')
  await tap('companion');await tap('backTeam')
  assert.deepEqual(await lineup(),[3,0,5])
  await tap('detail0')
  for(const [width,height] of [[844,390],[568,320],[1440,900]]){
    await page.setViewportSize({width,height})
    const overflow=await page.evaluate(()=>{
      const {r,ui}=teamTest
      r.resize();r.paint(.03);ui.draw()
      const p=document.querySelector('.panel')
      return Math.max(p.scrollWidth-p.clientWidth,p.scrollHeight-p.clientHeight)
    })
    assert.ok(overflow<=1)
    await shot('Team-'+width)
  }
  const result=await page.evaluate(()=>{
    const {Game}=teamTest,g=new Game()
    const ids=()=>g.lineup.map(i=>g.party[i].id).join()
    const check=(ok,message)=>{if(!ok)throw Error(message)}
    check(ids()==='3,0,5','lost lineup on reload')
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
