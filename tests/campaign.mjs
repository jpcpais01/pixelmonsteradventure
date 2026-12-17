import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Click-to-travel, live encounters and persistence, with simulation time
// advanced directly so every class can play all the way to the epilogue.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  for(let job=0;job<3;job++){
    const run=await page.evaluate(async job=>{
      const {Game,saveKey,places}=await import('/src/game.ts')
      const {defaultCharacter}=await import('/src/progression.ts')
      const {active,quests,bossReady,needed}=await import('/src/quests.ts')
      const {random}=await import('/src/pixels.ts')
      const {equipBest}=await import('/src/gear.ts')
      const {stats}=await import('/src/combat.ts')
      const {cs,sn}=await import('/src/depth.ts')
      Math.random=random(87+job)
      localStorage.clear()
      const g=new Game()
      g.createCharacter({...defaultCharacter(),job})
      g.select(job);g.choose()
      const bosses=new Set(),spells=new Set(),times=[]
      let losses=0,bonds=0,seconds=0,onSide=0
      const fail=reason=>{throw Error(JSON.stringify({reason,job,quest:g.save.quests,pane:g.pane,pos:g.hero,path:g.path,pending:g.pending?.home}))}
      const travel=pane=>{
        for(let i=0;i<60*40&&!g.pane&&!(pane==='battle'&&g.fight);i++)g.update(1/60)
        if(pane==='battle'?(!g.fight||g.pane):g.pane!==pane)fail('Travel to '+pane)
      }
      while(active(g.save.quests)){
        // Specialize in each class's central branch. Shielded warriors
        // can invest in attack, while lighter classes shore up survival.
        const build=job===0?[1,4,0,3,7,6,10,9,13]:[1,4,2,5,7,8,10,11,13]
        for(const id of build)if(g.canLearn(id))g.learnTalent(id)
        const q=active(g.save.quests)
        if(g.questReady){
          const prior=g.save.coins
          g.claimQuest()
          g.claimQuest()
          if(g.save.coins!==prior+q.coins)fail('Claim')
          equipBest(g.save.gear)
          continue
        }
        if(g.save.wins>=quests.reduce((n,q)=>n+q.target,0)||losses>12)fail('Campaign stalled')
        if(g.party.length<3){
          const id=[3,5,0,2,1].find(i=>(g.save.adventure.seen&1<<i)&&!g.party.some(m=>m.id===i))
          if(id!==undefined){
            g.visitGate(id);travel('starGate')
            for(let attempt=0;attempt<8&&!g.party.some(m=>m.id===id);attempt++){
              g.paneTo('starGate');g.startTrial('bond',id)
              if(!g.fight)fail('Missing guardian')
              for(let i=0;i<60*90&&g.fight;i++)g.update(1/60)
            }
            if(!g.party.some(m=>m.id===id))fail('Guardian too difficult '+id)
            bonds++
          }
        }
        for(const [i,m] of g.party.entries())if(m.hp<stats(m).hp*.4&&g.save.potions)g.usePotion(i)
        for(const i of [1,2])if(g.party[i]&&!g.lineup.includes(i))g.setSupport(i)
        g.trackQuest()
        travel('battle')
        if(g.resetTalents()||g.learnTalent(2))fail('Mid-fight talent change')
        if(!needed(g.save.quests,g.group[0].group))fail('Wrong group')
        if(g.team.length!==Math.min(3,g.party.length))fail('Saved lineup')
        if(bossReady(g.save.quests)){
          const boss=g.fight.fighters.find(f=>f.boss)
          if(!boss||boss.boss!==q.boss||boss.maxHP<=stats(boss.mon).hp)fail('Missing boss')
          bosses.add(boss.boss)
        }
        let frames=0
        for(;frames<60*60&&!g.pane;frames++){
          const cast=g.keeper.cast
          if(cast?.released)spells.add(cast.spell)
          if(frames>90&&!g.fight.result){
            const units=g.fight.fighters.filter(f=>f.mon.hp)
            const flank=units.reduce((s,f)=>s+cs*(g.hero.x-f.x)-sn*(g.hero.y-f.y),0)/units.length
            seconds++
            if(Math.abs(flank)>65)onSide++
          }
          g.update(1/60)
        }
        times.push(frames/60)
        if(g.pane==='lose')losses++
        else if(g.pane!=='win')fail('No outcome')
        if(g.captureLog.length)fail('Wild capture')
      }
      g.paneTo()
      g.go(places[0],true)
      travel('shop')
      g.persist()
      const save=JSON.parse(localStorage.getItem(saveKey))
      if(save.talents.length<5)fail('Talent progression')
      if(!g.resetTalents()||g.talentPoints<save.talents.length||g.save.coins!==save.coins)fail('Free respec')
      if(JSON.parse(localStorage.getItem(saveKey)).talents.length)fail('Persisted refund')
      return {job,quests:save.quests.index,total:quests.length,bosses:bosses.size,level:g.level,
        gear:save.gear.equipped.filter(n=>n>=0).length,wins:save.wins,losses,bonds,spells:[...spells],
        meanTime:+(times.reduce((a,b)=>a+b)/times.length).toFixed(2),sidePercent:Math.round(onSide/seconds*100)}
    },job)
    console.log(run)
    assert.equal(run.quests,run.total)
    assert.equal(run.bosses,5)
    assert.equal(run.wins,59)
    assert.ok(run.level>=30&&run.level<60)
    assert.equal(run.gear,8)
    assert.equal(run.bonds,2)
    assert.ok(run.meanTime>=10)
    assert.ok(run.spells.includes('bolt')&&!run.spells.includes('link')&&run.spells.includes('buff'))
    assert.ok(run.sidePercent>65)
  }
}finally{await browser.close()}
