import type {KeeperBonuses} from './progression'
/** A save contains only this data. Battle positions and temporary effects never persist. */
export type Mon = {
  id: number; level: number; xp: number; hp: number; crowned?: boolean
  baseLevel?: number; path?: Path; skin?: number
}
export type Path = 'Sun' | 'Moon'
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
    name: 'Rillhart', evolution: 'Crownstride', type: 'Nature', move: 'Crown Rush',
    description: 'A swift copper stag from the southern meadows. Charges across the battlefield to drive enemies away from wounded allies.',
    base: { hp: 123, attack: 17, speed: 122, critical: 10, dodge: 8, defense: 19 },
    reach: 73, strafe: .28, power: 1.47,
  },
  {
    name: 'Lumenray', evolution: 'Veilfin', type: 'Spirit', move: 'Prism Wake',
    description: 'A floating ray from the reed beds. Its luminous streamers follow the currents of the evening air.',
    base: { hp: 99, attack: 17, speed: 106, critical: 12, dodge: 11, defense: 15 },
    reach: 148, strafe: .59, power: 1.28,
  },
  {
    name: 'Kilnox', evolution: 'Caldrake', type: 'Fire', move: 'Furnace Rush',
    description: 'Breaks enemy guards with a charge, then stamps down to trap a pack in cooling lava.',
    base: { hp: 130, attack: 18, speed: 86, critical: 8, dodge: 4, defense: 29 },
    reach: 74, strafe: .16, power: 1.48,
  },
  {
    name: 'Flitash', evolution: 'Solphoenix', type: 'Air', move: 'Sirocco',
    description: 'Scatters burning feathers from the air and gathers heat from a diving strike to mend a friend.',
    base: { hp: 96, attack: 16, speed: 125, critical: 11, dodge: 11, defense: 12 },
    reach: 146, strafe: .56, power: 1.22,
  },
  {
    name: 'Glasscoil', evolution: 'Prismwyrm', type: 'Spirit', move: 'Vitreous Bind',
    description: 'Catches a foe in a ring of volcanic glass, then shatters the ring in a burst of light.',
    base: { hp: 103, attack: 18, speed: 104, critical: 14, dodge: 9, defense: 15 },
    reach: 139, strafe: .38, power: 1.04,
  },
  {
    name: 'Brinicle', evolution: 'Venturion', type: 'Tide', move: 'Steam Surge',
    description: 'Vents pressurized steam to clear space, then washes marks and wounds from nearby allies.',
    base: { hp: 124, attack: 15, speed: 81, critical: 6, dodge: 5, defense: 35 },
    reach: 75, strafe: .13, power: 1.31,
  },
  {
    name: 'Sootling', evolution: 'Pyroclast', type: 'Earth', move: 'Cinder Roll',
    description: 'Rolls into danger under an amber shell. Its scales scatter in a fan as it uncurls.',
    base: { hp: 111, attack: 16, speed: 108, critical: 9, dodge: 6, defense: 24 },
    reach: 69, strafe: .32, power: 1.27,
  },
  {
    name: 'Forgeheart', evolution: 'Crucible', type: 'Fire', move: 'Twin Pistons',
    description: 'A furnace held aloft by its own heat. Its brass fists strike in sequence before the core vents a jet of flame.',
    base: { hp: 117, attack: 18, speed: 89, critical: 9, dodge: 6, defense: 26 },
    reach: 94, strafe: .27, power: .79,
  },
  {
    name: 'Ashveil', evolution: 'Cinerune', type: 'Spirit', move: 'Smother',
    description: 'A mask drifting in robes of cold ash. It steals protective wards and trades its stolen power to mend an ally.',
    base: { hp: 101, attack: 16, speed: 109, critical: 9, dodge: 12, defense: 15 },
    reach: 146, strafe: .44, power: 1.15,
  },
  {
    name: 'Mosshelm', evolution: 'Oakwarden', type: 'Nature', move: 'Heartwood Stamp',
    description: 'An ancient suit of hollow bark that awakens when a sapling is threatened. Roots hold attackers as its canopy shelters a friend.',
    base: { hp: 135, attack: 16, speed: 76, critical: 6, dodge: 3, defense: 36 },
    reach: 80, strafe: .17, power: 1.22,
  },
  {
    name: 'Bellume', evolution: 'Chorus', type: 'Celestial', move: 'Resonance',
    description: 'Porcelain chimes with ribbons of starlight. Their harmonies echo between enemies and hasten an ally’s next technique.',
    base: { hp: 104, attack: 15, speed: 103, critical: 10, dodge: 10, defense: 17 },
    reach: 150, strafe: .36, power: 1.17,
  },
  {
    name: 'Voltgear', evolution: 'Dynarch', type: 'Lightning', move: 'Flywheel',
    description: 'An ancient flywheel balanced on a golden arc. It gathers foes into a magnetic field and rolls through the gap.',
    base: { hp: 99, attack: 17, speed: 126, critical: 13, dodge: 10, defense: 14 },
    reach: 83, strafe: .59, power: 1.37,
  },
  {
    name: 'Tideglass', evolution: 'Mirrortide', type: 'Tide', move: 'Breakwater',
    description: 'Sea glass and coral cast in a giant’s shape. It saves incoming force in crystal facets and releases it in a heavy blow.',
    base: { hp: 129, attack: 17, speed: 79, critical: 7, dodge: 4, defense: 32 },
    reach: 77, strafe: .16, power: 1.29,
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
  kit(11, 'Horn Hook', 'Flicks a glowing horn up beneath a foe.',
    'Charges forward, smashing through guard on contact.', 159, 5.2,
    { name: 'Lava Lock', description: 'Cracks the ground under a group, rooting each foe hit for 0.8 seconds.',
      cooldown: 7.3, reach: 94, power: 1.12 }),
  kit(12, 'Torch Quill', 'Sends a glowing flight feather spinning toward a foe.',
    'Flares its wings and scorches foes in a wide arc.', 149, 5.6,
    { name: 'Sunfall', description: 'Dives and swoops back. A hit restores 14% HP to the weakest ally.',
      cooldown: 7.2, reach: 177, power: 1.23 }),
  kit(13, 'Glass Fang', 'Fires twin slivers of volcanic glass.',
    'Pins a foe for one second and marks it for 3 seconds.', 155, 6.4,
    { name: 'Prism Fracture', description: 'Shatters light into shards. A marked target takes 35% extra damage and loses its mark.',
      cooldown: 6, reach: 166, power: 1.32 }),
  kit(14, 'Salt Snap', 'Strikes with a salt-crusted claw.',
    'Erupts beneath a cluster of enemies, pushing them apart.', 134, 5.4,
    { name: 'Thermal Spring', description: 'Hits a foe and clears nearby allies’ marks. Each ally in range recovers 8% HP.',
      cooldown: 8, reach: 116, power: 1 }),
  kit(15, 'Scoria Slash', 'Rakes a foe with the edge of its scales.',
    'Rolls up and charges. Its shell blocks 45% of incoming damage for 2.5 seconds.', 152, 6,
    { name: 'Amber Fan', description: 'Flings amber scales at up to three foes in a cone. Secondary targets take 60% damage.',
      cooldown: 6.6, reach: 126, power: 1.23 }),
  kit(16, 'Brass Jab', 'Fires one heated gauntlet at a foe.',
    'Launches a pair of punches a quarter second apart. Each can crit or miss.', 142, 5,
    { name: 'Sun Kiln', description: 'Sears a foe for heavy damage. Ignores guard.',
      cooldown: 7, reach: 166, power: 1.54 }),
  kit(17, 'Soot Stitch', 'Flicks a thread of ash from a sleeve.',
    'Steals up to 3 seconds of guard from a foe. Unguarded foes are marked for 2 seconds.', 153, 5.8,
    { name: 'Ashen Pact', description: 'Heals the weakest ally for 9% HP on hit. Spending its own guard doubles the heal.',
      cooldown: 7.3, reach: 160, power: 1.15 }),
  kit(18, 'Bough Cut', 'Sweeps a heavy branch across the target.',
    'Roots the target for 1.6 seconds and heals Mosshelm for 35% of damage dealt.', 114, 5.5,
    { name: 'Timber Oath', description: 'Deals damage and guards a threatened ally for 2 seconds. Clears roots and marks from that ally.',
      cooldown: 7.1, reach: 138, power: 1.06 }),
  kit(19, 'Bell Tap', 'Sends out a single bright note.',
    'A note echoes to a second foe for 60% damage. Both are marked for 2 seconds.', 163, 6.3,
    { name: 'Evening Hymn', description: 'Restores 8% HP to the weakest ally and cuts both of its ability cooldowns by 2 seconds.',
      cooldown: 7.4, reach: 166, power: 1.03 }),
  kit(20, 'Spark Tooth', 'Discharges an electrified cog.',
    'Surges forward and roots a foe for 0.9 seconds. Hits marked targets 25% harder.', 174, 5.1,
    { name: 'Polarity', description: 'Drags nearby foes toward the target and marks the central foe for 3 seconds.',
      cooldown: 7.2, reach: 137, power: 1.13 }),
  kit(21, 'Reef Rake', 'Rakes an enemy with a coral fist.',
    'Hammers a foe back. A guarded punch deals 35% extra damage.', 109, 4.7,
    { name: 'Refraction', description: 'Strikes and forms a 3 second guard. Shots split toward two more foes when already guarded.',
      cooldown: 7.6, reach: 143, power: 1.12 }),
]
export const movesFor = (id: number) => kits[id]

export const evolved = (m: Mon) => m.level >= 4
export const ascended = (m: Mon) => m.level >= 12
// Existing saves and wild encounters get the same default without mutating
// the stored party or requiring a bulk migration.
export function pathOf(m:Mon):Path|undefined{
  return ascended(m)?m.path==='Moon'?'Moon':'Sun':undefined
}
export const nameOf = (m: Mon) => (m.crowned?'✦ ':'')+(ascended(m)?'✧ ':'')+
  (evolved(m) ? species[m.id].evolution : species[m.id].name)
export const specialAttacks=[
  {level:20,name:'Pierce',description:'Strike one foe and expose it for 3s.',power:1.75,count:1,move:0},
  {level:40,name:'Twin arc',description:'Hit two foes and restore 8% HP.',power:1.6,count:2,move:1},
  {level:60,name:'Starfall',description:'Blast up to three foes at once.',power:2.1,count:3,move:2}
] as const
export type Special=typeof specialAttacks[number]
export const xpNeeded = (m: Mon) => 80 + 10 * m.level

/** Percentages are in points (e.g. critical = 10 means 10%). */
export function stats(m: Mon, legacy=false): Stats {
  const b = species[m.id].base
  const n = m.level - 1
  const form = evolved(m) ? 1 : 0
  const path = pathOf(m)
  return {
    hp: Math.round((legacy?1:2.2) * b.hp * (1 + n * .12 + form * .18 + (path ? .18 : 0))),
    attack: Math.round(b.attack * (1 + n * .135 + form * .2) * (m.crowned?1.05:1) * (path==='Sun'?1.08:1)),
    speed: b.speed + Math.min(n, 20) + form * 6 + (path?4:0),
    critical: b.critical + Math.min(Math.floor(n / 2), 10) + form * 2 + (path==='Sun'?4:0),
    dodge: b.dodge + Math.min(Math.floor(n / 3), 8) + form + (path==='Moon'?4:0),
    defense: Math.round(b.defense * (1 + n * .06 + form * .13) * (path==='Moon'?1.12:1)),
  }
}

export function makeMon(id: number, level = 1): Mon {
  const m = { id, level, xp: 0, hp: 0 }
  m.hp = stats(m).hp
  return m
}

// Sum of 90, 100, … through the previous level. Invert that same
// progression for fusion so transferring a long campaign takes constant time.
export const xpAtLevel = (level:number) => (level-1)*(80+5*level)
export const totalXP = (m:Mon) => xpAtLevel(m.level)+m.xp

export function awardXP(m: Mon, amount: number) {
  const total=totalXP(m)+amount
  if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(total))return
  if(m.xp+amount<xpNeeded(m)){
    m.xp+=amount
    return
  }
  const before=stats(m).hp
  // n = completed levels. XP = 5n² + 85n. Check the boundary as the
  // square root may round up by one ULP on very large valid save values.
  let level=1+Math.floor(Math.sqrt(72.25+total/5)-8.5)
  if(xpAtLevel(level)>total)level--
  else if(xpAtLevel(level+1)<=total)level++
  m.level=level
  m.xp=total-xpAtLevel(level)
  if(m.hp>0)m.hp+=stats(m).hp-before
}

type Point = { x: number; y: number }
export type Spawn = Point & {
  mon: Mon, boss?:string, celestial?:{vitality:number,power:number}
  // Identity and pose of a creature already walking in the field.
  field?: Point & {angle:number,moving:boolean}
  idleTime?:number
  // Optional seconds from battle start to touchdown. Field actors move immediately.
  landAt?:number
  heading?:number
  station?:{forward:number,lateral:number}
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
  pathUsed?: boolean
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
  ((id === 0 || id === 6 || id === 9 || id === 11 || id === 15 || id === 20) && move === 1) ||
  ((id === 3 || id === 12) && move === 2)
const coralReach = 126
const springReach = 116
// Use the same cone when rating a target and resolving an attack.
const inFan = (u: Unit, aim: number, enemy: Unit, scale: number) =>
  dist(u, enemy) <= movesFor(u.mon.id)[u.mon.id === 12 ? 1 : 2].reach * scale &&
  Math.cos(aim - bearing(u, enemy)) >= (u.mon.id === 12 ? .42 : .61)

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
  private elapsed = 0
  private priority?: Fighter
  private keeper?: KeeperBonuses

  prepareKeeper(b: KeeperBonuses, target: Fighter){
    this.keeper=b
    this.focus(target)
    target.markTime=b.openingMark
    for(const ally of this.units){
      if(ally.side)continue
      ally.attributes.speed*=b.speed
      ally.attributes.critical+=b.critical
      ally.attributes.dodge+=b.dodge
      ally.guardTime=b.openingGuard
    }
  }

  focus(foe?: Fighter) {
    this.priority = foe
    for (const u of this.units) if (!u.side) u.nextThink = 0
  }

  private heading:number
  private facingX=1
  private facingY=0
  private readonly ranks=[0,1].map(()=>({count:0,x:0,y:0,forward:0,lateral:0}))

  // Rebuild a moving frame from living members once per simulation tick.
  // Removing the mean station keeps asymmetric teams from drifting sideways.
  private regroup(){
    const [a,b]=this.ranks
    for(const r of this.ranks)r.count=r.x=r.y=r.forward=r.lateral=0
    for(const u of this.units){
      if(!u.mon.hp||!u.station)continue
      const r=this.ranks[u.side]
      r.count++;r.x+=u.x;r.y+=u.y
      r.forward+=u.station.forward;r.lateral+=u.station.lateral
    }
    for(const r of this.ranks)if(r.count){
      r.x/=r.count;r.y/=r.count
      r.forward/=r.count;r.lateral/=r.count
    }
    // Hold the opening axis during deployment and close intermingled
    // combat. A lone flanker crossing the line shouldn't flip both teams.
    if(this.elapsed>1.3&&a.count&&b.count&&dist(a,b)>82*this.scale){
      const turn=bearing(a,b)-this.heading
      this.heading+=Math.max(-.72,Math.min(.72,Math.atan2(Math.sin(turn),Math.cos(turn))))*STEP
    }
    this.facingX=Math.cos(this.heading);this.facingY=Math.sin(this.heading)
  }

  constructor(
    allies: Spawn[], enemies: Spawn[], walkable: Walkable,
    onEvent: (e: CombatEvent) => void = () => {}, scale = 1, random: () => number = Math.random, heading=0,
  ) {
    this.heading=heading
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
      u.maxHP=u.attributes.hp=u.mon.hp=Math.round(u.maxHP*(u.celestial?.vitality??(u.boss==='Vesper'?2.8:2.25)))
      u.attributes.attack*=u.celestial?.power??1.22
      u.attributes.speed*=1.12
    }
    // Keep an outnumbered pack on the field long enough to use abilities.
    // Celestial guardians already have their own party-size curve.
    const extra=Math.max(0,allies.length-enemies.length)
    if(extra)for(const u of this.units)if(u.side&&u.field){
      const ratio=u.mon.hp/u.maxHP
      u.maxHP=u.attributes.hp=Math.round(u.maxHP*(1+extra*.27))
      u.mon.hp=Math.round(u.maxHP*ratio)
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
    // Includes external removals from the field.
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
      this.elapsed += STEP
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
      this.regroup()
      for (const u of this.units) {
        u.previousX = u.x
        u.previousY = u.y
        if (u.mon.hp > 0) this.act(u)
      }
    }
  }

  // The pet has already completed its windup and projectile flight. Reuse
  // normal hit, guard, knockout handling on contact.
  petStrike(target:Fighter,factor:number){
    if(this.result||!Number.isFinite(factor)||factor<=0)return 0
    const source=this.units.find(u=>!u.side&&u.mon.hp)
    const foe=this.units.find(u=>u===target&&u.side&&u.mon.hp)
    if(!source||!foe)return 0
    const power=source.attributes.attack*factor
    return this.damage({source,target:foe,move:0,delay:0,bolt:false,power},foe,power)
  }

  spellCooldown(spell:string,base:number){
    const reduction=spell==='bolt'?this.keeper?.boltHaste:spell==='heal'?this.keeper?.healHaste:0
    return base-(reduction??0)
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
      if(this.keeper?.echo)this.launch(source,foe,.62,0,true,power*this.keeper.echo)
      if(this.keeper?.overcharge){
        const second=this.units.filter(u=>u.side&&u!==foe&&u.mon.hp).sort((a,b)=>dist(foe,a)-dist(foe,b))[0]
        if(second)this.launch(source,second,.42,0,true,power*this.keeper.overcharge)
      }
      return true
    }
    if (spell === 'buff') {
      if (this.buffTime > 0) return false
      this.buffTime = 6+(this.keeper?.rallyTime??0)
      for (const ally of team) {
        if(this.keeper?.resetSkills)ally.cooldowns[1]=ally.cooldowns[2]=0
        if(this.keeper?.rallyGuard)ally.guardTime=Math.max(ally.guardTime,this.keeper.rallyGuard)
        if(this.keeper?.renewal)this.restore(source,ally,ally.maxHP*this.keeper.renewal)
        this.emit({ kind: 'buff', source, target: ally, amount: 0, duration: this.buffTime, move: 0, special: false, critical: false })
      }
      return true
    }
    if (!team.some(u => health(u) < 1)) return false
    for (const ally of team){
      if(this.keeper?.cleanse)ally.rootTime=ally.markTime=0
      if(this.keeper?.healGuard)ally.guardTime=Math.max(ally.guardTime,this.keeper.healGuard)
      this.restore(source, ally, ally.attributes.hp * .35)
    }
    return true
  }

  private restore(source: Unit, target: Unit, hp: number, move: MoveIndex = 0) {
    const amount = Math.min(target.attributes.hp - target.mon.hp, Math.round(hp*(target.side?1:this.keeper?.healing??1)*Math.max(0,1-Math.max(0,this.elapsed-24)/18)))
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
      case 11:
        if (move === 1) return foe.guardTime ? 81 : d > 90 || danger ? 34 : 6
        return clustered ? 43 : danger || d < 82 ? 26 : -4
      case 12:
        if (move === 1) return clustered ? 43 : d < 105 ? 18 : -2
        return health(this.supportTarget(u, false)) < .83 ? 58 : d > 140 ? 19 : -5
      case 13:
        if (move === 1) return foe.markTime ? -8 : danger || d < 93 ? 50 : 26
        return foe.markTime > moveTimings[2].impact ? 53 : health(foe) < .57 ? 20 : -3
      case 14: {
        if (move === 1) return clustered ? 39 : danger || d > 100 ? 31 : 7
        let need = 0
        for (const ally of this.units) {
          if (ally.side !== u.side || !ally.mon.hp || dist(ally, u) > springReach * this.scale) continue
          if (ally.markTime > moveTimings[2].impact) need += 2
          if (health(ally) < .88) need++
        }
        return need ? 30 + 15 * need : -7
      }
      case 15:
        if (move === 1) return !u.guardTime && (u.reserved > 0 || health(u) < .6) ? 58 : d > 88 ? 32 : 7
        return clustered ? 20 + 15 * neighbors : d < 92 ? 18 : -3
      case 16:
        if(move===1)return foe.guardTime?-6:d<100?36:14
        return foe.guardTime?73:d>115?41:7
      case 17:
        if(move===1)return foe.guardTime?86:foe.markTime?-8:22
        return health(this.supportTarget(u,false))<.88?(u.guardTime?76:40):3
      case 18:{
        if(move===1)return foe.rootTime?-8:danger||d<97?36:12
        const ward=this.supportTarget(u,true)
        return ward.rootTime||ward.markTime?65:health(ward)<.74||ward.reserved?48:4
      }
      case 19:
        if(move===1)return clustered?42:foe.markTime?-3:20
        return health(this.supportTarget(u,false))<.85?57:8
      case 20:
        if(move===1)return foe.markTime?62:d>90?36:7
        return clustered?52:!foe.markTime?20:5
      case 21:
        if(move===1)return u.guardTime?64:danger?24:12
        return !u.guardTime||clustered?41:6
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
      if (foe.guardTime) {
        const breaker=[7,11,17].includes(u.mon.id)?1:u.mon.id===16?2:0
        if(!breaker||u.cooldowns[breaker]>u.cooldowns[0])score-=42
      }
      if (u.mon.id === 6 && species[foe.mon.id].reach > 110 && foe.target !== u) score += 21
      if (foe.markTime) score += 48
      if (foe.rootTime) score += 16
      if (!clearLine(u, foe, this.open)) score -= 140
      if (foe.target && foe.target !== u && foe.target.mon.hp && health(foe.target) < .55) {
        score += [5,7,11,14,18,21].includes(u.mon.id) ? 105 : 27
      }
      let neighbors = 0
      for (const enemy of this.units) {
        if (enemy === foe || enemy.side !== foe.side || !enemy.mon.hp) continue
        if (u.mon.id === 0) {
          const facing = Math.cos(bearing(u, foe) - bearing(u, enemy))
          if (dist(u, enemy) < 144 * this.scale && facing > .4) neighbors++
        } else if (u.mon.id === 12 || u.mon.id === 15) {
          if (inFan(u, bearing(u, foe), enemy, this.scale) && clearLine(u, enemy, this.open)) neighbors++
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
    if (move&&!u.signature) u.cooldowns[move] = kit[move].cooldown/(u.side?1:1+(this.keeper?.skillHaste??0))
    u.flank *= -1
    setState(u, 'attack')
    if (direct && !u.rootTime) {
      if (!u.signature&&rushes(id, move)) {
        u.rush = { target: foe, start: { x: u.x, y: u.y },
          launch: id === 0 || id === 11 ? .16 : id === 6 ? .24 : .28, landing: timing.impact - .03 }
      } else {
        const surge = species[id].reach < 86 && !move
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
    if(id===21&&move===2&&u.guardTime){
      const inReach=this.units.filter(f=>f.side!==u.side&&f!==foe&&f.mon.hp&&
        dist(u,f)<=kit[2].reach*this.scale&&clearLine(u,f,this.open))
      inReach.sort((a,b)=>dist(u,a)-dist(u,b))
      for(const f of inReach.slice(0,2))this.launch(u,f,timing.impact,move,false,power*.6,u)
    }
    if (id === 15 && move === 2) {
      // Reserve each shard independently, one for each of the nearest foes.
      const fan = this.units.filter(enemy => enemy.side !== u.side && enemy.mon.hp && enemy !== foe &&
        inFan(u, u.angle, enemy, this.scale) && clearLine(u, enemy, this.open))
      fan.sort((a,b) => dist(a,u) - dist(b,u))
      for (const enemy of fan.slice(0,2)) this.launch(u, enemy, timing.impact, move, false, power * .6, u)
    }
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
    if (u.landAt && this.elapsed + 1e-10 < u.landAt) return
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
    if (direct || u.blocked > (this.elapsed>20?1.5:3)) {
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
      // Bias free movement, never a committed attack or a terrain detour.
      // Lateral spacing matters more than depth while closing into reach.
      const rank=this.ranks[u.side]
      if(u.station&&rank.count>1&&!waypoint){
        const sign=u.side?-1:1
        const dx=(rank.x-u.x)/scale,dy=(rank.y-u.y)/scale
        const depth=dx*this.facingX+dy*this.facingY+sign*(u.station.forward-rank.forward)*56
        const width=dy*this.facingX-dx*this.facingY+sign*(u.station.lateral-rank.lateral)*70
        const length=Math.hypot(depth,width)
        if(length>12){
          const strength=Math.min(.52,(length-12)/90)/length
          const push=depth*strength*(d>reach?.33:.78),slide=width*strength
          const x=push*this.facingX-slide*this.facingY,y=push*this.facingY+slide*this.facingX
          if(this.open(u.x+x*24*scale,u.y+y*24*scale)){
            vx+=x;vy+=y
          }
        }
      }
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
          : caster === 11 && hit.move === 2 ? 99 : caster === 14 && hit.move === 1 ? 108
          : caster === 2 && hit.move === 2 ? 145 : caster === 20 && hit.move === 2 ? 121 : 0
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
      const back = (id === 3 || id === 12) && u.time >= .65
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
    if(id===19&&move===1&&damage)target.markTime=Math.max(target.markTime,2)
    if (!move || origin) return
    if(id===16){
      if(move===1&&target.mon.hp)this.launch(source,target,.25,move,false,power,source)
      return
    }
    if(id===17){
      if(move===1&&damage){
        const ward=Math.min(3,target.guardTime)
        if(ward){
          target.guardTime-=ward
          source.guardTime=Math.max(source.guardTime,ward)
        }else target.markTime=Math.max(target.markTime,2)
      }else if(move===2&&damage){
        const ally=this.supportTarget(source,false)
        if(health(ally)<1){
          this.restore(source,ally,ally.maxHP*(source.guardTime?.18:.09),move)
          source.guardTime=0
        }
      }
      return
    }
    if(id===18){
      if(move===1&&damage){
        target.rootTime=Math.max(target.rootTime,1.6)
        this.restore(source,source,damage*.35,move)
      }else if(move===2){
        const ward=this.supportTarget(source,true)
        ward.rootTime=ward.markTime=0
        ward.guardTime=Math.max(ward.guardTime,2)
        this.emit({kind:'buff',source,target:ward,duration:2,move,special:true,critical:false,amount:0})
      }
      return
    }
    if(id===19){
      if(move===1){
        const next=this.units.filter(a=>a.side===target.side&&a!==target&&a.mon.hp&&
          dist(a,target)<=121*this.scale&&clearLine(target,a,this.open))
          .sort((a,b)=>dist(target,a)-dist(target,b))[0]
        if(next)this.launch(source,next,.25,move,false,power*.6,target)
      }else{
        const ally=this.supportTarget(source,false)
        for(const key of [1,2] as const)ally.cooldowns[key]=Math.max(0,ally.cooldowns[key]-2)
        this.restore(source,ally,ally.maxHP*.08,move)
      }
      return
    }
    if(id===20){
      if(move===1&&damage)target.rootTime=Math.max(target.rootTime,.9)
      if(move===2){
        if(damage)target.markTime=Math.max(target.markTime,3)
        for(const foe of this.units){
          if(foe.side!==target.side||!foe.mon.hp||foe===target||dist(foe,target)>121*this.scale)continue
          if(!clearLine(foe,target,this.open))continue
          const a=bearing(foe,target),f=Math.max(0,dist(foe,target)-30*this.scale)*7/this.scale
          foe.pushX+=Math.cos(a)*f;foe.pushY+=Math.sin(a)*f
        }
      }
      return
    }
    if(id===21){
      if(move===2){
        source.guardTime=Math.max(3,source.guardTime)
        this.emit({kind:'buff',source,target:source,duration:3,move,special:true,critical:false,amount:0})
      }
      return
    }
    if (id === 11 || id === 14) {
      if ((id === 11 && move === 2) || (id === 14 && move === 1)) {
        const radius = (id === 11 ? 99 : 108) * this.scale
        if (id === 11 && damage) target.rootTime = Math.max(.8, target.rootTime)
        for (const foe of this.units) {
          if (foe.side !== target.side || !foe.mon.hp || foe === target || dist(foe,target) > radius) continue
          if (!clearLine(target, foe, this.open)) continue
          const dealt = this.damage(hit, foe, power * .58)
          if (id === 11 && dealt) foe.rootTime = Math.max(.8, foe.rootTime)
        }
      } else if (id === 14) {
        for (const ally of this.units) {
          if (ally.side !== source.side || !ally.mon.hp || dist(ally,source) > springReach * this.scale) continue
          ally.markTime = 0
          this.restore(source, ally, ally.maxHP * .08, move)
        }
      }
      return
    }
    if (id === 12) {
      if (move === 1) {
        for (const foe of this.units) {
          if (foe.side !== target.side || !foe.mon.hp || foe === target) continue
          if (inFan(source, source.angle, foe, this.scale) && clearLine(source, foe, this.open))
            this.damage(hit, foe, power * .55)
        }
      } else if (damage) {
        const ally = this.supportTarget(source, false)
        this.restore(source, ally, ally.maxHP * .14, move)
      }
      return
    }
    if (id === 13) {
      if (damage && move === 1) {
        target.rootTime = Math.max(1, target.rootTime)
        target.markTime = Math.max(3, target.markTime)
      }
      return
    }
    if (id === 15) {
      if (move === 1 && source.guardTime < 2.5) {
        source.guardTime = 2.5
        this.emit({kind:'buff',source,target:source,duration:2.5,move,special:true,critical:false,amount:0})
      }
      return
    }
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
    const passives=source.side?undefined:this.keeper
    if (!bolt && !target.rootTime && this.random() * 100 < target.attributes.dodge) {
      if(!target.side&&this.keeper?.dodgeGuard)target.guardTime=Math.max(target.guardTime,this.keeper.dodgeGuard)
      target.pushX += Math.sin(a) * 235 * target.flank
      target.pushY -= Math.cos(a) * 235 * target.flank
      this.emit({ ...event, kind: 'dodge', amount: 0, critical: false })
      return 0
    }
    const critical = !bolt && this.random() * 100 < source.attributes.critical
    if (!hit.signature && source.mon.id === 11 && move === 1) target.guardTime = 0
    if (!hit.signature && source.mon.id === 13 && move === 2 && target.markTime) power *= 1.35
    if (!hit.signature && source.mon.id === 14 && move === 1) {
      const out = target === hit.target ? a : bearing(hit.target, target)
      target.pushX += Math.cos(out) * 295
      target.pushY += Math.sin(out) * 295
    } else if (!hit.signature&&source.mon.id === 7 && move === 1) {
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
    if(bolt&&passives?.shatter)target.guardTime=0
    const exposed = target.markTime ? 1.2 : 1
    const native=!hit.signature&&!bolt
    const protection = target.guardTime&&!(native&&source.mon.id===16&&move===2) ? .55 : 1
    if(native&&move===1&&source.mon.id===20&&target.markTime)power*=1.25
    if(native&&move===1&&source.mon.id===21){
      if(source.guardTime)power*=1.35
      target.pushX+=Math.cos(a)*190;target.pushY+=Math.sin(a)*190
    }
    const raw = power * (critical ? 1.5+(passives?.critPower??0) : 1) * (bolt ? 1 : .93 + this.random() * .14)
    const b=this.keeper
    let multiplier=1
    if(b){
      if(source.side)multiplier=b.damageTaken
      else {
        multiplier=b.damage
        if(!bolt)multiplier*=1+(move?b.ability:b.basic)
        if(health(source)<.5)multiplier*=1+b.fury
        if(source.guardTime>0)multiplier*=1+b.retaliation
        if(health(target)<.35)multiplier*=1+b.execute
      }
    }
    const defense=target.attributes.defense*(1-(passives?.pierce??0))
    // Escalate only prolonged fights to break healer and guard stalemates.
    const pressure=1+Math.max(0,this.elapsed-28)*.075
    const reduced = pressure * raw * exposed * protection * multiplier * 100 / (100 + defense)
    const limit=target.mon.hp
    if(limit<=0)return 0
    const amount = Math.min(limit, Math.max(1, Math.round(reduced)))
    target.mon.hp -= amount
    // Fracture consumes the prior mark, not a new one earned on this hit.
    if(native&&source.mon.id===13&&move===2)target.markTime=0
    // First successful ability only. The latch is on the combatant, so a
    // split shot, splash or follow-up cannot pay the same bonus twice.
    if(move&&!source.pathUsed&&ascended(source.mon)){
      source.pathUsed=true
      if(pathOf(source.mon)==='Sun')target.markTime=Math.max(target.markTime,3)
      else{
        const ally=this.supportTarget(source,false)
        this.restore(source,ally,ally.maxHP*.12,move)
      }
    }
    if(passives){
      if(bolt)target.rootTime=Math.max(target.rootTime,passives.boltRoot)
      if(bolt||critical)target.markTime=Math.max(target.markTime,bolt?passives.boltMark:passives.critMark)
      if(!bolt&&passives.drain)this.restore(source,source,amount*passives.drain,move)
    }
    // A boss answers the first heavy burst with a short ward and gets
    // one more opportunity to use its signature techniques before defeat.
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
