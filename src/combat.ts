import type {KeeperBonuses} from './progression'
/** A save contains only this data. Battle positions and temporary effects never persist. */
export type Mon = { id: number; level: number; xp: number; hp: number; crowned?: boolean }
export type Stats = {
  hp: number
  attack: number
  speed: number
  critical: number
  dodge: number
  defense: number
}

export const species = [
  {
    name: 'Cinder', evolution: 'Pyraze', type: 'Fire', move: 'Ember Pounce',
    description: 'Circles the pack, then lunges at wounded foes in a burst of flame.',
    base: { hp: 108, attack: 16, speed: 116, critical: 14, dodge: 8, defense: 16 },
    reach: 68, strafe: 0.54, power: 1.65,
  },
  {
    name: 'Bramble', evolution: 'Sylvan', type: 'Nature', move: 'Briar Bloom',
    description: 'Strikes with living vines and mends the wounds of the weakest ally.',
    base: { hp: 118, attack: 16, speed: 94, critical: 7, dodge: 5, defense: 25 },
    reach: 123, strafe: 0.18, power: 1.12,
  },
  {
    name: 'Ripple', evolution: 'Cascadia', type: 'Water', move: 'Skip Tide',
    description: 'Dances just out of reach, skipping a wave from one foe to the next.',
    base: { hp: 111, attack: 17, speed: 104, critical: 8, dodge: 10, defense: 18 },
    reach: 138, strafe: 0.5, power: 1.38,
  },
  {
    name: 'Gale', evolution: 'Zephyr', type: 'Air', move: 'Wind Shear', travel: 'Flight',
    description: 'Keeps to the edge of a fight and drives enemies back with a gust.',
    base: { hp: 100, attack: 15, speed: 111, critical: 10, dodge: 9, defense: 14 },
    reach: 155, strafe: 0.4, power: 1.28,
  },
  {
    name: 'Gloam', evolution: 'Nocturne', type: 'Spirit', move: 'Dream Drain',
    description: 'Flutters behind the front line and steals vitality from its prey.',
    base: { hp: 96, attack: 18, speed: 100, critical: 12, dodge: 12, defense: 12 },
    reach: 142, strafe: 0.32, power: 1.32,
  },
  {
    name: 'Crag', evolution: 'Monolith', type: 'Earth', move: 'Fault Line',
    description: 'Guards threatened allies and rattles nearby foes with a seismic slam.',
    base: { hp: 131, attack: 18, speed: 78, critical: 5, dodge: 3, defense: 34 },
    reach: 79, strafe: 0.11, power: 1.46,
  },
  {
    name: 'Sparkfoot', evolution: 'Stormjack', type: 'Lightning', move: 'Thunderstep',
    description: 'Bounds past the front line and forks lightning between clustered foes.',
    base: { hp: 97, attack: 16, speed: 128, critical: 17, dodge: 13, defense: 12 },
    reach: 69, strafe: .64, power: 1.48,
  },
  {
    name: 'Reefling', evolution: 'Atollus', type: 'Tide', move: 'Riptide Clamp',
    description: 'Reels in guarded foes and shelters its pack among living coral.',
    base: { hp: 127, attack: 16, speed: 74, critical: 6, dodge: 3, defense: 38 },
    reach: 78, strafe: .14, power: 1.32,
  },
  {
    name: 'Aster', evolution: 'Solstice', type: 'Celestial', move: 'Comet Veil',
    description: 'Lifts curses from its allies and draws healing light from falling stars.',
    base: { hp: 103, attack: 17, speed: 98, critical: 11, dodge: 10, defense: 14 },
    reach: 154, strafe: .4, power: 1.25,
  },
  {
    name: 'Rillhart', evolution: 'Crownstride', type: 'Nature', move: 'Crown Rush', travel: 'Gallop',
    description: 'A swift copper stag from the southern meadows. Carries a keeper along trails and over bridges.',
    base: { hp: 123, attack: 17, speed: 122, critical: 10, dodge: 8, defense: 19 },
    reach: 73, strafe: .28, power: 1.47,
  },
  {
    name: 'Lumenray', evolution: 'Veilfin', type: 'Spirit', move: 'Prism Wake',
    description: 'A floating ray from the reed beds. Its luminous streamers follow the currents of the evening air.',
    base: { hp: 99, attack: 17, speed: 106, critical: 12, dodge: 11, defense: 15 },
    reach: 148, strafe: .59, power: 1.28,
  },
] as const

export const keeperBolt=species.length
export type MoveIndex = 0 | 1 | 2
export type Move = {
  name: string
  description: string
  cooldown: number
  reach: number
  power: number
}

/** Seconds from the telegraph to contact, then to the end of recovery. */
export const moveTimings = [
  { impact: .30, duration: .45 },
  { impact: .50, duration: .70 },
  { impact: .65, duration: .85 },
] as const

// Every technique consumes the normal attack interval. Specials also have
// their own, independent recharge timers. Speed affects the normal interval.
function kit(
  id: number, basic: string, basicText: string,
  firstText: string, reach: number, cooldown: number, second: Move,
): readonly [Move, Move, Move] {
  const info = species[id]
  return [
    { name: basic, description: basicText, cooldown: 1.5, reach: info.reach, power: 1 },
    { name: info.move, description: firstText, cooldown, reach, power: info.power },
    second,
  ]
}

const kits = [
  kit(0, 'Flame Fang', 'Bites at close range with a flash of fire.',
    'Leaps at a distant or wounded foe for a heavy strike.', 154, 4.4,
    { name: 'Wildfire', description: 'Fans flames across nearby enemies in front, then springs back.',
      cooldown: 6, reach: 117, power: 1.21 }),
  kit(1, 'Vine Lash', 'Whips a single foe with a thorny vine.',
    'Strikes a foe and restores 12% of the weakest ally’s maximum HP.', 143, 5,
    { name: 'Root Snare', description: 'Deals damage and pins a foe in place for 1.5 seconds.',
      cooldown: 6.5, reach: 162, power: 1.2 }),
  kit(2, 'Bubble Shot', 'Fires a bubble that bursts on contact.',
    'Bounces a wave to a second nearby foe for reduced damage.', 149, 5,
    { name: 'Undertow', description: 'Pulls a group together with a damaging whirlpool.',
      cooldown: 6.5, reach: 168, power: 1.1 }),
  kit(3, 'Feather Dart', 'Flicks a single sharp feather from afar.',
    'Blasts nearby enemies away with a powerful gust.', 155, 5,
    { name: 'Sky Dive', description: 'Dives at a distant foe and sweeps back out of reach.',
      cooldown: 6.2, reach: 192, power: 1.4 }),
  kit(4, 'Dust Spark', 'Sends a spark of charged dust at one foe.',
    'Absorbs 55% of the damage dealt as HP.', 149, 5,
    { name: 'Moon Haze', description: 'Marks a foe for allies to focus. It takes 20% more damage for 4 seconds.',
      cooldown: 7, reach: 170, power: 1.04 }),
  kit(5, 'Stone Fist', 'Strikes a single foe with a stone fist.',
    'Slams the earth to damage foes around the target.', 98, 5.2,
    { name: 'Crystal Guard', description: 'Launches shards and shields a threatened ally from 45% of damage for 3 seconds.',
      cooldown: 7, reach: 139, power: 1.02 }),
  kit(6, 'Static Kick', 'Kicks at close range with a burst of charge.',
    'Dashes into a distant foe and rebounds to one side.', 174, 4.7,
    { name: 'Storm Crown', description: 'Calls down lightning that forks to two nearby foes for reduced damage.',
      cooldown: 6.4, reach: 124, power: 1.18 }),
  kit(7, 'Pincer Chop', 'Brings a heavy claw down on a single foe.',
    'Breaks a foe’s guard and drags it into claw range.', 151, 5.3,
    { name: 'Coral Bastion', description: 'Strikes a foe and shields itself and nearby allies from 45% of damage for 2 seconds.',
      cooldown: 7.6, reach: 116, power: 1.02 }),
  kit(8, 'Star Quill', 'Fires a single starlit feather.',
    'Sweeps backward after striking and clears all roots and marks from its team.', 165, 5.9,
    { name: 'Celestial Choir', description: 'Rains stars on foes in range. Each hit heals the weakest ally for 4% of its maximum HP.',
      cooldown: 7, reach: 179, power: 1.08 }),
  kit(9, 'Antler Sweep', 'Rakes a foe with the tips of its crown.',
    'Charges through a gap and pins the target for one second.', 169, 5.2,
    { name: 'Grove Bell', description: 'Stamps out a shockwave and restores 8% HP to nearby allies.',
      cooldown: 7.3, reach: 108, power: 1.16 }),
  kit(10, 'Silk Dart', 'Flicks a glowing barb from its tail.',
    'Marks a target for 3 seconds and drifts out of reach.', 152, 5.6,
    { name: 'Mirror Shoal', description: 'Splits light between nearby foes. Marked foes take a stronger echo.',
      cooldown: 6.7, reach: 159, power: 1.16 }),
]
export const movesFor = (id: number) => kits[id]

export function travelSkill(m:Mon){
  const kind=species[m.id]
  return 'travel' in kind?kind.travel:undefined
}
export const evolved = (m: Mon) => m.level >= 4
export const nameOf = (m: Mon) => (m.crowned?'✦ ':'')+(evolved(m) ? species[m.id].evolution : species[m.id].name)
export const specialAttacks=[
  {level:20,name:'Pierce',description:'Strike one foe and expose it for 3s.',power:1.75,count:1,move:0},
  {level:40,name:'Twin arc',description:'Hit two foes and restore 8% HP.',power:1.6,count:2,move:1},
  {level:60,name:'Starfall',description:'Blast up to three foes at once.',power:2.1,count:3,move:2}
] as const
export type Special=typeof specialAttacks[number]
export const xpNeeded = (m: Mon) => 80 + 10 * m.level

/** Percentages are in points (e.g. critical = 10 means 10%). */
export function stats(m: Mon): Stats {
  const b = species[m.id].base
  const n = m.level - 1
  const form = evolved(m) ? 1 : 0
  return {
    hp: Math.round(b.hp * (1 + n * .12 + form * .18)),
    attack: Math.round(b.attack * (1 + n * .135 + form * .2) * (m.crowned?1.05:1)),
    speed: b.speed + Math.min(n, 20) + form * 6,
    critical: b.critical + Math.min(Math.floor(n / 2), 10) + form * 2,
    dodge: b.dodge + Math.min(Math.floor(n / 3), 8) + form,
    defense: Math.round(b.defense * (1 + n * .06 + form * .13)),
  }
}

export function makeMon(id: number, level = 1): Mon {
  const m = { id, level, xp: 0, hp: 0 }
  m.hp = stats(m).hp
  return m
}

export function awardXP(m: Mon, amount: number) {
  m.xp += amount
  while (m.xp >= xpNeeded(m)) {
    const before = stats(m).hp
    m.xp -= xpNeeded(m)
    m.level++
    if (m.hp > 0) m.hp += stats(m).hp - before
  }
}

type Point = { x: number; y: number }
export type Spawn = Point & {
  mon: Mon, boss?:string
  // Identity and pose of a creature already walking in the field.
  field?: Point & {angle:number,moving:boolean}
  idleTime?:number
  heading?:number
}
export type Fighter = Spawn & {
  maxHP: number
  side: 0 | 1
  angle: number
  state: 'idle' | 'walk' | 'attack' | 'hit'
  time: number
  signature?: Special
  move: MoveIndex
  cooldowns: [number, number, number]
  rootTime: number
  markTime: number
  guardTime: number
}
export type CombatEvent = {
  kind: 'attack' | 'damage' | 'dodge' | 'heal' | 'buff' | 'bolt' | 'ko'
  source: Fighter
  target: Fighter
  /** Start of a ricochet. Source still refers to the original caster. */
  origin?: Fighter
  bolt?: boolean
  amount: number
  critical: boolean
  duration: number
  special: boolean
  move: MoveIndex
}

type Walkable = (x: number, y: number) => boolean
type Unit = Fighter & {
  strikes:number
  previousX: number
  previousY: number
  attributes: Stats
  target?: Unit
  plan: MoveIndex
  nextThink: number
  flank: number
  vx: number
  vy: number
  pushX: number
  pushY: number
  waypoint?: Point
  blocked: number
  lastStand?: boolean
  secondWind?: boolean
  reserved: number
  lock: number
  rush?: { target: Unit; start: Point; launch: number; landing: number }
}
type Impact = {
  signature?: Special
  source: Unit
  target: Unit
  origin?: Unit
  power: number
  move: MoveIndex
  delay: number
  bolt: boolean
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const bearing = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
const health = (a: Unit) => a.mon.hp / a.attributes.hp
const STEP = 1 / 60
const rushes = (id: number, move: MoveIndex) =>
  ((id === 0 || id === 6 || id === 9) && move === 1) || (id === 3 && move === 2)
const coralReach = 126

function setState(u: Unit, state: Fighter['state']) {
  if (state !== u.state || state === 'attack' || state === 'hit') u.time = 0
  u.state = state
}

function clearLine(a: Point, b: Point, open: Walkable) {
  const n = Math.ceil(dist(a, b) / 5)
  for (let i = 1; i < n; i++) {
    if (!open(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false
  }
  return true
}

/**
 * Use direct steering on open ground. For a blocked sightline, search a small
 * local grid and return the farthest visible waypoint on the resulting path.
 * Limiting the grid keeps disconnected map regions cheap and predictable.
 */
function detour(start: Point, goal: Point, open: Walkable, scale: number): Point | undefined {
  const spacing = 18 * scale
  const size = 35
  const center = (size * size - 1) / 2
  const parents = new Int16Array(size * size)
  const queue = new Int16Array(size * size)
  const point = (index: number) => ({
    x: start.x + (index % size - 17) * spacing,
    y: start.y + (Math.floor(index / size) - 17) * spacing,
  })
  queue[0] = center
  parents[center] = center
  let end = 1
  let best = center
  let nearest = dist(start, goal)
  for (let i = 0; i < end; i++) {
    const index = queue[i]
    const p = point(index)
    const d = dist(p, goal)
    if (d < nearest) {
      nearest = d
      best = index
    }
    if (d < 80 * scale && clearLine(p, goal, open)) {
      best = index
      break
    }
    for (const delta of [1, -1, size, -size]) {
      const next = index + delta
      if (next <= 0 || next >= parents.length || parents[next]) continue
      const q = point(next)
      if (Math.abs(q.x - p.x) > spacing + .1 || !open(q.x, q.y) ||
        !open((p.x + q.x) / 2, (p.y + q.y) / 2)) continue
      parents[next] = index
      queue[end++] = next
    }
  }
  while (best !== center) {
    const p = point(best)
    if (clearLine(start, p, open)) return p
    best = parents[best]
  }
}

export class Battle {
  readonly fighters: Fighter[]
  result: 'win' | 'lose' | null = null
  buffTime = 0

  private readonly units: Unit[]
  private readonly open: Walkable
  private readonly emit: (e: CombatEvent) => void
  private readonly random: () => number
  private readonly impacts: Impact[] = []
  private readonly scale: number
  private readonly home: Point
  private remainder = 0
  private priority?: Fighter
  private keeper?: KeeperBonuses
  linkTarget?: Fighter

  prepareKeeper(b: KeeperBonuses, target: Fighter, link:boolean){
    this.keeper=b
    this.focus(target)
    if(link)this.linkTarget=target
    target.markTime=b.openingMark
    for(const ally of this.units){
      if(ally.side)continue
      ally.attributes.speed*=b.speed
      ally.attributes.critical+=b.critical
      ally.guardTime=b.openingGuard
    }
  }

  focus(foe?: Fighter) {
    this.priority = foe
    for (const u of this.units) if (!u.side) u.nextThink = 0
  }

  constructor(
    allies: Spawn[], enemies: Spawn[], walkable: Walkable,
    onEvent: (e: CombatEvent) => void = () => {}, scale = 1, random: () => number = Math.random,
  ) {
    this.scale = scale
    this.emit = onEvent
    this.random = random
    const spawn = (side: 0 | 1) => (s: Spawn, i: number): Unit => ({
      ...s, side, strikes:0, maxHP:stats(s.mon).hp, attributes: stats(s.mon), previousX: s.x, previousY: s.y,
      angle: s.field?.angle ?? s.heading ?? (side ? Math.PI : 0),
      state: s.field?.moving ? 'walk' : 'idle', time: s.idleTime ?? 0,
      nextThink: 0, plan: 0, move: 0,
      cooldowns: [.38 + side * .24 + i * .37, 0, 0],
      rootTime: 0, guardTime: 0, markTime: 0,
      flank: (i + side) % 2 ? 1 : -1,
      vx: 0, vy: 0, pushX: 0, pushY: 0, lock: 0, blocked: 0, reserved: 0,
    })
    this.units = [...allies.map(spawn(0)), ...enemies.map(spawn(1))]
    for(const u of this.units)if(u.side&&u.boss){
      u.maxHP=u.attributes.hp=u.mon.hp=Math.round(u.maxHP*(u.boss==='Vesper'?2.8:2.25))
      u.attributes.attack*=1.22
      u.attributes.speed*=1.12
    }
    this.fighters = this.units
    const xs = this.units.map(u => u.x)
    const ys = this.units.map(u => u.y)
    const center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
    const halfWidth = Math.max(220 * scale, (Math.max(...xs) - Math.min(...xs)) / 2 + 25 * scale)
    const halfHeight = Math.max(151 * scale, (Math.max(...ys) - Math.min(...ys)) / 2 + 25 * scale)
    this.home = center
    this.open = (x, y) => Math.abs(x - center.x) <= halfWidth &&
      Math.abs(y - center.y) <= halfHeight && walkable(x, y)
    this.resolve()
  }

  // Spectating never writes to the priority or the AI targeting state.
  opponentOf(f: Fighter) {
    const target = this.impacts.find(hit => hit.source === f && !hit.bolt && hit.target.mon.hp)?.target
      ?? this.units.find(u => u === f)?.target
    return target?.mon.hp ? target : undefined
  }

  private resolve() {
    // Includes external removals such as a successful capture.
    if (!this.units.some(u => !u.side && u.mon.hp > 0)) this.result = 'lose'
    else if (!this.units.some(u => u.side && u.mon.hp > 0)) this.result = 'win'
  }

  /** Interpolate the most recent pair of physics samples without changing
   * collision, targeting or attack timing at high display refresh rates. */
  position(f: Fighter): Point {
    const u = f as Unit
    const t = this.result ? 1 : Math.max(0, Math.min(1, this.remainder / STEP))
    return {
      x: u.previousX + (f.x - u.previousX) * t,
      y: u.previousY + (f.y - u.previousY) * t,
    }
  }

  /** Fixed tick keeps windups, steering and projectile impacts frame-rate independent. */
  update(dt: number) {
    if (this.result) return
    this.resolve()
    this.remainder += dt
    while (this.remainder + 1e-10 >= STEP && !this.result) {
      this.remainder -= STEP
      this.buffTime = this.buffTime <= STEP + 1e-10 ? 0 : this.buffTime - STEP
      // A ricochet launched on this tick must start counting down next tick.
      for (let i = 0, pending = this.impacts.length; i < pending;) {
        const hit = this.impacts[i]
        hit.delay -= STEP
        if (hit.delay > 1e-10) { i++; continue }
        this.impacts.splice(i, 1)
        pending--
        this.impact(hit)
      }
      this.resolve()
      if (this.result) return
      for (const u of this.units) {
        u.previousX = u.x
        u.previousY = u.y
        if (u.mon.hp > 0) this.act(u)
      }
    }
  }

  cast(spell: 'heal' | 'buff' | 'bolt', target?: Fighter) {
    if (this.result) return false
    const team = this.units.filter(u => !u.side && u.mon.hp > 0)
    const source = team[0]
    if (!source) return false
    if (spell === 'bolt') {
      const foe = this.units.find(u => u === target && u.side && u.mon.hp > 0) ??
        this.units.find(u => u.side && u.mon.hp > 0)
      if (!foe) return false
      const power=source.attributes.attack*1.5*(this.keeper?.bolt??1)
      this.launch(source, foe, .32, 0, true, power)
      if(this.keeper?.overcharge){
        const second=this.units.filter(u=>u.side&&u!==foe&&u.mon.hp).sort((a,b)=>dist(foe,a)-dist(foe,b))[0]
        if(second)this.launch(source,second,.42,0,true,power*this.keeper.overcharge)
      }
      return true
    }
    if (spell === 'buff') {
      if (this.buffTime > 0) return false
      this.buffTime = 6
      for (const ally of team) {
        if(this.keeper?.renewal)this.restore(source,ally,ally.maxHP*this.keeper.renewal)
        this.emit({ kind: 'buff', source, target: ally, amount: 0, duration: 6, move: 0, special: false, critical: false })
      }
      return true
    }
    if (!team.some(u => health(u) < 1)) return false
    for (const ally of team) this.restore(source, ally, ally.attributes.hp * .35)
    return true
  }

  private restore(source: Unit, target: Unit, hp: number, move: MoveIndex = 0) {
    const amount = Math.min(target.attributes.hp - target.mon.hp, Math.round(hp*(target.side?1:this.keeper?.healing??1)))
    if (target.mon.hp <= 0 || amount <= 0) return
    target.mon.hp += amount
    this.emit({ kind: 'heal', source, target, amount, duration: .45, critical: false, move, special: move !== 0 })
  }

  /** Heal the lowest percentage of HP, or ward whoever is taking the most fire. */
  private supportTarget(u: Unit, ward: boolean) {
    let pick = u
    let best = -Infinity
    for (const ally of this.units) {
      if (ally.side !== u.side || !ally.mon.hp) continue
      let score = 1 - health(ally)
      if (ward) {
        if (ally.guardTime) continue
        score += ally.reserved / ally.attributes.hp
        for (const foe of this.units) {
          if (foe.side !== ally.side && foe.mon.hp && foe.target === ally) score += .22
        }
      }
      if (score > best) { best = score; pick = ally }
    }
    return pick
  }

  // Score utilities separately from the damage race. A fast basic can finish
  // a weak target before it retaliates, leaving both abilities ready.
  private tactic(u: Unit, foe: Unit, move: MoveIndex, d: number, neighbors: number) {
    if (!move) return 0
    if (foe.mon.hp - foe.reserved <= u.attributes.attack * .76 && d <= species[u.mon.id].reach) return -80
    const clustered = neighbors > 0
    const danger = foe.target && foe.target.mon.hp && health(foe.target) < .55
    switch (u.mon.id) {
      case 0:
        if (move === 1) return d > 85 || health(foe) < .6 ? 34 : -5
        return clustered ? 44 : d <= 82 || health(u) < .4 ? 18 : -7
      case 1:
        if (move === 1) return health(this.supportTarget(u, false)) < .89 ? 53 : -18
        return foe.rootTime ? -20 : danger || d < 90 || foe.attributes.speed > 100 ? 22 : 4
      case 2:
        if (move === 1) return clustered ? 34 : health(foe) < .78 ? 19 : -3
        return neighbors > 1 ? 44 : clustered ? 25 : d > 116 ? 16 : -5
      case 3:
        if (move === 1) return clustered || d < 100 ? 43 : -8
        return d > 100 && health(u) > .28 ? 23 : -22
      case 4:
        if (move === 1) return health(u) < .87 ? 34 : -6
        return !foe.markTime && health(foe) > .28 ? 24 : -15
      case 5: {
        if (move === 1) return clustered ? 45 : 17
        const ward = this.supportTarget(u, true)
        return !ward.guardTime && (ward.reserved > 0 || health(ward) < .62) ? 48 : -4
      }
      case 6:
        if (move === 1) return d > 88 || foe.rootTime || foe.markTime ? 36 : -7
        return clustered ? 47 : d < 90 || health(u) < .48 ? 16 : -6
      case 7: {
        if (move === 1) return foe.guardTime ? 78 : d > 93 ? 31 : -6
        let need = 0
        for (const ally of this.units) {
          if (ally.side !== u.side || !ally.mon.hp || ally.guardTime || dist(u, ally) > coralReach * this.scale) continue
          if (ally.reserved > .01 || health(ally) < .78 || ally === foe.target) need++
        }
        return need ? 26 + need * 13 : -4
      }
      case 8:
        if (move === 1) {
          const cleanse = this.units.some(a => a.side === u.side && a.mon.hp && (a.rootTime > .5 || a.markTime > .5))
          return cleanse ? 62 : d < 107 || health(foe) < .65 ? 26 : -7
        }
        return clustered ? 38 : health(this.supportTarget(u, false)) < .83 ? 24 : -8
      case 9:
        if (move === 1) return d > 84 || danger ? 39 : 7
        return health(this.supportTarget(u, false)) < .83 ? 44 : clustered ? 24 : 5
      case 10:
        if (move === 1) return !foe.markTime || d < 84 ? 31 : -5
        return clustered || foe.markTime ? 47 : 6
      default: return 0
    }
  }

  /** Select a move and target together. The same score accounts for allied
   * projectiles in flight, protection, marks, crowd control, and route cost. */
  private choose(u: Unit) {
    let best = -Infinity
    let choice: Unit | undefined
    const kit = movesFor(u.mon.id)
    for (const foe of this.units) {
      if (foe.side === u.side || foe.mon.hp <= 0) continue
      const left = foe.mon.hp - foe.reserved
      const d = dist(u, foe) / this.scale
      let score = -d * .33 + (1 - health(foe)) * (u.mon.id === 0 ? 115 : 60)
      if (left <= 0) score -= 190
      else if (left < u.attributes.attack) score += 62
      if (u.target === foe) score += 15
      // A keeper can request a focus target. Respect clear shots and
      // life-saving support over a long chase or redundant finishing blow.
      if (!u.side && foe === this.priority && left > 0) score += 39
      // A crab opens protected targets for allied bursts. A jackrabbit
      // hunts ranged attackers while they are occupied with another ally.
      if (foe.guardTime && !(u.mon.id === 7 && u.cooldowns[1] <= u.cooldowns[0])) score -= 42
      if (u.mon.id === 6 && species[foe.mon.id].reach > 110 && foe.target !== u) score += 21
      if (foe.markTime) score += 48
      if (foe.rootTime) score += 16
      if (!clearLine(u, foe, this.open)) score -= 140
      if (foe.target && foe.target !== u && foe.target.mon.hp && health(foe.target) < .55) {
        score += u.mon.id === 5 || u.mon.id === 7 ? 105 : 27
      }
      let neighbors = 0
      for (const enemy of this.units) {
        if (enemy === foe || enemy.side !== foe.side || !enemy.mon.hp) continue
        if (u.mon.id === 0) {
          const facing = Math.cos(bearing(u, foe) - bearing(u, enemy))
          if (dist(u, enemy) < 144 * this.scale && facing > .4) neighbors++
        } else if (u.mon.id === 8) {
          if (dist(u, enemy) < kit[2].reach * this.scale && clearLine(u, enemy, this.open)) neighbors++
        } else if (dist(foe, enemy) < 121 * this.scale) neighbors++
      }
      for (const move of [0, 1, 2] as const) {
        if (move && u.cooldowns[move] > u.cooldowns[0]) continue
        if (u.rootTime && rushes(u.mon.id, move)) continue
        const chase = Math.max(0, d - kit[move].reach)
        const value = score + this.tactic(u, foe, move, d, neighbors) - chase * .32
        if (value > best) { choice = foe; best = value; u.plan = move }
      }
    }
    return choice
  }

  private attack(u: Unit, foe: Unit, move: MoveIndex, direct: boolean, speed: number, boosted: boolean) {
    const id = u.mon.id
    const kit = movesFor(id)
    // Keep every native technique. Each third direct attack cycles through
    // earned specials, strongest first. Use the species' own motion and art.
    u.signature=undefined
    if(direct&&u.mon.level>=20&&++u.strikes%3===0){
      const count=Math.min(3,Math.floor(u.mon.level/20))
      u.signature=specialAttacks[count-1-((u.strikes/3-1)%count)]
      move=u.signature.move
    }
    const timing = moveTimings[move]
    u.angle = bearing(u, foe)
    u.move = move
    u.lock = timing.duration
    u.cooldowns[0] = kit[0].cooldown * Math.sqrt(100 / speed) * (boosted ? .9 : 1)
    if (move&&!u.signature) u.cooldowns[move] = kit[move].cooldown
    u.flank *= -1
    setState(u, 'attack')
    if (direct && !u.rootTime) {
      if (!u.signature&&rushes(id, move)) {
        u.rush = { target: foe, start: { x: u.x, y: u.y },
          launch: id === 0 ? .16 : id === 6 ? .24 : .28, landing: timing.impact - .03 }
      } else {
        const surge = (id === 0 || id === 5 || id === 6 || id === 7) && !move
          ? Math.max(0, dist(u, foe) / this.scale - 49) * 7 : 38
        u.pushX += Math.cos(u.angle) * surge
        u.pushY += Math.sin(u.angle) * surge
      }
    }
    const wildPower = u.side ? Math.min(1, .79 + .04 * u.mon.level) : 1
    const strength=u.attributes.attack*(boosted?1.3:1)*wildPower
    if(u.signature){
      const others=this.units.filter(f=>f.side!==u.side&&f!==foe&&f.mon.hp&&
        dist(u,f)<=193*this.scale&&clearLine(u,f,this.open)).sort((a,b)=>dist(foe,a)-dist(foe,b))
      for(const f of [foe,...others].slice(0,u.signature.count)){
        this.launch(u,f,timing.impact,move,false,strength*u.signature.power,f===foe?undefined:u,u.signature)
      }
      return
    }
    const power = strength * kit[move].power
    this.launch(u, foe, timing.impact, move, false, power)
    if (id === 8 && move === 2) {
      // Each visible foe gets its own arc and damage reservation. Losing
      // one target between release and contact leaves the other stars intact.
      for (const other of this.units) {
        if (other === foe || other.side === u.side || !other.mon.hp) continue
        if (dist(u, other) <= kit[2].reach * this.scale && clearLine(u, other, this.open)) {
          this.launch(u, other, timing.impact, move, false, power * .57, u)
        }
      }
    }
  }

  private act(u: Unit) {
    u.time += STEP
    u.lock -= STEP
    u.nextThink -= STEP
    u.rootTime = Math.max(0, u.rootTime - STEP)
    u.markTime = Math.max(0, u.markTime - STEP)
    u.guardTime = Math.max(0, u.guardTime - STEP)
    const wasWaiting = u.cooldowns[0] > 0
    for (let i = 0; i < 3; i++) {
      u.cooldowns[i] = u.cooldowns[i] <= STEP + 1e-10 ? 0 : u.cooldowns[i] - STEP
    }
    const scale = this.scale
    if (u.nextThink <= 0 || !u.target || !u.target.mon.hp || (wasWaiting && !u.cooldowns[0])) {
      u.target = this.choose(u)
      u.nextThink = .22 + this.random() * .1
      if (!u.target) return
      u.waypoint = clearLine(u, u.target, this.open)
        ? undefined : detour(u, u.target, this.open, scale)
    }
    const foe = u.target
    const id = u.mon.id
    const theta = bearing(u, foe)
    const d = dist(u, foe) / scale
    const reach = movesFor(id)[u.plan].reach
    const boosted = !u.side && this.buffTime > 0
    const speed = u.attributes.speed * (boosted ? 1.2 : 1)
    const ready = u.lock <= 0 && !u.cooldowns[0]
    const direct = ready && !u.waypoint && d <= reach && clearLine(u, foe, this.open)
    // If separated by impassable terrain, lob an indirect attack. Never
    // teleport through an obstacle, or leave a fight stuck in a dead end.
    u.blocked = ready ? u.blocked + STEP : 0
    if (direct || u.blocked > 3) {
      this.attack(u, foe, direct ? u.plan : 0, direct, speed, boosted)
    }
    let vx = 0, vy = 0
    if (u.lock <= 0) {
      const waypoint = u.waypoint
      const a = waypoint ? bearing(u, waypoint) : theta
      // Ease toward striking distance as the attack comes off cooldown.
      // Short-range attackers commit to a close pass, while ranged fighters
      // retreat after firing to preserve a buffer against incoming charges.
      const ideal = Math.max(50, reach * .74) + Math.min(1, Math.max(0, u.cooldowns[0])) * (reach > 100 ? 31 : 15)
      const forward = waypoint ? Math.min(1, dist(u, waypoint) / (20 * scale))
        : Math.max(-.61, Math.min(1, (d - ideal) / 28))
      const lateral = u.flank * species[id].strafe * (waypoint ? 0 : d > reach * 1.4 ? .4 : 1)
      vx = Math.cos(a) * forward - Math.sin(a) * lateral
      vy = Math.sin(a) * forward + Math.cos(a) * lateral
      // Circle back into the fray instead of kiting against the map edge.
      if (!waypoint && d < reach * 1.5) {
        const ax = (this.home.x - u.x) / scale
        const ay = (this.home.y - u.y) / scale
        vx += Math.sign(ax) * Math.max(0, Math.abs(ax) - 100) / 140
        vy += Math.sign(ay) * Math.max(0, Math.abs(ay) - 58) / 102
      }
      // Nearby bodies share space, even if they are chasing the same foe.
      for (const other of this.units) {
        if (other === u || !other.mon.hp) continue
        const space = dist(u, other) / scale
        // Keep ranged allies within supporting distance of the group.
        if (space > 170 && other.side === u.side && !waypoint && reach > 100 && d <= reach) {
          const join = bearing(u, other)
          const strength = Math.min(.38, (space - 170) / 290)
          vx += Math.cos(join) * strength
          vy += Math.sin(join) * strength
        }
        // Spread allies laterally to leave a clear line for support and
        // area attacks. Melee opponents still have room to close the gap.
        const clearance = u.side === other.side ? 82 : 62
        if (space > clearance) continue
        const pressure = (clearance - space) / 22
        const away = space ? bearing(other, u) : u.flank * 1.57
        vx += Math.cos(away) * pressure
        vy += Math.sin(away) * pressure
      }
      // Sidestep the outer edge of a blast aimed at an ally. Committed
      // attacks and rooted units cannot cancel their animations to evade it.
      for (const hit of this.impacts) {
        if (hit.target === u || hit.target.side !== u.side || hit.bolt) continue
        const caster = hit.source.mon.id
        const radius = hit.move === 1 && (caster === 3 || caster === 5) ? 115
          : caster === 2 && hit.move === 2 ? 145 : 0
        if (!radius) continue
        const gap = dist(u, hit.target) / scale
        if (gap > radius + 8 || gap + speed * hit.delay < radius) continue
        const away = bearing(hit.target, u)
        vx += Math.cos(away) * .85
        vy += Math.sin(away) * .85
      }
      const rate = speed * 1.05 / Math.max(1, Math.hypot(vx, vy))
      vx *= rate
      vy *= rate
      u.angle = waypoint || d > reach ? Math.atan2(vy, vx) : theta
    }
    u.vx += (vx - u.vx) * .19
    u.vy += (vy - u.vy) * .19
    // Keep leaps in the same collision solver as walking and knockback.
    // Windup is stationary. A diving owl breaks off back to its launch point.
    if (u.rush) {
      const { launch, landing, target, start } = u.rush
      const back = id === 3 && u.time >= .65
      const end = back ? .85 : landing
      if (u.rootTime || u.lock <= 0) {
        u.rush = undefined
        u.vx = u.vy = 0
      }
      else if (u.time >= launch && u.time <= end) {
        const to = back ? start : target
        const gap = Math.max(0, dist(u, to) / scale - (back ? 0 : 44))
        const rate = Math.min(850, gap / Math.max(STEP, end - u.time))
        const aim = bearing(u, to)
        if (!back) u.angle = aim
        u.vx = Math.cos(aim) * rate
        u.vy = Math.sin(aim) * rate
      } else if (u.time > end) {
        u.vx = u.vy = 0
      }
    }
    if (u.rootTime) {
      u.vx = u.vy = u.pushX = u.pushY = 0
    }
    const dx = (u.vx + u.pushX) * STEP * scale
    const dy = (u.vy + u.pushY) * STEP * scale
    u.pushX *= .88
    u.pushY *= .88
    const prevX = u.x, prevY = u.y
    const steps = Math.ceil(Math.hypot(dx, dy) / (4 * scale))
    for (let i = 0; i < steps; i++) {
      if (this.open(u.x + dx / steps, u.y)) u.x += dx / steps
      if (this.open(u.x, u.y + dy / steps)) u.y += dy / steps
    }
    if (u.lock <= 0) {
      setState(u, Math.hypot(u.x - prevX, u.y - prevY) > (u.state === 'walk' ? .045 : .13) * scale ? 'walk' : 'idle')
    }
  }

  private launch(source: Unit, target: Unit, delay: number, move: MoveIndex, bolt: boolean, power: number, origin?: Unit, signature?:Special) {
    target.reserved += power * .8
    this.impacts.push({ source, target, power, move, bolt, delay, origin, signature })
    this.emit({ kind: bolt ? 'bolt' : 'attack', source, target, origin, move,
      special: !!signature||!!move, amount: 0, duration: delay, critical: false })
  }

  private impact(hit: Impact) {
    const { source, target, power, move, origin } = hit
    target.reserved -= power * .8
    if (!target.mon.hp || (!source.mon.hp && !hit.bolt)) return
    const id = source.mon.id
    const damage = this.damage(hit, target, power)
    if(hit.signature){
      if(damage&&hit.signature.level===20)target.markTime=Math.max(target.markTime,3)
      if(!origin&&hit.signature.level===40)this.restore(source,source,source.maxHP*.08,move)
      return
    }
    if (id === 8 && move === 2 && damage) {
      const weak = this.supportTarget(source, false)
      this.restore(source, weak, weak.attributes.hp * .04, move)
    }
    if (!move || origin) return
    if (id === 9) {
      if (move === 1 && damage) target.rootTime = Math.max(1, target.rootTime)
      if (move === 2) {
        for (const ally of this.units) {
          if (ally.side === source.side && ally.mon.hp && dist(ally, source) < 125 * this.scale)
            this.restore(source, ally, ally.maxHP * .08, move)
        }
      }
      return
    }
    if (id === 10) {
      if (move === 1 && damage) {
        target.markTime = Math.max(target.markTime, 3)
        source.pushX -= Math.cos(source.angle) * 235
        source.pushY -= Math.sin(source.angle) * 235
      }
      if (move === 2) for (const foe of this.units) {
        if (foe.side !== target.side || !foe.mon.hp || dist(foe, target) > 104 * this.scale) continue
        if ((foe !== target || foe.markTime) && clearLine(target, foe, this.open))
          this.launch(source, foe, .25, move, false, power * (foe.markTime ? .72 : .46), target)
      }
      return
    }
    if (id === 6) {
      if (move === 1 && !source.rootTime) {
        const angle = source.angle + source.flank * 2.26
        source.pushX += Math.cos(angle) * 339
        source.pushY += Math.sin(angle) * 339
      } else if (move === 2) {
        const nearby = this.units.filter(a => a.side === target.side && a !== target && a.mon.hp &&
          dist(target, a) <= 121 * this.scale && clearLine(target, a, this.open))
        nearby.sort((a,b) => dist(a, target) - dist(b, target))
        for (const foe of nearby.slice(0, 2)) this.launch(source, foe, .18, move, false, power * .65, target)
      }
      return
    }
    if (id === 7) {
      if (move === 2) for (const ally of this.units) {
        if (ally.side !== source.side || !ally.mon.hp || ally.guardTime >= 2 || dist(ally, source) > coralReach * this.scale) continue
        ally.guardTime = 2
        this.emit({ kind: 'buff', source, target: ally, duration: 2, move, special: true, critical: false, amount: 0 })
      }
      return
    }
    if (id === 8) {
      if (move === 1) {
        for (const ally of this.units) {
          if (ally.side === source.side && ally.mon.hp) ally.rootTime = ally.markTime = 0
        }
        source.pushX -= Math.cos(source.angle) * 220
        source.pushY -= Math.sin(source.angle) * 220
      }
      return
    }
    if (id === 1) {
      if (move === 1) {
        const weak = this.supportTarget(source, false)
        this.restore(source, weak, weak.attributes.hp * .12, move)
      } else if (damage) target.rootTime = 1.5
      return
    }
    if (id === 4) {
      if (move === 1) this.restore(source, source, damage * .55, move)
      else if (damage) target.markTime = 4
      return
    }
    if (id === 5 && move === 2) {
      const ward = this.supportTarget(source, true)
      ward.guardTime = 3
      this.emit({ kind: 'buff', source, target: ward, duration: 3, move, special: true, critical: false, amount: 0 })
      return
    }
    if (id === 0 && move === 2 && !source.rootTime) {
      source.pushX -= Math.cos(source.angle) * 255
      source.pushY -= Math.sin(source.angle) * 255
    }
    if (rushes(id, move)) return
    let next: Unit | undefined
    for (const foe of this.units) {
      if (foe.side !== target.side || !foe.mon.hp || foe === target) continue
      const d = dist(foe, target) / this.scale
      if (id === 2 && move === 1) {
        if (d < 175 && (!next || dist(next, target) > d * this.scale)) next = foe
      } else if (id === 0) {
        const facing = Math.cos(source.angle - bearing(source, foe))
        if (dist(source, foe) <= 144 * this.scale && facing > .4) this.damage(hit, foe, power * .75)
      } else if (d < (id === 2 ? 145 : 115)) {
        this.damage(hit, foe, power * .64)
      }
    }
    if (next) this.launch(source, next, .25, move, false, power * .72, target)
  }

  private damage(hit: Impact, target: Unit, power: number) {
    const { source, move, bolt } = hit
    const a = bearing(hit.origin ?? source, target)
    const event = { source, target, origin: hit.origin, bolt, move, special: !!move, duration: .25 }
    if (!bolt && !target.rootTime && this.random() * 100 < target.attributes.dodge) {
      target.pushX += Math.sin(a) * 235 * target.flank
      target.pushY -= Math.cos(a) * 235 * target.flank
      this.emit({ ...event, kind: 'dodge', amount: 0, critical: false })
      return 0
    }
    const critical = !bolt && this.random() * 100 < source.attributes.critical
    if (!hit.signature&&source.mon.id === 7 && move === 1) {
      // Break guard only on contact. The pull uses the normal collision
      // solver and eases off before the two creatures overlap.
      target.guardTime = 0
      const pull = Math.min(720, Math.max(0, dist(source, target) / this.scale - 52) * 7.2)
      target.pushX = -Math.cos(a) * pull
      target.pushY = -Math.sin(a) * pull
    } else if (!hit.signature&&source.mon.id === 2 && move === 2) {
      const center = target === hit.target ? source : hit.target
      const angle = bearing(target, center)
      const pull = target === hit.target ? 140 : Math.min(520, dist(target, center) / this.scale * 5)
      target.pushX = Math.cos(angle) * pull
      target.pushY = Math.sin(angle) * pull
    } else {
      const force = bolt ? 165 : move === 1 && source.mon.id === 3 ? 340 : move ? 125 : 65
      target.pushX += Math.cos(a) * force
      target.pushY += Math.sin(a) * force
    }
    const exposed = target.markTime ? 1.2 : 1
    const protection = target.guardTime ? .55 : 1
    const raw = power * (critical ? 1.5 : 1) * (bolt ? 1 : .93 + this.random() * .14)
    const b=this.keeper
    let multiplier=1
    if(b){
      if(source.side)multiplier=b.damageTaken
      else {
        multiplier=b.damage
        if(source.guardTime>0)multiplier*=1+b.retaliation
        if(health(target)<.35)multiplier*=1+b.execute
      }
    }
    const reduced = raw * exposed * protection * multiplier * 100 / (100 + target.attributes.defense)
    // The party holds back its finishing blow on the one designated recruit.
    const limit=target.mon.hp-(target===this.linkTarget?1:0)
    if(limit<=0)return 0
    const amount = Math.min(limit, Math.max(1, Math.round(reduced)))
    target.mon.hp -= amount
    // A boss answers the first heavy burst with a short ward and gets
    // one more opportunity to use its signature techniques before a Link.
    if(target.boss&&!target.secondWind&&target.mon.hp&&health(target)<=.6){
      target.secondWind=true
      target.guardTime=Math.max(target.guardTime,2.4)
      target.cooldowns[1]=target.cooldowns[2]=0
      target.nextThink=0
      this.emit({...event,kind:'buff',critical:false,move:2,amount:0,duration:2.4})
    }
    if(!target.side&&b?.lowHealthGuard&&!target.lastStand&&target.mon.hp&&health(target)<=.35){
      target.lastStand=true
      target.guardTime=Math.max(target.guardTime,b.lowHealthGuard)
      this.emit({...event,kind:'buff',critical:false,move:2,amount:0,duration:b.lowHealthGuard})
    }
    if (target.lock <= 0 || target.mon.hp === 0) {
      setState(target, 'hit')
      target.angle = bearing(target, source)
      target.lock = .16
    }
    this.emit({ ...event, kind: 'damage', amount, critical })
    if (!target.mon.hp) this.emit({ ...event, kind: 'ko', amount: 0, critical: false })
    return amount
  }
}
