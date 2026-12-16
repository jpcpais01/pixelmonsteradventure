import test from 'node:test'
import assert from 'node:assert/strict'
import {active,claim,loadQuests,newQuests,onVictory,quests,ready} from '../src/quests.ts'
import {awardGear,equipBest,gearPower,newGear,slots} from '../src/gear.ts'

// Habitat IDs and pack sizes by region. Multi-creature packs include all
// their members, whether knocked out or linked during a successful battle.
const packs=[
  {0:1,3:1,4:1},
  {15:2,16:1,17:3,18:2,20:2,25:2},
  {22:2,23:1,26:3,27:3},
  {2:1,9:1,11:1,12:1,13:2,14:3},
  {5:1,6:2,8:1}
]

test('all five regions have reachable stages and 30–40 victories finish the campaign',()=>{
  let shortest=0,longest=0
  assert.deepEqual(new Set(quests.map(q=>q.region)),new Set(packs.keys()))
  for(const q of quests){
    const sizes=q.groups.map(id=>packs[q.region][id])
    assert.ok(sizes.length&&sizes.every(Boolean),q.title)
    shortest+=Math.ceil(q.target/Math.max(...sizes))
    longest+=Math.ceil(q.target/Math.min(...sizes))
    if(q.boss){
      assert.equal(q.groups.length,1)
      assert.equal(q.target,1)
      assert.ok(q.groups[0]>=5)
    }
  }
  assert.ok(shortest>=30&&longest<=40,shortest+'–'+longest)
  assert.equal(quests.filter(q=>q.boss).length,5)
  assert.equal(quests.reduce((n,q)=>n+q.xp,0),quests.length*200)
})

test('only winning the correct encounter advances a stage, with no overflow or double rewards',()=>{
  const state=newQuests()
  assert.equal(claim(state),undefined)
  onVictory(state,8,2)
  onVictory(state,0,0)
  assert.deepEqual(state,newQuests())
  onVictory(state,0,1)
  assert.equal(ready(state),true)
  assert.equal(claim(state),quests[0])
  assert.equal(claim(state),undefined)
  assert.deepEqual(state,{index:1,progress:0})
  onVictory(state,4,1)
  assert.equal(ready(state),false)
  onVictory(state,3,1)
  assert.equal(claim(state),quests[1])
  onVictory(state,6,2)
  assert.equal(state.progress,2)
  onVictory(state,6,2)
  assert.equal(state.progress,3)
  claim(state)
  assert.equal(active(state).boss,'Crosswind')
  assert.equal(state.progress,0)
})

test('progress survives storage, including completed campaigns, and malformed fields are bounded',()=>{
  for(const value of [undefined,{},null,{index:1.5},{index:quests.length+1}])assert.deepEqual(loadQuests(value),newQuests())
  assert.deepEqual(loadQuests({index:1,progress:-8}),{index:1,progress:0})
  assert.deepEqual(loadQuests({index:1,progress:1000}),{index:1,progress:2})
  assert.deepEqual(loadQuests({index:quests.length,progress:7}),{index:quests.length,progress:0})
})

test('each class can earn upgraded equipment for all slots, save between encounters and finish once',()=>{
  for(let job=0;job<3;job++){
    let state=newQuests()
    const gear=newGear()
    for(const q of quests){
      assert.equal(active(state),q)
      assert.equal(claim(state),undefined)
      let attempts=0
      while(!ready(state)){
        assert.ok(attempts<q.target,q.title)
        const id=q.groups[attempts++%q.groups.length]
        onVictory(state,id,packs[q.region][id])
        state=loadQuests(JSON.parse(JSON.stringify(state)))
      }
      const reward=claim(state)
      assert.equal(reward,q)
      const before=gearPower(gear)
      awardGear(gear,job,reward.slot,reward.tier)
      equipBest(gear)
      assert.ok(gearPower(gear)>before,q.title)
    }
    assert.equal(gear.equipped.length,slots.length)
    for(const i of gear.equipped)assert.ok(gear.items[i].tier>=2)
    assert.equal(active(state),undefined)
    assert.equal(ready(state),false)
    onVictory(state,27,3)
    assert.equal(claim(state),undefined)
    assert.deepEqual(state,{index:quests.length,progress:0})
  }
})
