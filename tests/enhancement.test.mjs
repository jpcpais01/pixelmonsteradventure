import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle,ascended,awardXP,evolved,makeMon,nameOf,pathOf,species,stats,xpNeeded} from '../src/combat.ts'
import {baseLevel,canDonate,earnedXP,fuse,investXP,preview,resetMon,setPath,totalXP,xpAtLevel} from '../src/enhancement.ts'

const party=(...members)=>({party:members,support:[],xpBank:0})
const trained=(id,xp,level=1)=>{
  const m={...makeMon(id,level),baseLevel:level}
  awardXP(m,xp)
  return m
}
const available=s=>s.xpBank+s.party.reduce((sum,m)=>sum+earnedXP(m),0)
const copy=s=>JSON.parse(JSON.stringify(s))

test('XP totals exactly match the old reward curve at both sides of each level boundary',()=>{
  let total=0
  for(let level=1;level<1000;level++){
    assert.equal(xpAtLevel(level),total)
    for(const delta of [0,xpNeeded({level})-1]){
      const m=trained(0,total+delta)
      assert.equal(m.level,level)
      assert.equal(m.xp,delta)
      assert.equal(totalXP(m),total+delta)
    }
    total+=xpNeeded({level})
  }
  assert.equal(totalXP(trained(1,Number.MAX_SAFE_INTEGER)),Number.MAX_SAFE_INTEGER)
})

test('old saves keep their entire training history, even through a bank round trip',()=>{
  const legacy={...makeMon(2,27),xp:37,crowned:true,skin:2}
  const s=party(legacy)
  const total=totalXP(legacy)
  assert.equal(baseLevel(legacy),1)
  assert.equal(earnedXP(legacy),total)
  assert.equal(resetMon(s,0),total)
  assert.equal(resetMon(s,0),0)
  assert.equal(legacy.level,1)
  assert.equal(legacy.crowned,true)
  assert.equal(legacy.skin,2)
  assert.equal(available(s),total)
  const reload=copy(s)
  assert.equal(investXP(reload,0,300),300)
  assert.ok(evolved(reload.party[0]))
  assert.equal(investXP(reload,0),total-300)
  assert.equal(reload.party[0].level,27)
  assert.equal(reload.party[0].xp,37)
  assert.equal(reload.xpBank,0)
})

test('a fresh recruit yields nothing, and earned XP returns it to its original level on reset',()=>{
  const wild=trained(5,0,22)
  const s=party(makeMon(0),wild)
  assert.equal(resetMon(s,1),0)
  assert.equal(fuse(s,0,[1]),0)
  assert.equal(s.party.length,2)
  awardXP(wild,2734)
  assert.equal(resetMon(s,1),2734)
  assert.equal(wild.level,22)
  assert.equal(investXP(s,1),2734)
  assert.equal(fuse(s,0,[1]),2734)
  assert.equal(totalXP(s.party[0]),2734)
  assert.equal(s.xpBank,0)
  s.party.push(trained(5,0,22))
  assert.equal(available(s),2734)
  assert.equal(canDonate(s,0,1),false)
})

test('fusion previews multi-level gains without spending, then consumes exactly the selected donors',()=>{
  const recipient=trained(0,4)
  const s=party(makeMon(1),trained(9,748,8),trained(6,87),recipient,trained(3,799,12))
  s.support=[0,6]
  s.xpBank=15
  const previous=copy(s)
  const expected=preview(s,3,[4,1])
  assert.deepEqual(s,previous)
  assert.equal(expected.level,12)
  assert.equal(expected.xp,11)
  assert.equal(fuse(s,3,[4,1]),1547)
  assert.deepEqual(s.party.map(m=>m.id),[1,6,0])
  assert.equal(s.party[2],recipient)
  assert.deepEqual(recipient,expected)
  assert.equal(available(s),available(previous))
  assert.equal(s.xpBank,15)
  assert.deepEqual(s.support,[0,6])
})

test('invalid inputs refuse the entire operation, including mixed lists with a protected team member',()=>{
  const s=party(trained(1,50),trained(2,300),trained(4,700),trained(9,323))
  s.support=[4]
  s.xpBank=40
  const before=copy(s)
  for(const donors of [[1,0],[1,1],[1,2],[1,3],[1,-1],[1,4],[1,NaN],[1,.5],[]]){
    assert.equal(fuse(s,3,donors),0)
    assert.deepEqual(s,before)
  }
  for(const amount of [0,41,Infinity,NaN,-2,1.25,'4']){
    assert.equal(investXP(s,0,amount),0)
    assert.deepEqual(s,before)
  }
  assert.equal(resetMon(s,4),0)
  assert.equal(fuse(s,-1,[1]),0)
  assert.equal(investXP(s,4,10),0)
  assert.deepEqual(s,before)
})

test('reset and reinvestment never revive a knockout, heal injuries or lose earned XP',()=>{
  for(const hp of [0,1,7,80,252]){
    const m=trained(7,2030)
    const s=party(m)
    m.hp=hp
    setPath(m,'Moon')
    resetMon(s,0)
    assert.equal(m.path,undefined)
    assert.equal(investXP(s,0),2030)
    assert.ok(m.hp<=hp)
    assert.equal(m.hp===0,hp===0)
    assert.equal(totalXP(m),2030)
  }
})

test('every line ascends at level 12 with distinct freely switchable stat bonuses',()=>{
  for(let id=0;id<species.length;id++){
    const m=trained(id,1539)
    assert.equal(pathOf(m),undefined)
    assert.equal(setPath(m,'Moon'),false)
    const old=nameOf(m)
    awardXP(m,1)
    assert.ok(ascended(m))
    assert.notEqual(nameOf(m),old)
    assert.equal(pathOf(m),'Sun')
    const sun=stats(m)
    assert.equal(setPath(m,'Moon'),true)
    const moon=stats(m)
    assert.ok(sun.attack>moon.attack&&sun.critical===moon.critical+4)
    assert.ok(moon.defense>sun.defense&&moon.dodge===sun.dodge+4)
    assert.equal(moon.hp,sun.hp)
    assert.equal(setPath(m,'other'),false)
    assert.equal(pathOf(m),'Moon')
    assert.ok(setPath(m,'Sun'))
    assert.deepEqual(stats(m),sun)
    assert.equal(totalXP(m),1540)
  }
})

function encounter(path){
  const events=[]
  const member=(id,x,y=0)=>({mon:makeMon(id,12),x,y})
  const lead=member(15,-40)
  setPath(lead.mon,path)
  const sim=new Battle([lead,member(5,-40,95)],[member(7,42),member(5,42,38),member(1,42,-40)],()=>true,e=>events.push(e),1,()=>.5)
  const [actor,friend,...foes]=sim.fighters
  friend.mon.hp=50
  for(const f of [friend,...foes])f.cooldowns[0]=f.rootTime=6
  return {sim,events,actor,friend,foes}
}

test('multiple hits in one technique can trigger each ascension passive only once',()=>{
  const sun=encounter('Sun'),moon=encounter('Moon')
  for(const {sim,actor,foes} of [sun,moon]){
    sim.update(1.11)
    assert.equal(actor.move,2)
    assert.ok(foes.filter(f=>f.mon.hp<f.maxHP).length>=2)
  }
  assert.equal(sun.foes.filter(f=>f.markTime>2.8).length,1)
  assert.equal(moon.foes.filter(f=>f.markTime>0).length,0)
  assert.equal(moon.friend.mon.hp,50+Math.round(.12*moon.friend.maxHP))
  assert.equal(sun.friend.mon.hp,50)
  moon.sim.update(4)
  assert.equal(moon.events.filter(e=>e.kind==='heal'&&e.source===moon.actor).length,1)
})

test('pet strikes respect active combatants, guard, capture floor and knockout events',()=>{
  const {sim,actor,foes,events}=encounter('Moon')
  const [a,b]=foes
  assert.equal(sim.petStrike(actor,1),0)
  assert.equal(sim.petStrike({...a},1),0)
  assert.equal(sim.petStrike(a,Infinity),0)
  const initial=sim.petStrike(a,1)
  assert.ok(initial>0)
  a.guardTime=1
  assert.ok(sim.petStrike(a,1)<initial)
  sim.linkTarget=a
  sim.petStrike(a,1000)
  assert.equal(a.mon.hp,1)
  sim.petStrike(b,1000)
  assert.equal(b.mon.hp,0)
  assert.equal(sim.petStrike(b,1),0)
  assert.equal(events.filter(e=>e.kind==='ko').length,1)
})

test('Sun reapplies its fresh mark after Glasscoil consumes the old mark',()=>{
  const sim=new Battle([{mon:makeMon(13,12),x:-45,y:0}],
    [{mon:makeMon(5,12),x:45,y:0}],()=>true,undefined,1,()=>.5)
  const [coil,foe]=sim.fighters
  foe.markTime=2
  foe.cooldowns[0]=4
  sim.update(1.09)
  assert.equal(coil.move,2)
  assert.ok(foe.markTime>2.8)
})

test('an overflow cannot consume trained donors or leave an incomplete bank transfer',()=>{
  const s=party(trained(1,Number.MAX_SAFE_INTEGER),trained(2,89))
  s.xpBank=Number.MAX_SAFE_INTEGER
  const before=copy(s)
  assert.equal(resetMon(s,1),0)
  assert.equal(fuse(s,0,[1]),0)
  assert.equal(investXP(s,0,1),0)
  assert.deepEqual(s,before)
})
