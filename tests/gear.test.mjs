import test from 'node:test'
import assert from 'node:assert/strict'
import {awardGear,buyPotion,dailyStock,equipBest,gearPower,loadGear,maxRank,newGear,purchase,slots,upgrade} from '../src/gear.ts'
import {keeperStats} from '../src/progression.ts'

test('each class can earn, equip and upgrade eight distinct pieces to the same power cap',()=>{
  const names=new Set()
  for(let job=0;job<3;job++){
    const s={gear:newGear(),coins:5000,potions:1}
    const start=gearPower(s.gear)
    assert.equal(start,8)
    for(let i=0;i<8;i++)names.add(awardGear(s.gear,job,i,3))
    assert.equal(gearPower(s.gear),start,'unworn gear never boosts stats')
    equipBest(s.gear)
    assert.equal(gearPower(s.gear),200)
    for(const id of s.gear.equipped){
      for(let n=0;n<maxRank;n++)assert.equal(upgrade(s,id),true)
      const remaining=s.coins
      assert.equal(upgrade(s,id),false)
      assert.equal(s.coins,remaining)
    }
    assert.equal(gearPower(s.gear),272)
    const stats=keeperStats(job,0,gearPower(s.gear))
    const initial=keeperStats(job,0,start)
    for(const key of Object.keys(stats))assert.ok(stats[key]>initial[key])
  }
  assert.equal(names.size,24)
})
test('daily stock is repeatable, varied, and always includes an affordable new starter slot',()=>{
  const gear=newGear()
  for(let day=19000;day<19365;day++){
    const offers=dailyStock(day)
    assert.deepEqual(dailyStock(day),offers)
    assert.equal(new Set(offers.map(i=>i.slot)).size,slots.length)
    assert.ok(offers.some(i=>i.tier>=2))
    assert.ok(offers.some(i=>i.price<=40&&gear.equipped[i.slot]<0))
    assert.ok(offers.every(i=>Number.isSafeInteger(i.price)&&i.price>0))
    assert.notDeepEqual(offers,dailyStock(day+1))
  }
})
test('market rejects stale prices and duplicate goods without charging the wallet',()=>{
  const day=21000
  const offer=dailyStock(day).find(i=>i.slot===1)
  const s={gear:newGear(),coins:offer.price-1,potions:0}
  assert.equal(purchase(s,offer,day),false)
  s.coins=offer.price+500
  assert.equal(purchase(s,offer,day+1),false)
  assert.equal(purchase(s,{...offer,price:-1},day),false)
  assert.equal(purchase(s,offer,day),true)
  assert.equal(purchase(s,offer,day),false)
  assert.equal(s.coins,500)
  assert.equal(s.gear.items.length,3)
  awardGear(s.gear,0,1,offer.tier)
  assert.equal(s.gear.items.length,3)
  assert.equal(s.gear.items[2].rank,1)
})
test('potions and upgrades cannot spend beyond the wallet',()=>{
  const s={gear:newGear(),coins:20,potions:1}
  assert.equal(buyPotion(s),true)
  assert.equal(s.coins,0)
  assert.equal(buyPotion(s),false)
  assert.equal(upgrade(s,0),false)
  assert.equal(s.potions,2)
  assert.equal(s.coins,0)
})
test('valid saves retain gear, missing gear resets and invalid equipped indices cannot duplicate power',()=>{
  const gear=newGear()
  awardGear(gear,1,7,3)
  equipBest(gear)
  assert.deepEqual(loadGear(JSON.parse(JSON.stringify(gear))),gear)
  assert.deepEqual(loadGear(null),newGear())
  gear.equipped.fill(2)
  assert.equal(gearPower(loadGear(gear)),25)
  gear.items[2].rank=100000
  assert.deepEqual(loadGear(gear),newGear())
})
