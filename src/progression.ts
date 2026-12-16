export const jobs = ['Warrior', 'Mage', 'Archer'] as const

export type Character = {
  name: string
  job: 0 | 1 | 2
  hair: number
  skin: number
  style: number
}

export function defaultCharacter(): Character {
  return { name: 'Rowan', job: 0, hair: 0, skin: 0, style: 0 }
}

export function loadCharacter(value:unknown):Character {
  const c=defaultCharacter()
  if(!value||typeof value!=='object')return c
  const saved=value as Partial<Character>
  const choice=(v:unknown,n:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<n?v:0
  if(typeof saved.name==='string')c.name=saved.name.replace(/[<>&"'\u0000-\u001f]/g,'').trim().slice(0,14)||c.name
  c.job=choice(saved.job,jobs.length) as Character['job']
  c.hair=choice(saved.hair,6)
  c.skin=choice(saved.skin,5)
  c.style=choice(saved.style,4)
  return c
}

// Lifetime keeper XP is separate from each companion's current level XP.
// Lv 20, 40, and 60 land at 1,520, 3,220, and 5,020 XP respectively.
const bands = [
  { start: 1, cost: 80, levels: 19 },
  { start: 20, cost: 85, levels: 20 },
  { start: 40, cost: 90, levels: 20 },
] as const

const whole = (n: number) => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
const jobIndex = (job: number): Character['job'] => job === 1 || job === 2 ? job : 0

export function progressOf(xp: number) {
  let remaining = whole(xp)
  for (const {start, cost, levels} of bands) {
    if (remaining < cost * levels) {
      return { level: start + Math.floor(remaining / cost), current: remaining % cost, needed: cost }
    }
    remaining -= cost * levels
  }
  // Continued play has no level cap. Even large saves take constant time.
  return { level: 60 + Math.floor(remaining / 120), current: remaining % 120, needed: 120 }
}

export function levelOf(xp: number) {
  return progressOf(xp).level
}

export type KeeperStats = { power: number; stamina: number; agility: number; defense: number }

// First entry in each priority list is the specialty. All three builds start
// with 48 points and earn four per level plus an extra specialty point every
// other level. The order also distributes odd points on gear upgrades.
const builds = [
  { base: { power: 12, stamina: 12, agility: 8, defense: 16 },
    priority: ['defense', 'stamina', 'power', 'agility'] },
  { base: { power: 15, stamina: 16, agility: 9, defense: 8 },
    priority: ['stamina', 'power', 'agility', 'defense'] },
  { base: { power: 13, stamina: 9, agility: 18, defense: 8 },
    priority: ['agility', 'power', 'stamina', 'defense'] },
] as const

export function keeperStats(job: number, xp: number, gearPower: number): KeeperStats {
  const { base, priority } = builds[jobIndex(job)]
  const gained = levelOf(xp) - 1
  const gear = whole(gearPower)
  const stats: KeeperStats = { ...base }
  for (let i = 0; i < priority.length; i++) {
    stats[priority[i]] += gained + Math.floor((gear + 3 - i) / 4)
  }
  stats[priority[0]] += Math.floor(gained / 2)
  return stats
}

/** Multipliers are neutral at 1. Guard and mark timers use seconds.
 * Critical chance uses percentage points. Other perk values are fractions. */
export type KeeperBonuses = {
  damage: number
  healing: number
  speed: number
  damageTaken: number
  openingGuard: number
  lowHealthGuard: number
  retaliation: number
  bolt: number
  renewal: number
  overcharge: number
  critical: number
  openingMark: number
  execute: number
}

export type Perk = { level: number; name: string; description: string }
type Ability = Perk & { effects: Partial<KeeperBonuses> }

const abilities: readonly (readonly Ability[])[] = [
  [
    { level: 20, name: 'Shield Wall', description: 'Your team takes 45% less damage for the first 2 seconds.',
      effects: { openingGuard: 2 } },
    { level: 40, name: 'Last Stand', description: 'Each ally gains 2 seconds of guard at 35% HP, once per battle.',
      effects: { lowHealthGuard: 2 } },
    { level: 60, name: 'Counterstrike', description: 'Guarded allies deal 30% more damage.',
      effects: { retaliation: .30 } },
  ],
  [
    { level: 20, name: 'Stormcall', description: 'Bolt deals 35% more damage.',
      effects: { bolt: 1.35 } },
    { level: 40, name: 'Renewal', description: 'Rally also restores 8% of each ally’s maximum HP.',
      effects: { renewal: .08 } },
    { level: 60, name: 'Chain Lightning', description: 'Bolt arcs to a second foe for 60% damage.',
      effects: { overcharge: .60 } },
  ],
  [
    { level: 20, name: 'Keen Eye', description: 'Allies gain 8 percentage points of critical hit chance.',
      effects: { critical: 8 } },
    { level: 40, name: 'Trail Mark', description: 'Your chosen foe takes 20% more damage for the first 4 seconds.',
      effects: { openingMark: 4 } },
    { level: 60, name: 'Finishing Shot', description: 'Allies deal 25% more damage to foes below 35% HP.',
      effects: { execute: .25 } },
  ],
]

export function perks(job: number): readonly Perk[] {
  return abilities[jobIndex(job)]
}

// Soft caps keep high levels useful without eventually cancelling all incoming
// damage or allowing an attack interval shorter than its animation.
const curve = (value: number) => value / (value + 180)

export function bonuses(job: number, xp: number, gearPower: number): KeeperBonuses {
  const s = keeperStats(job, xp, gearPower)
  const level = levelOf(xp)
  const totals: KeeperBonuses = {
    damage: 1 + .38 * curve(s.power),
    healing: 1 + .50 * curve(s.stamina),
    speed: 1 + .30 * curve(s.agility),
    damageTaken: 1 - .28 * curve(s.defense),
    openingGuard: 0, lowHealthGuard: 0, retaliation: 0,
    bolt: 1, renewal: 0, overcharge: 0,
    critical: 0, openingMark: 0, execute: 0,
  }
  for (const perk of abilities[jobIndex(job)]) {
    if (level >= perk.level) Object.assign(totals, perk.effects)
  }
  return totals
}
