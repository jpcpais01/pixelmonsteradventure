/** A save contains only this data. Battle positions and temporary effects never persist. */
export type Mon = { id: number; level: number; xp: number; hp: number }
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
    name: 'Gale', evolution: 'Zephyr', type: 'Air', move: 'Wind Shear',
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
] as const

export const evolved = (m: Mon) => m.level >= 4
export const nameOf = (m: Mon) => evolved(m) ? species[m.id].evolution : species[m.id].name
export const xpNeeded = (m: Mon) => 80 + 10 * m.level

/** Percentages are in points (e.g. critical = 10 means 10%). */
export function stats(m: Mon): Stats {
  const b = species[m.id].base
  const n = m.level - 1
  const form = evolved(m) ? 1 : 0
  return {
    hp: Math.round(b.hp * (1 + n * .12 + form * .18)),
    attack: Math.round(b.attack * (1 + n * .135 + form * .2)),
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
export type Spawn = Point & { mon: Mon }
export type Fighter = Spawn & {
  side: 0 | 1
  angle: number
  state: 'idle' | 'walk' | 'attack' | 'hit'
  time: number
}
export type CombatEvent = {
  kind: 'attack' | 'damage' | 'dodge' | 'heal' | 'buff' | 'bolt' | 'ko'
  source: Fighter
  target: Fighter
  amount: number
  critical: boolean
  duration: number
  special: boolean
}

type Walkable = (x: number, y: number) => boolean
type Unit = Fighter & {
  attributes: Stats
  target?: Unit
  nextThink: number
  nextStrike: number
  strikes: number
  flank: number
  vx: number
  vy: number
  pushX: number
  pushY: number
  waypoint?: Point
  blocked: number
  reserved: number
  lock: number
}
type Impact = {
  source: Unit
  target: Unit
  power: number
  special: boolean
  delay: number
  bolt: boolean
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const bearing = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
const health = (a: Unit) => a.mon.hp / a.attributes.hp
const STEP = 1 / 60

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

  constructor(
    allies: Spawn[], enemies: Spawn[], walkable: Walkable,
    onEvent: (e: CombatEvent) => void = () => {}, scale = 1, random: () => number = Math.random,
  ) {
    this.scale = scale
    this.emit = onEvent
    this.random = random
    const spawn = (side: 0 | 1) => (s: Spawn, i: number): Unit => ({
      ...s, side, attributes: stats(s.mon),
      angle: side ? Math.PI : 0, state: 'idle', time: 0,
      nextThink: 0, nextStrike: .38 + side * .24 + i * .12, strikes: 0,
      flank: (i + side) % 2 ? 1 : -1,
      vx: 0, vy: 0, pushX: 0, pushY: 0, lock: 0, blocked: 0, reserved: 0,
    })
    this.units = [...allies.map(spawn(0)), ...enemies.map(spawn(1))]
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

  private resolve() {
    // Includes external removals such as a successful capture.
    if (!this.units.some(u => !u.side && u.mon.hp > 0)) this.result = 'lose'
    else if (!this.units.some(u => u.side && u.mon.hp > 0)) this.result = 'win'
  }

  /** Fixed tick keeps windups, steering and projectile impacts frame-rate independent. */
  update(dt: number) {
    if (this.result) return
    this.resolve()
    this.remainder += dt
    while (this.remainder + 1e-10 >= STEP && !this.result) {
      this.remainder -= STEP
      this.buffTime = this.buffTime <= STEP + 1e-10 ? 0 : this.buffTime - STEP
      for (let i = 0; i < this.impacts.length;) {
        const hit = this.impacts[i]
        hit.delay -= STEP
        if (hit.delay > 0) { i++; continue }
        this.impacts.splice(i, 1)
        this.impact(hit)
      }
      this.resolve()
      if (this.result) return
      for (const u of this.units) {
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
      this.launch(source, foe, .32, false, true, source.attributes.attack * 1.5)
      return true
    }
    if (spell === 'buff') {
      if (this.buffTime > 0) return false
      this.buffTime = 6
      for (const ally of team) {
        this.emit({ kind: 'buff', source, target: ally, amount: 0, duration: 6, special: false, critical: false })
      }
      return true
    }
    if (!team.some(u => health(u) < 1)) return false
    for (const ally of team) this.restore(source, ally, ally.attributes.hp * .35)
    return true
  }

  private restore(source: Unit, target: Unit, hp: number) {
    const amount = Math.min(target.attributes.hp - target.mon.hp, Math.round(hp))
    if (target.mon.hp <= 0 || amount <= 0) return
    target.mon.hp += amount
    this.emit({ kind: 'heal', source, target, amount, duration: .45, critical: false, special: false })
  }

  // Account for attacks already in flight, finish exposed targets, and peel
  // threats off wounded allies. Hysteresis prevents indecisive target swapping.
  private choose(u: Unit) {
    let best = -Infinity
    let choice: Unit | undefined
    for (const foe of this.units) {
      if (foe.side === u.side || foe.mon.hp <= 0) continue
      const left = foe.mon.hp - foe.reserved
      const d = dist(u, foe)
      let score = -d * .55 / this.scale + (1 - health(foe)) * (u.mon.id === 0 ? 145 : 80)
      if (left <= 0) score -= 190
      else if (left < u.attributes.attack) score += 62
      if (u.target === foe) score += 22
      if (!clearLine(u, foe, this.open)) score -= 140
      if (foe.target && foe.target !== u && health(foe.target) < .55) {
        score += u.mon.id === 5 ? 105 : 27
      }
      if (u.mon.id === 5 || u.mon.id === 3) {
        for (const enemy of this.units) {
          if (enemy !== foe && enemy.side === foe.side && enemy.mon.hp > 0 &&
            dist(foe, enemy) < 102 * this.scale) score += 23
        }
      }
      if (score > best) { choice = foe; best = score }
    }
    return choice
  }

  private act(u: Unit) {
    u.time += STEP
    u.nextStrike -= STEP
    u.lock -= STEP
    u.nextThink -= STEP
    const scale = this.scale
    if (u.nextThink <= 0 || !u.target || !u.target.mon.hp) {
      u.target = this.choose(u)
      u.nextThink = .29 + this.random() * .11
      if (!u.target) return
      u.waypoint = clearLine(u, u.target, this.open)
        ? undefined : detour(u, u.target, this.open, scale)
    }
    const foe = u.target
    const id = u.mon.id
    const theta = bearing(u, foe)
    const d = dist(u, foe) / scale
    const special = u.strikes % 3 === 1
    const reach = id === 0 && special ? 136 : species[id].reach
    const boosted = !u.side && this.buffTime > 0
    const speed = u.attributes.speed * (boosted ? 1.2 : 1)
    const ready = u.lock <= 0 && u.nextStrike <= 0
    const direct = ready && !u.waypoint && d <= reach && clearLine(u, foe, this.open)
    // If separated by impassable terrain, lob an indirect attack. Never
    // teleport through an obstacle, or leave a fight stuck in a dead end.
    u.blocked = ready ? u.blocked + STEP : 0
    if (direct || u.blocked > 3) {
      u.angle = theta
      u.lock = .38
      u.nextStrike = 1.54 * Math.sqrt(100 / speed) * (boosted ? .9 : 1)
      u.strikes++
      u.flank *= -1
      setState(u, 'attack')
      const melee = id === 0 || id === 5
      const surge = melee ? Math.max(0, d - 49) * 7 : 53
      if (direct) {
        u.pushX += Math.cos(theta) * surge
        u.pushY += Math.sin(theta) * surge
      }
      // Ease players into support timing. Wild creatures grow out of the
      // opening damage handicap by the highest-level encounters.
      const wildPower = u.side ? Math.min(1, .79 + .04 * u.mon.level) : 1
      const power = u.attributes.attack * (boosted ? 1.3 : 1) * wildPower *
        (special ? species[id].power : 1)
      this.launch(u, foe, melee ? .22 : .16 + Math.min(.25, d / 590), special, false, power)
    }
    let vx = 0, vy = 0
    if (u.lock <= 0) {
      const waypoint = u.waypoint
      const a = waypoint ? bearing(u, waypoint) : theta
      // Ease toward striking distance as the attack comes off cooldown.
      // Short-range attackers commit to a close pass, while ranged fighters
      // retreat after firing to preserve a buffer against incoming charges.
      const ideal = Math.max(50, reach * .74) + Math.min(1, Math.max(0, u.nextStrike)) * (reach > 100 ? 31 : 15)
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
      const rate = speed * 1.05 / Math.max(1, Math.hypot(vx, vy))
      vx *= rate
      vy *= rate
      u.angle = waypoint || d > reach ? Math.atan2(vy, vx) : theta
    }
    u.vx += (vx - u.vx) * .19
    u.vy += (vy - u.vy) * .19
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
      setState(u, Math.hypot(u.x - prevX, u.y - prevY) > .25 * scale ? 'walk' : 'idle')
    }
  }

  private launch(source: Unit, target: Unit, delay: number, special: boolean, bolt: boolean, power: number) {
    target.reserved += power * .8
    this.impacts.push({ source, target, power, special, bolt, delay })
    this.emit({ kind: bolt ? 'bolt' : 'attack', source, target, special, amount: 0, duration: delay, critical: false })
  }

  private impact(hit: Impact) {
    const { source, target, power, special, bolt } = hit
    target.reserved -= power * .8
    if (!target.mon.hp || (!source.mon.hp && !bolt)) return
    const id = source.mon.id
    const damage = this.damage(hit, target, power)
    if (!special || bolt || !damage) return
    if (id === 1) {
      let weakest = source
      for (const u of this.units) {
        if (u.mon.hp && u.side === source.side && health(u) < health(weakest)) weakest = u
      }
      this.restore(source, weakest, weakest.attributes.hp * .12)
    } else if (id === 4) {
      this.restore(source, source, damage * .55)
    } else if (id === 2 || id === 3 || id === 5) {
      let next: Unit | undefined
      for (const foe of this.units) {
        if (foe.side !== target.side || !foe.mon.hp || foe === target) continue
        const d = dist(foe, target) / this.scale
        if (id === 2) {
          if (d < 175 && (!next || dist(next, target) > d * this.scale)) next = foe
        } else if (d < 109) this.damage(hit, foe, power * .64)
      }
      if (next) this.launch(source, next, .24, false, false, power * .72)
    }
  }

  private damage(hit: Impact, target: Unit, power: number) {
    const { source, special, bolt } = hit
    const a = bearing(source, target)
    const event = { source, target, special, duration: .25 }
    if (!bolt && this.random() * 100 < target.attributes.dodge) {
      target.pushX += Math.sin(a) * 235 * target.flank
      target.pushY -= Math.cos(a) * 235 * target.flank
      this.emit({ ...event, kind: 'dodge', amount: 0, critical: false })
      return 0
    }
    const critical = !bolt && this.random() * 100 < source.attributes.critical
    const force = bolt ? 165 : special && source.mon.id === 3 ? 340 : special ? 145 : 65
    target.pushX += Math.cos(a) * force
    target.pushY += Math.sin(a) * force
    const raw = power * (critical ? 1.5 : 1) * (bolt ? 1 : .93 + this.random() * .14)
    const amount = Math.min(target.mon.hp, Math.max(1, Math.round(raw * 100 / (100 + target.attributes.defense))))
    target.mon.hp -= amount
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
