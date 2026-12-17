import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle, makeMon, species, stats, evolved, nameOf, xpNeeded, awardXP, movesFor, moveTimings } from '../src/combat.ts'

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

test('a knockout of the final foe cancels pending impacts and ends the encounter', () => {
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

test('each starter can win a first solo encounter through a complete knockout', () => {
  for (const starter of [0, 1, 2]) {
    const sim = new Battle([spawn(starter, -54)], [spawn(3, 54)], open, undefined, .6, steady)
    let ticks = 0
    for (let i = 0; i < 40 * 60 && !sim.result; i++) {
      sim.update(1 / 60)
      ticks++
    }
    assert.equal(sim.result, 'win')
    assert.ok(ticks>=10*60)
    assert.equal(sim.fighters[1].mon.hp,0)
  }
})

test('all 66 techniques are used, telegraphed on time, and respect their independent cooldowns', () => {
  const names = new Set()
  for (const [id, info] of species.entries()) {
    const kit = movesFor(id)
    assert.equal(kit.length, 3)
    assert.equal(kit[1].name, info.move)
    for (const move of kit) {
      names.add(move.name)
      assert.ok(move.description && move.cooldown > 0 && move.power > 0 && move.reach > 0)
    }
  }
  assert.equal(names.size, species.length*3)
  const used = new Set()
  for (let trial = 0; trial < 26; trial++) {
    const previous = new Map()
    const telegraphs = new Map()
    let tick = 0
    const party = ids => ids.map((id, i) => spawn(id, id < 3 ? -65 : 65, (i - 1) * 65))
    const sim = new Battle(party([0,1,2]), party(trial >= 24 ? [20] : trial >= 20 ? [19,20,21] : trial >= 16 ? [16,17,18] : trial >= 12 ? [14,15,12] : trial >= 8 ? [11,12,13] : trial >= 6 ? [9,10,5] : trial % 2 ? [6,7,8] : [3,4,5]), open, e => {
      const id = e.source.mon.id
      const kit = movesFor(id)
      assert.equal(e.special, !!e.move)
      if(e.kind==='heal'&&id===19&&e.move===2){
        for(const move of movesFor(e.target.mon.id).slice(1)){
          if(previous.has(move.name))previous.set(move.name,previous.get(move.name)-120)
        }
      }
      if (e.kind === 'attack') {
        if (!e.origin) {
          const key = kit[e.move].name
          assert.equal(e.duration, moveTimings[e.move].impact)
          assert.equal(e.source.state, 'attack')
          assert.equal(e.source.move, e.move)
          assert.equal(e.source.time, 0)
          if (e.move && previous.has(key)) {
            assert.ok(tick - previous.get(key) >= kit[e.move].cooldown * 60 - 1e-8, key+' '+(tick-previous.get(key)))
          }
          previous.set(key, tick)
          used.add(key)
        }
        telegraphs.set(e.source, [e.move, tick + Math.round(60 * e.duration)])
      }
      if (e.kind === 'damage' || e.kind === 'dodge') {
        assert.deepEqual(telegraphs.get(e.source), [e.move, tick])
      }
    }, 1.04, seed(700 + trial))
    for (; tick < 60 * 45 && !sim.result; tick++) sim.update(1 / 60)
    assert.ok(sim.result)
    for (const fighter of sim.fighters) {
      assert.ok(fighter.mon.hp >= 0 && fighter.mon.hp <= stats(fighter.mon).hp)
    }
  }
  assert.deepEqual(used, names)
})

test('ability choices react to injured allies, distance, and enemy formation', () => {
  function opening(allies, foes) {
    let move
    const sim = new Battle(allies, foes, open, e => {
      if (e.kind === 'attack' && e.source.mon === allies[0].mon) move ??= e.move
    }, 1, steady)
    sim.update(1.2)
    return movesFor(allies[0].mon.id)[move].name
  }
  const injured = spawn(2, -95, 55)
  injured.mon.hp = 60
  assert.equal(opening([spawn(1, -60), injured], [spawn(3, 60)]), 'Briar Bloom')
  assert.equal(opening([spawn(1, -60)], [spawn(3, 60)]), 'Root Snare')
  assert.equal(opening([spawn(3, -95)], [spawn(0, 95)]), 'Sky Dive')
  assert.equal(opening([spawn(3, -15)], [spawn(0, 15)]), 'Wind Shear')
  assert.equal(opening([spawn(0, -65)], [spawn(1, 65)]), 'Ember Pounce')
  assert.equal(opening([spawn(0, -45)], [spawn(1, 45, -30), spawn(2, 45, 30)]), 'Wildfire')
})

test('Sky Dive closes on its target and returns near its launch point in recovery', () => {
  let launch
  const sim = new Battle([spawn(3, -85)], [spawn(5, 85)], open, e => {
    if (e.kind === 'attack' && !e.source.side) launch = {x:e.source.x, y:e.source.y}
  }, 1, steady)
  sim.update(.4)
  const [gale] = sim.fighters
  assert.equal(gale.move, 2)
  const displacement = () => Math.hypot(gale.x-launch.x, gale.y-launch.y)
  sim.update(.63)
  const dive = displacement()
  assert.ok(dive > 30)
  sim.update(.2)
  assert.ok(displacement() < dive * .3)
})

test('root snare stops movement and then expires', () => {
  const sim = new Battle([spawn(1, -60)], [spawn(3, 60)], open, undefined, 1, steady)
  const foe = sim.fighters[1]
  sim.update(1.1)
  assert.ok(foe.rootTime > 1)
  const initial = [foe.x, foe.y]
  sim.update(1)
  assert.deepEqual([foe.x, foe.y], initial)
  sim.update(.75)
  assert.equal(foe.rootTime, 0)
  assert.notDeepEqual([foe.x, foe.y], initial)
})

test('Moon Haze and Crystal Guard apply opposite modifiers to incoming damage', () => {
  const sim = new Battle([spawn(4,-50)], [spawn(5,50)], open, undefined, 1, steady)
  sim.update(1.4)
  const foe = sim.fighters[1]
  assert.ok(foe.markTime > 3 && foe.guardTime > 2)
  const before = foe.mon.hp
  sim.cast('bolt')
  sim.update(.34)
  const expected = Math.round(stats(sim.fighters[0].mon).attack * 1.5 * 1.2 * .55 * 100 / (100+stats(foe.mon).defense))
  assert.equal(before-foe.mon.hp, expected)
  sim.update(4)
  assert.equal(foe.markTime, 0)
  assert.equal(foe.guardTime, 0)
})

test('Skip Tide has one delayed ricochet that keeps the original caster', () => {
  const hits = []
  const sim = new Battle([spawn(2,-65)], [spawn(0,65,-32), spawn(0,65,32)], open, e => {
    if (!e.source.side && e.kind === 'attack') hits.push(e)
  }, 1, steady)
  sim.update(1.4)
  assert.equal(hits.length, 2)
  assert.equal(hits[0].move, 1)
  assert.equal(hits[1].move, 1)
  assert.equal(hits[1].source, hits[0].source)
  assert.equal(hits[1].origin, hits[0].target)
  assert.notEqual(hits[1].target, hits[0].target)
  assert.equal(hits[1].duration, .25)
})

test('render positions interpolate between physics ticks without mutating combat state', () => {
  const sim = new Battle([spawn(0,-110)], [spawn(5,110)], open, undefined, 1, steady)
  const [runner] = sim.fighters
  const start = sim.position(runner)
  sim.update(1 / 60)
  const end = {x:runner.x,y:runner.y}
  assert.ok(end.x > start.x)
  assert.deepEqual(sim.position(runner), start)
  sim.update(1 / 120)
  const midpoint = sim.position(runner)
  assert.equal(midpoint.x, (start.x + end.x)/2)
  assert.equal(midpoint.y, (start.y + end.y)/2)
  assert.equal(runner.x, end.x)
  assert.equal(runner.y, end.y)
  sim.update(1 / 120)
  assert.deepEqual(sim.position(runner), end)
})

test('keeper focus tips a close decision and redirects after a capture', () => {
  const events=[]
  const sim=new Battle([spawn(2,0)],[spawn(1,82,45),spawn(5,82,-45)],open,e=>{
    if(e.kind==='attack'&&!e.source.side)events.push(e.target)
  },1,steady)
  const [,other,selected]=sim.fighters
  sim.focus(selected)
  sim.update(.46)
  assert.equal(events[0],selected)
  selected.mon.hp=0
  sim.update(4)
  assert.ok(events.slice(1).length>0)
  assert.ok(events.slice(1).every(foe=>foe===other))
})

test('Thunderstep bounds toward ranged prey then rebounds off axis', () => {
  const sim = new Battle([spawn(6,-60)], [spawn(2,60)], open, undefined, 1, steady)
  sim.update(.4)
  const [runner] = sim.fighters
  assert.equal(runner.move, 1)
  const start = runner.x
  sim.update(.48)
  assert.ok(runner.x > start + 40)
  const impact = {x:runner.x,y:runner.y}
  sim.update(.18)
  assert.ok(runner.x < impact.x - 6)
  assert.ok(Math.abs(runner.y - impact.y) > 10)
})

test('Storm Crown forks once from the first hit and keeps the original caster', () => {
  const events = []
  const foes = [-33,0,33].map(y => spawn(5,42,y))
  const sim = new Battle([spawn(6,-42)], foes, open, e => {
    if (!e.source.side) events.push(e)
  }, 1, steady)
  for(const f of sim.fighters.slice(1)) f.rootTime=2
  sim.update(1.35)
  const attacks = events.filter(e => e.kind === 'attack')
  assert.equal(attacks.length, 3)
  assert.equal(attacks[0].move, 2)
  assert.ok(attacks.slice(1).every(e => e.origin === attacks[0].target && e.duration === .18))
  const hits = events.filter(e => e.kind === 'damage')
  assert.equal(new Set(hits.map(e => e.target)).size, 3)
  assert.ok(hits.every(e => e.source === sim.fighters[0]))
  assert.ok(hits.slice(1).every(e => e.amount < hits[0].amount))
})

test('Riptide Clamp strips guard on contact and reels in the target', () => {
  const sim = new Battle([spawn(7,-60)], [spawn(2,60)], open, undefined, 1, steady)
  const [crab,foe] = sim.fighters
  foe.guardTime = 3
  sim.update(.85)
  assert.equal(crab.move, 1)
  assert.ok(foe.guardTime > 2)
  const before = foe.x
  sim.update(.28)
  assert.equal(foe.guardTime, 0)
  assert.ok(foe.x < before - 30)
  const expected = Math.round(stats(crab.mon).attack * movesFor(7)[1].power * 100 / (100+stats(foe.mon).defense))
  assert.equal(foe.maxHP-foe.mon.hp, expected)
})

test('Coral Bastion covers the local group without warding distant allies', () => {
  const sim = new Battle([spawn(7,-42),spawn(5,-48,42),spawn(4,-265)], [spawn(5,42)], open, undefined, 1, steady)
  const [crab,near,far] = sim.fighters
  near.mon.hp = 80
  near.rootTime = far.rootTime = 2
  sim.update(1.05)
  assert.equal(crab.move, 2)
  assert.ok(crab.guardTime > 1.9 && near.guardTime > 1.9)
  assert.equal(far.guardTime, 0)
})

test('Comet Veil clears allied debuffs without cleansing the other side', () => {
  const sim = new Battle([spawn(8,-60),spawn(5,-60,55)], [spawn(5,60)], open, undefined, 1, steady)
  const [bird,ally,foe] = sim.fighters
  bird.markTime = ally.markTime = ally.rootTime = foe.markTime = 3
  sim.update(.94)
  assert.equal(bird.move, 1)
  assert.equal(bird.markTime + ally.markTime + ally.rootTime, 0)
  assert.ok(foe.markTime > 2)
})

test('Celestial Choir keeps its remaining stars in flight after a knockout', () => {
  const events = []
  const sim = new Battle([spawn(8,-60)], [-36,0,36].map(y => spawn(5,60,y)), open, e => {
    if (!e.source.side) events.push(e)
  }, 1, steady)
  const [bird] = sim.fighters
  bird.mon.hp = 60
  sim.update(.41)
  assert.equal(bird.move, 2)
  const attacks = events.filter(e => e.kind === 'attack')
  assert.equal(attacks.length, 3)
  attacks[0].target.mon.hp = 0
  sim.update(.67)
  const damage = events.filter(e => e.kind === 'damage')
  assert.deepEqual(damage.map(e => e.target), attacks.slice(1).map(e => e.target))
  assert.deepEqual(events.filter(e => e.kind === 'heal').map(e => e.amount), [9,9])
})

test('Crown Rush closes the distance and pins the target', () => {
  const sim = new Battle([spawn(9,-65)], [spawn(5,65)], open, undefined, 1, steady)
  const [hart, foe] = sim.fighters
  sim.update(.93)
  assert.equal(hart.move,1)
  assert.ok(hart.x > -35 && foe.x - hart.x < 50 && foe.rootTime > .9)
})

test('Grove Bell restores nearby allies without reaching across the arena', () => {
  const sim = new Battle([spawn(9,-40),spawn(5,-48,42),spawn(5,-265)], [spawn(5,40)], open, undefined, 1, steady)
  const [hart,near,far] = sim.fighters
  near.mon.hp = far.mon.hp = 60
  near.rootTime = far.rootTime = 2
  sim.update(1.09)
  assert.equal(hart.move,2)
  assert.equal(near.mon.hp,60+Math.round(.08*near.maxHP))
  assert.equal(far.mon.hp,60)
})

test('Mirror Shoal echoes from the marked target to clustered opponents only once', () => {
  const events = []
  const sim = new Battle([spawn(10,-60)], [spawn(5,60),spawn(5,60,55),spawn(5,60,250)], open, e=>{
    if(!e.source.side && e.kind==='attack')events.push(e)
  },1,steady)
  const [ray,first,near,far] = sim.fighters
  first.markTime = first.rootTime = near.rootTime = far.rootTime = 3
  sim.update(1.42)
  assert.equal(ray.move,2)
  assert.equal(events.length,3)
  assert.ok(events.slice(1).every(e=>e.origin===first))
  assert.ok(first.mon.hp<near.mon.hp && near.mon.hp<near.maxHP)
  assert.equal(far.mon.hp,far.maxHP)
})

test('observing a ten-creature fight at reduced speed preserves decisions and outcomes', () => {
  function run(watch) {
    const team=(ids,x)=>ids.map((id,i)=>spawn(id,x,46*(i-2)))
    const events=[]
    const sim=new Battle(team([0,2,3,7,9],-55),team([5,4,8,6,10],55),open,
      e=>events.push([e.kind,e.move,e.source.mon.id,e.target.mon.id,e.amount]),1,seed())
    const fps=watch?80:60
    for(let i=0;i<fps*6;i++){
      sim.update(1/fps)
      if(watch)for(const f of sim.fighters){
        const foe=sim.opponentOf(f)
        if(foe)assert.ok(foe.mon.hp&&foe.side!==f.side)
      }
    }
    assert.ok(events.length>25)
    return [events,sim.fighters.map(f=>[f.mon.hp,f.x,f.y])]
  }
  assert.deepEqual(run(true),run(false))
})

test('Kilnox chooses a guard break over a stomp but pins a vulnerable cluster', () => {
  for (const guarded of [true,false]) {
    const sim=new Battle([spawn(11,-38)], [spawn(5,38),spawn(5,38,53)],open,undefined,1,steady)
    const [ox,foe,other]=sim.fighters
    if(guarded)foe.guardTime=3
    // Prevent the second fighter from evading the ground telegraph.
    other.rootTime=1.02
    sim.update(1.05)
    assert.equal(ox.move,guarded?1:2)
    if(guarded)assert.equal(foe.guardTime,0)
    else assert.ok(foe.rootTime>.75 && other.rootTime>.75)
  }
})

test('Sunfall swoops back and heals the weakest ally only on a hit', () => {
  const friend=spawn(5,-44,50)
  friend.mon.hp=64
  const sim=new Battle([spawn(12,-65),friend],[spawn(5,65)],open,undefined,1,steady)
  const [bird]=sim.fighters
  sim.update(.41)
  const initial=bird.x
  assert.equal(bird.move,2)
  sim.update(.64)
  assert.ok(bird.x>initial+30)
  assert.equal(friend.mon.hp,64+Math.round(.14*stats(friend.mon).hp))
  sim.update(.18)
  assert.ok(Math.abs(bird.x-initial)<11)
})

test('Glasscoil sets up a mark and spends it on the next shattering blow', () => {
  const sim=new Battle([spawn(13,-52)], [spawn(1,52)],open,undefined,1,steady)
  const [coil,foe]=sim.fighters
  foe.cooldowns[0]=6
  sim.update(.93)
  assert.equal(coil.move,1)
  assert.ok(foe.rootTime>.9 && foe.markTime>2.9)
  const initial=foe.mon.hp
  sim.update(1.85)
  assert.equal(coil.move,2)
  assert.equal(foe.markTime,0)
  assert.equal(initial-foe.mon.hp,Math.round(stats(coil.mon).attack*movesFor(13)[2].power*1.35*1.2*100/(100+stats(foe.mon).defense)))
})

test('Thermal Spring clears and heals nearby friends without reaching distant targets', () => {
  const sim=new Battle([spawn(14,-46),spawn(5,-50,60),spawn(5,-255)], [spawn(1,46)],open,undefined,1,steady)
  const [crab,near,far,foe]=sim.fighters
  near.mon.hp=far.mon.hp=70
  foe.cooldowns[0]=4
  near.markTime=far.markTime=foe.markTime=3
  near.rootTime=far.rootTime=2
  sim.update(1.09)
  assert.equal(crab.move,2)
  assert.equal(near.mon.hp,70+Math.round(near.maxHP*.08))
  assert.equal(near.markTime,0)
  assert.ok(near.rootTime>0 && far.markTime>0 && foe.markTime>0)
  assert.equal(far.mon.hp,70)
})

test('Amber Fan splits three ways, leaving a target behind the caster untouched', () => {
  const sim=new Battle([spawn(15,-40)], [spawn(5,42),spawn(5,42,37),spawn(5,42,-37),spawn(5,-144)],open,undefined,1,steady)
  const [scales,...foes]=sim.fighters
  for(const foe of foes)foe.rootTime=2
  sim.update(1.05)
  assert.equal(scales.move,2)
  assert.ok(foes.slice(0,3).every(f=>f.mon.hp<f.maxHP))
  assert.equal(foes[3].mon.hp,foes[3].maxHP)
})

test('each summoned ally waits for its own touchdown while field actors keep moving', () => {
  for(const fps of [20,60,144]){
    const sim=new Battle([spawn(0,-110),{...spawn(5,-130,52),landAt:.72},
      {...spawn(11,-130,-52),landAt:.95}],[spawn(6,120)],open,undefined,1,steady)
    const [leader,early,late,enemy]=sim.fighters
    for(let i=1;i<=fps;i++){
      sim.update(1/fps)
      if(i/fps<.72)assert.deepEqual([early.x,early.y],[-130,52])
      if(i/fps<.95)assert.deepEqual([late.x,late.y],[-130,-52])
      if(i/fps>=.5){
        assert.ok(leader.x>-110)
        assert.ok(enemy.x<120)
      }
    }
    assert.ok(early.x>-130&&late.x>-130)
  }
})

test('Forgeheart telegraphs its second piston after contact, even against a lone foe',()=>{
  const events=[]
  const sim=new Battle([spawn(16,-38)],[spawn(5,38)],open,e=>events.push(e),1,steady)
  const [forge,foe]=sim.fighters
  foe.cooldowns[0]=6;foe.rootTime=2
  sim.update(.96)
  assert.equal(forge.move,1)
  const hp=foe.mon.hp
  assert.ok(hp<foe.maxHP)
  assert.equal(events.filter(e=>e.kind==='attack'&&e.origin===forge).length,1)
  sim.update(.22)
  assert.ok(foe.mon.hp<hp)
})

test('Ashveil transfers guard from a protected foe instead of adding a mark',()=>{
  const sim=new Battle([spawn(17,-44)],[spawn(5,44)],open,undefined,1,steady)
  const [mask,foe]=sim.fighters
  foe.guardTime=3;foe.cooldowns[0]=4
  sim.update(.96)
  assert.equal(mask.move,1)
  assert.equal(foe.guardTime+foe.markTime,0)
  assert.ok(mask.guardTime>2)
})

test('Mosshelm clears hostile effects from the ally it shields',()=>{
  const sim=new Battle([spawn(18,-45),spawn(5,-65,44)],[spawn(5,45)],open,undefined,1,steady)
  const [oak,friend,foe]=sim.fighters
  friend.rootTime=friend.markTime=4;friend.mon.hp=64
  foe.cooldowns[0]=friend.cooldowns[0]=6
  sim.update(1.09)
  assert.equal(oak.move,2)
  assert.equal(friend.rootTime+friend.markTime,0)
  assert.ok(friend.guardTime>1.8)
})

test('Evening Hymn restores HP and accelerates both skills of the weakest ally',()=>{
  const sim=new Battle([spawn(19,-45),spawn(5,-65,44)],[spawn(5,45)],open,undefined,1,steady)
  const [bell,friend,foe]=sim.fighters
  friend.mon.hp=51;friend.cooldowns.fill(6);foe.cooldowns[0]=6
  sim.update(1.1)
  assert.equal(bell.move,2)
  assert.equal(friend.mon.hp,51+Math.round(.08*friend.maxHP))
  for(const key of [1,2])assert.ok(Math.abs(friend.cooldowns[key]-2.9)<1e-5)
})

test('Voltgear dashes into a marked target and pins it on arrival',()=>{
  const sim=new Battle([spawn(20,-70)],[spawn(5,70)],open,undefined,1,steady)
  const [wheel,foe]=sim.fighters
  foe.cooldowns[0]=6;foe.markTime=4
  sim.update(.96)
  assert.equal(wheel.move,1)
  assert.ok(foe.rootTime>.75&&wheel.x>foe.x-50)
})

test('guarded Tideglass splits Refraction across three visible foes',()=>{
  const sim=new Battle([spawn(21,-47)],[spawn(5,47),spawn(5,47,45),spawn(5,47,-45)],open,undefined,1,steady)
  const [glass,...foes]=sim.fighters
  for(const foe of foes)foe.rootTime=foe.cooldowns[0]=6
  glass.guardTime=2;glass.cooldowns[1]=6
  sim.update(1.1)
  assert.equal(glass.move,2)
  assert.ok(foes.every(f=>f.mon.hp<f.maxHP))
  assert.ok(glass.guardTime>2.8)
})
