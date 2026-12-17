import type {KeeperStats, KeeperBonuses} from './progression'

// IDs are permanent save keys. Each row has one node for each branch.
// Only purchases persist, so spending and refunds never create currency.
export type Talent = {
  id:number
  branch:number
  level:number
  requires:number|null
  name:string
  description:string
  icon:string
  spell?:'heal'|'bolt'|'buff'
  stats?:Partial<KeeperStats>
  effects?:Partial<KeeperBonuses>
}

const awards=[1,5,10,15,20,30,40,50,60]
const gates=[1,5,20,40,60]
const titles=[
  ['Siege','Bastion','Banner'],
  ['Ember','Tempest','Spring'],
  ['Ambush','Hunter','Wind'],
] as const
const classIndex=(job:number)=>job===1||job===2?job:0
export const branches=(job:number):readonly string[]=>titles[classIndex(job)]
export const talentBudget=(level:number)=>awards.filter(at=>level>=at).length
export const nextTalent=(level:number)=>awards.find(at=>level<at)

type Choice=Pick<Talent,'name'|'description'|'icon'|'stats'|'effects'|'spell'>
function gift(name:string,icon:string,stat:keyof KeeperStats):Choice{
  return {name,icon,description:'+20 '+stat+'.',stats:{[stat]:20}}
}
function skill(name:string,icon:string,description:string,effects:Partial<KeeperBonuses>,spell?:Talent['spell']):Choice{
  return {name,icon,description,effects,spell}
}

const trees:Talent[][]=[
  [
    gift('Iron Arm','sword','power'),
    gift('Tempered Steel','earth','defense'),
    gift('Deep Breath','leaf','stamina'),

    skill('Heavy Hand','sword','Companion basic attacks hit 12% harder.',{basic:.12}),
    skill('Brace','earth','Companions take 4% less damage.',{resist:.04}),
    skill('War Drum','buff','Rally lasts 2 seconds longer.',{rallyTime:2},'buff'),

    skill('Sunder','earth','Attacks ignore 25% of enemy defense.',{pierce:.25}),
    skill('Shield Wall','buff','Allies guard against 45% of damage for 2 seconds on entry.',{openingGuard:2}),
    skill('Field Medic','heal','Mend also clears roots and marks from the team.',{cleanse:true},'heal'),

    skill('Blood Heat','fire','Allies below half HP deal 18% more damage.',{fury:.18}),
    skill('Last Stand','sun','Each ally guards for 2 seconds at 35% HP, once per battle.',{lowHealthGuard:2}),
    skill('Rallying Cry','air','Rally also guards the team for 2 seconds.',{rallyGuard:2},'buff'),

    skill('Siegebreaker','bolt','Bolt shatters guard before impact and pins its target for 2 seconds.',{shatter:true,boltRoot:2},'bolt'),
    skill('Counterstrike','sword','Guarded companions deal 30% more damage.',{retaliation:.30}),
    skill('Second Wind','celestial','Rally instantly refreshes both companion abilities.',{resetSkills:true},'buff'),
  ],
  [
    gift('Live Coal','fire','power'),
    gift('Storm Vessel','lightning','stamina'),
    gift('Rain Mantle','water','defense'),

    skill('Kindle','fire','Companion abilities hit 8% harder.',{ability:.08}),
    skill('Quick Spark','bolt','Bolt recharges 1 second sooner.',{boltHaste:1},'bolt'),
    skill('Soft Rain','heal','Mend recharges 2 seconds sooner.',{healHaste:2},'heal'),

    skill('Brand','bolt','Bolt marks foes for 3 seconds. Marked foes take 20% more damage.',{boltMark:3},'bolt'),
    skill('Stormcall','lightning','Bolt deals 35% more damage.',{bolt:1.35},'bolt'),
    skill('Purify','leaf','Mend also clears roots and marks from the team.',{cleanse:true},'heal'),

    skill('Wildfire','fire','Companion abilities recharge 18% faster.',{skillHaste:.18}),
    skill('Renewal','sun','Rally also heals 8% of each companion’s maximum HP.',{renewal:.08},'buff'),
    skill('Glacial Veil','water','Mend also guards the team for 2 seconds.',{healGuard:2},'heal'),

    skill('Afterglow','spirit','Bolt fires a second shot at its target for 65% damage.',{echo:.65},'bolt'),
    skill('Chain Lightning','bolt','Bolt arcs to a second foe for 60% damage.',{overcharge:.60},'bolt'),
    skill('Soul Spring','celestial','Companions recover 12% of the damage they deal as HP.',{drain:.12}),
  ],
  [
    gift('Draw Weight','sword','power'),
    gift('Fleet Foot','run','agility'),
    gift('Wild Heart','leaf','stamina'),

    skill('Quick Nock','air','Companion basic attacks hit 12% harder.',{basic:.12}),
    skill('Deadeye','bolt','Companion critical hits deal 165% damage instead of 150%.',{critPower:.15}),
    skill('Sidestep','run','Companions gain 4 percentage points of dodge chance.',{dodge:4}),

    skill('Pinning Shot','bolt','Bolt pins its target for 2 seconds, preventing dodges.',{boltRoot:2},'bolt'),
    skill('Keen Eye','sun','Companions gain 8 percentage points of critical chance.',{critical:8}),
    skill('Tailwind','buff','Rally lasts 2 seconds longer.',{rallyTime:2},'buff'),

    skill('Broadhead','sword','Attacks ignore 25% of enemy defense.',{pierce:.25}),
    skill('Trail Mark','moon','Your chosen foe takes 20% more damage for the first 4 seconds.',{openingMark:4}),
    skill('Slipstream','air','Companion abilities recharge 15% faster.',{skillHaste:.15}),

    skill('Tracer','fire','Critical hits mark foes for 2 seconds. Marked foes take 20% more damage.',{critMark:2}),
    skill('Finishing Shot','sword','Allies deal 25% more damage to foes below 35% HP.',{execute:.25}),
    skill('Featherstep','air','Dodging grants 1.5 seconds of guard, reducing damage by 45%.',{dodgeGuard:1.5}),
  ],
].map(nodes=>nodes.map((node,id)=>({
  ...node,id,branch:id%3,level:gates[Math.floor(id/3)],requires:id<3?null:id-3
})))

export function tree(job:number):readonly Talent[]{return trees[classIndex(job)]}

export function canLearn(job:number,level:number,owned:readonly number[],id:number){
  const node=Number.isInteger(id)&&tree(job)[id]
  return !!node&&level>=node.level&&owned.length<talentBudget(level)&&!owned.includes(id)&&
    (node.requires===null||owned.includes(node.requires))
}

// Replay valid purchases in tier order. A reordered save still works, but
// duplicates, out-of-range keys, orphaned upgrades and overspending do not.
export function loadTalents(job:number,level:number,saved:unknown){
  const valid:number[]=[]
  if(Array.isArray(saved)){
    for(const node of tree(job)){
      if(saved.includes(node.id)&&canLearn(job,level,valid,node.id))valid.push(node.id)
    }
  }
  return valid
}
