import test from 'node:test'
import assert from 'node:assert/strict'
import {active,bossReady,needed,claim,loadQuests,newQuests,onVictory,quests,ready} from '../src/quests.ts'
import {awardGear,equipBest,gearPower,newGear,slots} from '../src/gear.ts'

test('all five regions of the journey use distinct encounters within each quest',()=>{
  assert.deepEqual(new Set(quests.map(q=>q.region)),new Set([0,1,2,3,4]))
  for(const [i,q] of quests.entries()){
    assert.equal(q.target,new Set(q.groups).size,q.title)
    if(i>1)assert.ok(q.target>=3&&q.target<=5,q.title)
  }
  assert.equal(quests.reduce((n,q)=>n+q.target,0),59)
  assert.equal(quests.filter(q=>q.boss).length,5)
  assert.equal(quests.reduce((n,q)=>n+q.xp,0),quests.length*110)
})

test('each boss requires all its scouts and can be claimed only once',()=>{
  for(const [index,q] of quests.entries()){
    if(!q.boss)continue
    let state={index,progress:0}
    const boss=q.groups.at(-1)
    for(const id of q.groups.slice(0,-1).reverse()){
      assert.equal(needed(state,boss),false)
      assert.equal(onVictory(state,boss,3),false)
      assert.equal(needed(state,id),true)
      onVictory(state,id,2)
      state=loadQuests(JSON.parse(JSON.stringify(state)))
      assert.equal(onVictory(state,id,2),false)
    }
    assert.equal(bossReady(state),true)
    assert.equal(needed(state,boss),true)
    onVictory(state,boss,3)
    assert.equal(claim(state),q)
    assert.equal(claim(state),undefined)
  }
})

test('0.8 saves retain unclaimed rewards and partial progress',()=>{
  for(const [index,progress] of [1,2,3,1,3,4,1,3,1,6,1,5,5,3,6,1].entries()){
    const s=loadQuests({index,progress})
    assert.equal(claim(s),quests[index])
    if(progress>1){
      const partial=loadQuests({index,progress:progress-1})
      assert.ok(partial.progress>0&&!ready(partial))
    }
  }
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
  assert.equal(state.progress,1)
  onVictory(state,6,2)
  assert.equal(state.progress,1)
  for(const id of [37,5,38])onVictory(state,id,2)
  assert.equal(state.progress,4)
  claim(state)
  assert.equal(active(state).boss,'Crosswind')
  assert.equal(state.progress,0)
})

test('progress survives storage, including completed campaigns, and malformed fields are bounded',()=>{
  for(const value of [undefined,{},null,{index:1.5},{index:quests.length+1}])assert.deepEqual(loadQuests(value),newQuests())
  assert.deepEqual(loadQuests({index:1,progress:-8}),{index:1,progress:0})
  assert.deepEqual(loadQuests({index:1,progress:1000}),{index:1,progress:2,cleared:[3,4]})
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
        onVictory(state,id,1)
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
