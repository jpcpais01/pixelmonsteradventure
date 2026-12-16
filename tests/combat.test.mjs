import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, makeMon, species, stats, evolved, nameOf, xpNeeded, awardXP } from '../src/combat.ts'

const spawn = (id, x, y = 0) => ({ mon: makeMon(id), x, y })
const open = () => true
const steady = () => .5
const seed = (s = 137) => () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296)

test('six 50 XP rewards evolve each species, preserving injuries and surplus XP', () => {
  for (const [id, info] of species.entries()) {
    const m = makeMon(id)
    assert.equal(nameOf(m), info.name)
    m.hp -= 13
    awardXP(m, 299)
    assert.equal(xpNeeded(m), m.xp + 1)
    assert.equal(evolved(m), false)
    const previous = stats(m)
    awardXP(m, 6)
    assert.equal(m.level, 4)
    assert.equal(m.xp, 5)
    assert.equal(evolved(m), true)
    assert.equal(nameOf(m), info.evolution)
    assert.equal(m.hp, stats(m).hp - 13)
    for (const stat in previous) assert.ok(stats(m)[stat] > previous[stat])
    m.hp = 0
    awardXP(m, 500)
    assert.equal(m.hp, 0)
  }
})

test('fixed-tick combat produces the same attacks and positions at 20, 60 and 144 fps', () => {
  function run(fps) {
    const events = []
    const sim = new Battle([spawn(0, -55), spawn(1, -60, 33), spawn(2, -60, -33)],
      [spawn(5, 50), spawn(4, 55, 33), spawn(3, 55, -33)], open,
      e => events.push([e.kind, e.source.mon.id, e.target.mon.id, e.amount]), .6, seed())
    for (let i = 0; i < fps * 6; i++) sim.update(1 / fps)
    assert.ok(events.length > 10)
    return [events, sim.fighters.map(({ mon, x, y }) => [mon.hp, x, y])]
  }
  assert.deepEqual(run(20), run(60))
  assert.deepEqual(run(20), run(144))
})

test('team heal skips KO allies, buff lasts six seconds, bolt hits selected enemy after windup', () => {
  const events = []
  const sim = new Battle([spawn(0, -130), spawn(1, -130, 80), spawn(2, -130, -80)],
    [spawn(5, 130), spawn(4, 130, 80)], open, e => events.push(e), 1, steady)
  const [a, b, c, d, e] = sim.fighters.map(f => f.mon)
  assert.equal(sim.cast('heal'), false)
  a.hp = 5
  b.hp--
  c.hp = 0
  assert.ok(sim.cast('heal'))
  assert.equal(a.hp, 5 + Math.round(.35 * stats(a).hp))
  assert.equal(b.hp, stats(b).hp)
  assert.equal(c.hp, 0)
  assert.ok(sim.cast('buff'))
  assert.equal(sim.cast('buff'), false)
  assert.equal(events.filter(x => x.kind === 'buff').length, 2)
  assert.ok(sim.cast('bolt', sim.fighters[4]))
  sim.update(.3)
  assert.equal(e.hp, stats(e).hp)
  sim.update(.1)
  assert.ok(e.hp < stats(e).hp)
  assert.equal(d.hp, stats(d).hp)
  sim.update(5.6)
  assert.equal(sim.buffTime, 0)
})

test('capturing even the final foe cancels pending impacts and ends the encounter', () => {
  const events = []
  const sim = new Battle([spawn(2, -30)], [spawn(3, 30)], open, e => events.push(e), 1, steady)
  sim.update(.42)
  assert.equal(events[0].kind, 'attack')
  sim.fighters[1].mon.hp = 0
  sim.update(0)
  assert.equal(sim.result, 'win')
  sim.update(2)
  assert.equal(events.length, 1)
  assert.equal(sim.cast('bolt'), false)
})

test('fighters navigate a wall, respect the map and eventually resolve even across disconnected terrain', () => {
  for (const gap of [true, false]) {
    const walkable = (x, y) => Math.abs(x) > 10 || (gap && y > 45)
    const sim = new Battle([spawn(0, -50)], [spawn(5, 50)], walkable, undefined, .6, steady)
    let wentAround = false
    for (let tick = 0; tick < 60 * 60 && !sim.result; tick++) {
      sim.update(1 / 60)
      for (const {x, y} of sim.fighters) {
        assert.ok(walkable(x, y))
        if (Math.abs(x) <= 10) wentAround = true
      }
    }
    assert.ok(sim.result)
    assert.equal(wentAround, gap)
  }
})

test('mixed teams converge on vulnerable targets, share healing and deal splash damage', () => {
  const events = []
  const allies = [spawn(0, -54), spawn(1, -64, 32), spawn(2, -64, -32)]
  allies[2].mon.hp = 45
  const enemies = [spawn(3, 54), spawn(4, 60, 32), spawn(5, 60, -32)]
  const sim = new Battle(allies, enemies, open, e => events.push(e), .6, steady)
  sim.update(35)
  assert.ok(sim.result)
  const attacks = events.filter(e => e.kind === 'attack')
  assert.ok(attacks.some(a => attacks.some(b => b.target === a.target && b.source !== a.source)))
  assert.ok(events.some(e => e.kind === 'heal' && e.source !== e.target))
  assert.ok(events.some(e => e.kind === 'ko'))
  const from = (kind, id) => events.filter(e => e.kind === kind && e.source.mon.id === id && e.special)
  assert.ok([3,5].some(id => from('damage', id).length > from('attack', id).length))
})

test('each starter can win a first solo encounter with a capture window', () => {
  for (const starter of [0, 1, 2]) {
    const sim = new Battle([spawn(starter, -54)], [spawn(3, 54)], open, undefined, .6, steady)
    let weakened = 0
    for (let i = 0; i < 15 * 60 && !sim.result; i++) {
      sim.update(1 / 60)
      const hp = sim.fighters[1].mon.hp
      if (hp > 0 && hp <= 40) weakened++
    }
    assert.equal(sim.result, 'win')
    assert.ok(weakened >= 1.5 * 60)
  }
})
