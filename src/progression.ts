import {loadTalents,tree} from './talents.ts'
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

export function keeperStats(job: number, xp: number, gearPower: number, talents:readonly number[]=[]): KeeperStats {
  const { base, priority } = builds[jobIndex(job)]
  const gained = levelOf(xp) - 1
  const gear = whole(gearPower)
  const stats: KeeperStats = { ...base }
  for (let i = 0; i < priority.length; i++) {
    stats[priority[i]] += gained + Math.floor((gear + 3 - i) / 4)
  }
  stats[priority[0]] += Math.floor(gained / 2)
  for(const id of loadTalents(job,gained+1,talents)){
    const gift=tree(job)[id].stats
    if(gift)for(const stat of priority)stats[stat]+=gift[stat]??0
  }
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
  basic:number
  ability:number
  resist:number
  rallyTime:number
  rallyGuard:number
  healGuard:number
  pierce:number
  fury:number
  cleanse:boolean
  resetSkills:boolean
  shatter:boolean
  boltRoot:number
  boltMark:number
  boltHaste:number
  healHaste:number
  skillHaste:number
  echo:number
  drain:number
  critPower:number
  critMark:number
  dodge:number
  dodgeGuard:number
}

// Soft caps keep high levels useful without eventually cancelling all incoming
// damage or allowing an attack interval shorter than its animation.
const curve = (value: number) => value / (value + 180)

export function bonuses(job: number, xp: number, gearPower: number, talents:readonly number[]=[]): KeeperBonuses {
  const s = keeperStats(job, xp, gearPower, talents)
  const level = levelOf(xp)
  const totals: KeeperBonuses = {
    damage: 1 + .38 * curve(s.power),
    healing: 1 + .50 * curve(s.stamina),
    speed: 1 + .30 * curve(s.agility),
    damageTaken: 1 - .28 * curve(s.defense),
    openingGuard: 0, lowHealthGuard: 0, retaliation: 0,
    bolt: 1, renewal: 0, overcharge: 0,
    critical: 0, openingMark: 0, execute: 0,
    basic:0,ability:0,resist:0,rallyTime:0,rallyGuard:0,healGuard:0,
    pierce:0,fury:0,cleanse:false,resetSkills:false,shatter:false,
    boltRoot:0,boltMark:0,boltHaste:0,healHaste:0,skillHaste:0,
    echo:0,drain:0,critPower:0,critMark:0,dodge:0,dodgeGuard:0,
  }
  for(const id of loadTalents(job,level,talents))Object.assign(totals,tree(job)[id].effects)
  totals.damageTaken*=1-totals.resist
  return totals
}
