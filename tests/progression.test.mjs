import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, makeMon } from '../src/combat.ts'
import { bonuses, defaultCharacter, loadCharacter, jobs, keeperStats, levelOf, perks, progressOf } from '../src/progression.ts'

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

test('all nine class perks unlock at their listed levels, persist, and stay class-exclusive', () => {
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
      const b = bonuses(job, xp, 272)
      for (const [k,v] of Object.entries(expected)) assert.equal(b[k], v)
    }
    assert.equal(perks(job).length, 3)
    for (const [i, perk] of perks(job).entries()) {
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
  const effects = bonuses(job, 5020, 136)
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
