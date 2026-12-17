import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, makeMon } from '../src/combat.ts'
import { bonuses, defaultCharacter, loadCharacter, jobs, keeperStats, levelOf, progressOf } from '../src/progression.ts'

import {tree,canLearn,loadTalents,talentBudget,nextTalent} from '../src/talents.ts'
const core=[1,4,7,10,13]
const thresholds = [1520, 3220, 5020]
const total = stats => Object.values(stats).reduce((sum, n) => sum + n, 0)

test('each new keeper has an independent Rowan appearance', () => {
  const first = defaultCharacter()
  first.job = 1
  first.hair = 4
  first.name = 'Linden'
  assert.deepEqual(defaultCharacter(), { name: 'Rowan', job: 0, hair: 0, skin: 0, style: 0 })
  assert.deepEqual(jobs, ['Warrior', 'Mage', 'Archer'])
})

test('experience carries across bands, including multiple levels from one reward', () => {
  assert.deepEqual(progressOf(0), { level: 1, current: 0, needed: 80 })
  assert.deepEqual(progressOf(1519), { level: 19, current: 79, needed: 80 })
  assert.deepEqual(progressOf(1520), { level: 20, current: 0, needed: 85 })
  assert.deepEqual(progressOf(3219), { level: 39, current: 84, needed: 85 })
  assert.deepEqual(progressOf(3220), { level: 40, current: 0, needed: 90 })
  assert.deepEqual(progressOf(3219 + 200), { level: 42, current: 19, needed: 90 })
  assert.deepEqual(progressOf(5019), { level: 59, current: 89, needed: 90 })
  assert.deepEqual(progressOf(5020), { level: 60, current: 0, needed: 120 })
  assert.equal(levelOf(27 * 100 + 12 * 200), 60)
  assert.equal(levelOf(5020 + 500 * 120), 560)
})

test('warrior, mage and archer specialize in protection, healing and speed with equal stat budgets', () => {
  for (const xp of [0,80,480,1520,3220,5020,12_000]) {
    const level = levelOf(xp)
    const gear = 125
    const party = jobs.map((_, job) => bonuses(job, xp, gear))
    for (const job of [0,1,2]) {
      const expected = 48 + 4 * (level - 1) + Math.floor((level - 1)/2) + gear
      assert.equal(total(keeperStats(job, xp, gear)), expected)
    }
    const [warrior, mage, archer] = party
    assert.ok(warrior.damageTaken < Math.min(mage.damageTaken, archer.damageTaken))
    assert.ok(mage.healing > Math.max(warrior.healing, archer.healing))
    assert.ok(archer.speed > Math.max(warrior.speed, mage.speed))
  }
})

test('every equipment point gives a stat and affects combat without changing unlocks', () => {
  for (const job of [0,1,2]) {
    for (let gear = 0; gear < 272; gear++) {
      const before = keeperStats(job, 1200, gear)
      const after = keeperStats(job, 1200, gear + 1)
      assert.equal(total(after) - total(before), 1)
      const a = bonuses(job, 1200, gear)
      const b = bonuses(job, 1200, gear + 1)
      assert.notDeepEqual(a, b)
      assert.ok(b.damage >= a.damage && b.healing >= a.healing)
      assert.ok(b.speed >= a.speed && b.damageTaken <= a.damageTaken)
    }
  }
})

test('class perks require purchases and level gates, and stay class-exclusive', () => {
  const changes = [
    [{ openingGuard: 2 }, { lowHealthGuard: 2 }, { retaliation: .30 }],
    [{ bolt: 1.35 }, { renewal: .08 }, { overcharge: .60 }],
    [{ critical: 8 }, { openingMark: 4 }, { execute: .25 }],
  ]
  const baseline = {
    openingGuard: 0, lowHealthGuard: 0, retaliation: 0,
    bolt: 1, renewal: 0, overcharge: 0,
    critical: 0, openingMark: 0, execute: 0,
  }
  const names = new Set()
  for (const job of [0,1,2]) {
    const expected = { ...baseline }
    function check(xp) {
      const b = bonuses(job, xp, 272, core)
      for (const [k,v] of Object.entries(expected)) assert.equal(b[k], v)
    }
    const neutral=bonuses(job,5020,272)
    for(const [k,v] of Object.entries(baseline))assert.equal(neutral[k],v)
    for (const [i, perk] of core.slice(2).map(id=>tree(job)[id]).entries()) {
      names.add(perk.name)
      assert.ok(perk.description.length)
      assert.equal(perk.level, levelOf(thresholds[i]))
      check(thresholds[i] - 1)
      Object.assign(expected, changes[job][i])
      check(thresholds[i])
    }
    check(123456)
  }
  assert.equal(names.size, 9)
})

test('malformed saves fall back to starting values and long games keep bounded bonuses', () => {
  assert.deepEqual(progressOf(-200), progressOf(0))
  assert.deepEqual(bonuses(-1, NaN, Infinity), bonuses(0,0,0))
  for (const job of [0,1,2]) {
    const b = bonuses(job, 99_999_999, 300)
    assert.ok(b.damage > 1 && b.damage < 1.38)
    assert.ok(b.healing > 1 && b.healing < 1.5)
    assert.ok(b.speed > 1 && b.speed < 1.3)
    assert.ok(b.damageTaken < 1 && b.damageTaken > .72)
  }
})

function encounter(job, seed = .5) {
  const events = []
  const foes = [0,1].map(i => ({ x: 70, y: i * 95, mon: makeMon(5, 6) }))
  const ally = { x: -70, y: 0, mon: makeMon(0, 6) }
  const sim = new Battle([ally], foes, () => true, e => events.push(e), 1, () => seed)
  const [partner, target, second] = sim.fighters
  const effects = bonuses(job, 5020, 136, core)
  sim.prepareKeeper(effects, target, false)
  return { sim, events, partner, target, second, effects }
}

test('Warrior guards the party on entry and refreshes the guard once at low HP', () => {
  const {sim, partner, events} = encounter(0)
  assert.equal(partner.guardTime, 2)
  partner.mon.hp = Math.floor(partner.maxHP * .36)
  sim.update(6)
  const activations = events.filter(e => e.kind === 'buff' && e.target === partner)
  assert.equal(activations.length, 1)
  assert.equal(activations[0].duration, 2)
})

test('Mage Rally heals a wounded companion and Bolt arcs to another foe', () => {
  const {sim, partner, target, second, effects} = encounter(1)
  partner.mon.hp -= 50
  assert.ok(sim.cast('buff'))
  assert.equal(partner.mon.hp, partner.maxHP - 50 + Math.round(partner.maxHP * .08 * effects.healing))
  assert.ok(sim.cast('bolt', target))
  sim.update(.36)
  const primary = target.maxHP-target.mon.hp
  assert.ok(primary > 0)
  assert.equal(second.mon.hp, second.maxHP)
  sim.update(.12)
  const arc = second.maxHP-second.mon.hp
  assert.ok(Math.abs(primary*.6 - arc) <= 1)
})

test('Archer marks the selected foe and raises critical chance for its companions', () => {
  const {sim, partner, target, second, events} = encounter(2, .18)
  assert.equal(target.markTime, 4)
  assert.equal(second.markTime, 0)
  sim.update(1.5)
  const strike = events.find(e => e.kind === 'damage' && e.source === partner)
  assert.ok(strike?.critical)
})

test('malformed character data cannot choose a missing sprite palette or inject markup',()=>{
  assert.deepEqual(loadCharacter(null),defaultCharacter())
  assert.deepEqual(loadCharacter({job:8,hair:-1,skin:9,style:1.5,name:'<>&'}),defaultCharacter())
  const hero={name:'Alva',job:2,hair:5,skin:4,style:3}
  assert.deepEqual(loadCharacter(hero),hero)
})

test('all trees enforce point budgets, class paths, levels and valid saved IDs',()=>{
  assert.equal(talentBudget(1),1)
  assert.equal(nextTalent(1),5)
  assert.equal(nextTalent(60),undefined)
  assert.equal(talentBudget(900),9)
  for(const job of [0,1,2]){
    assert.equal(tree(job).length,15)
    const all=tree(job).map(t=>t.id)
    assert.equal(loadTalents(job,99,all).length,9)
    assert.deepEqual(loadTalents(job,99,[null,2,2,4,8,-1,'5',15,2.4]),[2])
    assert.deepEqual(loadTalents(job,99,null),[])
    for(const branch of [0,1,2]){
      const chosen=[]
      for(const node of tree(job).filter(t=>t.branch===branch)){
        assert.equal(canLearn(job,node.level-1,chosen,node.id),false)
        assert.equal(canLearn(job,node.level,chosen,node.id),true)
        if(chosen.length)assert.equal(canLearn(job,node.level,[],node.id),false)
        chosen.push(node.id)
        assert.equal(canLearn(job,node.level,chosen,node.id),false)
        assert.deepEqual(loadTalents(job,node.level,[...chosen].reverse()),chosen)
        const effects=bonuses(job,5020,0,chosen)
        assert.notDeepEqual(effects,bonuses(job,5020,0,chosen.slice(0,-1)),node.name)
        assert.equal(total(keeperStats(job,5020,0,chosen))-total(keeperStats(job,5020,0)),20)
      }
    }
  }
})

function branchBattle(job,branch,roll=.5){
  const events=[]
  const sim=new Battle([{x:-31,y:0,mon:makeMon(0,6)}],[{x:31,y:0,mon:makeMon(5,6)}],
    ()=>true,e=>events.push(e),1,()=>roll)
  const [ally,foe]=sim.fighters
  const path=tree(job).filter(t=>t.branch===branch).map(t=>t.id)
  sim.prepareKeeper(bonuses(job,5020,0,path),foe,false)
  ally.cooldowns[0]=foe.cooldowns[0]=8
  return {sim,ally,foe,events}
}

test('Siegebreaker shatters and roots on contact while Afterglow launches two timed shots',()=>{
  const {sim,foe}=branchBattle(0,0)
  foe.guardTime=5
  sim.cast('bolt')
  sim.update(.26)
  assert.ok(foe.guardTime>4)
  sim.update(.12)
  assert.equal(foe.guardTime,0)
  assert.ok(foe.rootTime>1.8)
  const mage=branchBattle(1,0)
  mage.sim.cast('bolt')
  mage.sim.update(.39)
  const first=mage.foe.mon.hp
  assert.ok(mage.foe.markTime>2.8)
  mage.sim.update(.3)
  assert.ok(mage.foe.mon.hp<first)
  assert.equal(mage.events.filter(e=>e.kind==='bolt').length,2)
})

test('Banner and Spring unlock new spell interactions on purchased paths only',()=>{
  const {sim,ally}=branchBattle(0,2)
  ally.mon.hp-=33
  ally.markTime=ally.rootTime=2
  ally.cooldowns[1]=ally.cooldowns[2]=5
  sim.cast('heal')
  assert.equal(ally.markTime+ally.rootTime,0)
  sim.cast('buff')
  assert.equal(ally.cooldowns[1]+ally.cooldowns[2],0)
  assert.equal(ally.guardTime,2)
  assert.equal(sim.buffTime,8)
  const mage=branchBattle(1,2)
  mage.ally.mon.hp-=60
  assert.equal(mage.sim.spellCooldown('heal',12),10)
  mage.sim.cast('heal')
  assert.equal(mage.ally.guardTime,2)
  mage.ally.mon.hp-=45
  const before=mage.ally.mon.hp
  mage.ally.cooldowns[0]=0
  mage.sim.update(1.4)
  assert.ok(mage.ally.mon.hp>before)
})

test('Wind turns a dodge into guard while Ambush turns a critical hit into a mark',()=>{
  const wind=branchBattle(2,2,0)
  wind.foe.cooldowns[0]=0
  wind.sim.update(1.4)
  assert.ok(wind.events.some(e=>e.kind==='dodge'))
  assert.ok(wind.ally.guardTime>0)
  const ambush=branchBattle(2,0,.01)
  ambush.ally.cooldowns[0]=0
  ambush.foe.rootTime=3
  ambush.sim.update(1.4)
  assert.ok(ambush.events.some(e=>e.critical))
  assert.ok(ambush.foe.markTime>0)
})
