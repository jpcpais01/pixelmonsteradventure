import {xiaomi17} from './xiaomi17.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage(xiaomi17)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    const {Game,saveKey,places}=await import('/src/game.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {random}=await import('/src/pixels.ts')
    Math.random=random(37)
    localStorage[saveKey]=JSON.stringify({created:true,party:[0,1,2,3,4,5].map(i=>makeMon(i,26)),support:[1,2],coins:1200})
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    window.gameTest={g,r,ui,Game,saveKey,places}
    r.paint(1)
    await document.fonts.ready
  })
  const tap=key=>page.locator('[data-do="'+key+'"]').last().tap()
  await tap('arena')
  assert.match(await page.locator('.journey').innerText(),/Opens at keeper Lv. 5/)
  await tap('guild')
  await tap('adv:join:0')
  await tap('adv:sow:0:0')
  await tap('arena')
  const report=await page.evaluate(async()=>{
    const {g,r,ui,Game,saveKey,places}=gameTest
    const keepers=places.filter(p=>p.panel.startsWith('rival')),townGate=places.find(p=>p.panel==='arena')
    const check=(v,m)=>{if(!v)throw Error(m)}
    const a=g.save.adventure
    check(a.plots[0].left===2&&g.save.coins===1190,'plant')
    const step=()=>{
      for(let i=0;i<60*90&&!g.pane;i++)g.update(1/60)
      check(g.pane,'stalled '+JSON.stringify([g.hero,g.pending,g.path,g.contact]))
    }
    const finish=()=>{
      const f=g.fight
      onBoard()
      check(f&&!f.linkTarget&&!g.keeper.spells.includes('link'),'link in ring')
      const before=JSON.parse(localStorage[saveKey])
      for(let i=0;i<90;i++)g.update(1/60)
      r.paint(.03);ui.update()
      step()
      check(!g.fight&&!g.trial&&g.hero.x===before.pos.x&&g.hero.y===before.pos.y,'return')
      check(g.save.quests.progress===0&&g.save.wins===0,'campaign credit')
      return g.pane
    }
    g.startTrial('arena');check(!g.fight,'level gate')
    const results=[]
    g.setFormation(2)
    g.placeMember(1,4)
    const cells=[3,4,8,0,6]
    const {ringCenter}=await import('/src/adventure.ts')
    const onBoard=()=>{
      const fighters=g.fight.fighters
      check(fighters.every(f=>f.station&&g.world.walkable(f.x,f.y)),'obstructed trial formation')
      for(const [i,f] of fighters.filter(f=>!f.side).entries()){
        check(f.station.forward===cells[i]%3-1&&f.station.lateral===Math.floor(cells[i]/3)-1,'lost trial formation')
        check(f.x<ringCenter.x&&Math.sign(f.y-ringCenter.y)===f.station.lateral,'trial deployment')
      }
    }
    for(const [xp,n] of [[420,3],[1200,4],[3400,5]]){
      g.save.xp=xp
      if(n>3)g.setSupport(n-1)
      g.startTrial('arena')
      check(g.fight.fighters.length===2*n,'match size')
      results.push(finish())
    }
    g.setSupport(5,3)
    const loaded=new Game()
    check(loaded.lineup.join()==='0,1,2,3,5','reload after fourth support swap')
    g.paneTo();g.go(townGate,true);step();check(g.pane==='arena','physical arena')
    for(const k of keepers){
      g.travel(k,k.name);step()
      check(g.pane===k.panel,'visit '+k.name)
    }
    g.travel(keepers[0],'Mira');step()
    g.startTrial('duel',0)
    check(finish()==='win'&&a.clears===1,'quest completion')
    g.paneTo('rival0');g.startTrial('duel',0);check(!g.fight,'repeat duel')
    g.startTrial('bond',9);check(!g.fight,'bond before sighting')
    a.seen|=1<<9
    g.visitGate(9);step()
    g.startTrial('bond',9)
    results.push(finish())
    g.startTrial('event')
    results.push(finish())
    check(a.best>0&&a.sigils>0,'daily ranking')
    check(a.plots[0].left===0,'crop progress')
    const prior=a.sigils
    g.paneTo('rival0')
    ui.action('adv:patrol:0')
    step()
    check(g.pane==='win'&&a.sigils===prior+1,'patrol reward')
    g.paneTo('rival0')
    ui.action('adv:patrol:0')
    check(g.pane==='rival0'&&a.sigils===prior+1,'duplicate patrol')
    g.paneTo('guild')
    return {results,score:a.best,sigils:a.sigils}
  })
  console.log(report)
  await tap('adv:reap:0')
  assert.ok(await page.evaluate(()=>gameTest.g.save.potions>=6))
  await tap('adv:gate')
  await page.evaluate(()=>{
    const {g,ui}=gameTest
    for(let i=0;i<60*90&&!g.pane;i++)g.update(1/60)
    if(g.pane!=='starGate')throw Error('Gate travel')
    g.save.adventure.seen|=1<<10;ui.action('adv:adopt:10')
  })
  assert.ok(!await page.evaluate(()=>gameTest.g.party.some(m=>m.id===10)))
  {
    const overflow=await page.evaluate(()=>{
      const {g,r,ui}=gameTest
      r.resize()
      return ['arena','event','ladder','errands','rival1','guild','magic','starGate','journal','party'].filter(pane=>{
        g.paneTo(pane)
        const panel=ui.modal.firstElementChild
        return panel.scrollWidth>panel.clientWidth+1
      })
    })
    assert.deepEqual(overflow,[])
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
