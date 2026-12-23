import {walkVisitors,type Visitor} from './visitors'
import {formations,loadFormation,moveSlot,station} from './formation'
import {pets,updatePet} from './pets'
import {loadAuras,auraStats,rarityOf,type AuraState} from './auras'
import {stable,legacyMounts,mountStats,type Mount} from './mounts'
import {ashPacks,ashLoot} from './volcanic'
import {starGate,storefronts} from './town'
import {saveKey,previousPreferences,slotKey} from './save'
import {earnPatrol,capacity,loadAdventure,keepers,ringCenter,rideXP,type Adventure} from './adventure'
import {planTrial,resolveTrial,type Trial,type TrialKind} from './trials'
import {isNight,restDuration,timeLabel} from './clock'
import {footstrike} from './runner'
import {lodges,outlyingPacks,caches,circles,district} from './outlands'
import {Flight,flightRange,mapFlightRange,landing} from './flight'
import {signals,nextSignal,coastPacks,coastLoot,spire,mill,prize} from './coastStory'
import {cs,sn,tilt,spans} from './depth'
import {Follow,wander,type Roamer} from './motion'
import {Keeper,loadSpells,moves,slots,type Spell} from './keeper'
import {talentBudget,canLearn,loadTalents} from './talents'
import {defaultCharacter,loadCharacter,levelOf,bonuses,keeperStats,type KeeperStats,type Character} from './progression'
import {marketDay,newGear,gearPower,loadGear,awardGear,type Gear} from './gear'
import {newQuests,loadQuests,active,ready,needed,bossReady,onVictory,claim,type QuestState} from './quests'
import {keyboardHeading} from './direction'
import { Battle,species,keeperBolt,makeMon,stats,nameOf,awardXP,evolved,type Mon,type Spawn,type CombatEvent,type Fighter } from './combat'
import {dropTime,riftLife} from './rift'
import { Sound } from './audio'
import { World,dist,zone,zones,river,width,type Point } from './world'
import { clear,clearTrail,route,nearby,findClearing } from './navigation'
import { sin,cos,random } from './pixels'
export const starters=[1,0,2].map((id,i)=>({x:(i-1)*74,y:i===1?66:54,mon:makeMon(id)}))
export const lighthouseDoor={x:spire.x,y:spire.y+19,name:'Visit the lighthouse',panel:'coast'}
export const places=[
  ...storefronts,
  {x:-662,y:-36,name:'Rest at the lodge',panel:'inn'},
  {x:-276,y:84,name:'Read signpost',panel:'map'},
  lighthouseDoor,
  {x:mill.x,y:mill.y+19,name:'Rest at the windmill',panel:'inn'},
  ...lodges.map(a=>({x:a.x,y:a.y+15,name:'Rest at '+a.name,panel:'inn'})),
  ...keepers,
  {x:-17,y:380,name:'Read signpost',panel:'map'}
]
// Keep stable pack IDs so earlier saves still suppress the right encounters.
// [pack, x, y, level, species...] Leave open meadows between territories.
const habitats=[
  [0,-58,338,1,3],[2,418,-26,1,2],[3,-588,19,1,0],[4,-41,-362,1,5],
  [5,-338,374,2,0],[6,-66,475,2,2,1],[8,27,1100,3,3],
  [9,516,205,2,1],[11,617,-183,2,1],[12,783,227,3,4],
  [13,474,436,3,2,5],[14,630,996,4,1,3,2],
  [15,-579,173,2,0],[16,-827,168,3,4],[17,-1780,741,3,3,4,0],
  [18,-532,487,3,1,5],[20,-660,-210,3,5],[22,-104,-455,3,4],
  [23,124,-357,3,5],[25,-1810,-846,4,0,5],[26,579,-398,4,4,5],[27,485,-1086,5,4,5,1],
  ...coastPacks,...outlyingPacks,...ashPacks
]
export type Wild=Roamer&{mon:Mon,group:number,away:number}
type Save={
  vitality:number,adventure:Adventure,
  survey:number,lights:number,created:boolean,character:Character,xp:number,talents:number[],gear:Gear,quests:QuestState,spells:Spell[],
  xpBank:number,auras:AuraState,stable:number[],pets:number[],petId:number,
  slowBattle?:boolean,mountId?:number,formation:number[],support:number[],party:Mon[],pos:Point,coins:number,potions:number,wins:number,music:boolean,ambience:boolean,sfx:boolean,time:number,close:boolean,low:boolean,loot:number[],defeated:number[]}
export type Effect={kind:string,caster?:Point,victim?:Fighter,scale?:number,targetScale?:number,source:Point,target:Point,age:number,life:number,id:number,label?:string,special?:boolean,move?:0|1|2}
export {saveKey}
export class Game{
  readonly profile:string
  readonly localKey:string
  visitors=new Map<number,Visitor>()
  waveUntil=0
  onSave=(_state:string)=>{}
  switchingProfile=false
  sound=new Sound()
  world=new World()
  perspective=false
  time=0
  hero={x:0,y:0,angle:Math.PI/2,moving:false,distance:0}
  pet={...this.hero}
  trial?:Trial
  save:Save={
    vitality:2,adventure:loadAdventure(),
    survey:0,lights:0,created:false,character:defaultCharacter(),xp:0,talents:[],gear:newGear(),quests:newQuests(),spells:loadSpells(null),
    xpBank:0,auras:loadAuras(),stable:[],pets:[0],petId:0,
    formation:loadFormation(),support:[],party:[],pos:{x:0,y:0},coins:60,potions:3,wins:0,music:true,ambience:true,sfx:true,time:0,close:false,low:false,loot:[],defeated:[]}
  keys=new Set<string>()
  path:Point[]=[]
  stick={x:0,y:0}
  wild:Wild[]=[]
  loot:Point[]=[]
  pane=''
  selected=1
  detail=0
  group:Wild[]=[]
  team:number[]=[]
  fight:Battle|null=null
  target?:Fighter
  pending?:Point
  pickup?:number
  keeper?:Keeper
  flight?:Flight
  tracking=false
  effects:Effect[]=[]
  shake=0
  grace=0
  nextSave=0
  render=()=>{}
  notify=(_text:string)=>{}
  lastContact=''
  private follow=new Follow()
  private runSpeed=0
  captureLog:string[]=[]
  recruit?:number
  constructor(session?:{profile:string,state:string}){
    this.profile=session?.profile??''
    this.localKey=slotKey(this.profile)
    try{
      const data=JSON.parse((session?session.state:localStorage.getItem(this.localKey))||'null')
      if(data?.party?.length||data?.created){
        this.save={...this.save,...data,ambience:data.ambience??data.sfx??true,
          survey:Number.isInteger(data.survey)?data.survey&((1<<circles.length)-1):0,
          lights:(Number.isInteger(data.lights)&&data.lights>=0&&data.lights<=7)||data.lights===15?data.lights:0,
          character:loadCharacter(data.character),created:!!data.created,
          adventure:loadAdventure(data.adventure,data.party),
          auras:loadAuras(data.auras),
          xpBank:Number.isSafeInteger(data.xpBank)&&data.xpBank>0?data.xpBank:0,
          stable:legacyMounts(data),
          pets:[0,...[1,2].filter(id=>Array.isArray(data.pets)&&data.pets.includes(id))],
          formation:loadFormation(data.formation),
          support:Array.isArray(data.support)?data.support:[],
          xp:Number.isSafeInteger(data.xp)&&data.xp>=0?data.xp:(data.wins??0)*100,spells:loadSpells(data.spells),
          gear:loadGear(data.gear),quests:loadQuests(data.quests)}
        if(!data.vitality)for(const m of this.party){
          const ratio=Math.min(1,m.hp/stats(m,true).hp)
          m.hp=Math.ceil(stats(m).hp*ratio)
        }
      }else if(!data)Object.assign(this.save,previousPreferences())
    }catch{
      if(session?.state)throw Error('invalid')
    }
    this.save.talents=loadTalents(this.save.character.job,this.level,this.save.talents)
    if(this.save.petId!==-1&&!this.save.pets.includes(this.save.petId))this.save.petId=0
    for(const m of this.party)if(rarityOf(m.id)<3||![1,2].includes(m.skin??0))delete m.skin
    this.recordLevels()
    // A previous save can include the current leader in a support slot.
    this.save.support=[...new Set(this.save.support)].filter(id=>this.party.findIndex(m=>m.id===id)>0).slice(0,this.teamSize-1)
    Object.assign(this.hero,nearby(this.world,this.save.pos))
    this.sound.restore(this.save)
    this.updateSoundscape()
    this.resetPet()
    const wanderSeed=random(480)
    habitats.forEach(([group,x,y,level,...ids])=>{
      ids.forEach((id,i)=>{
        const direction=group*2.39+i*2.24
        const reach=i?51+9*sin(group+i):0
        const home=nearby(this.world,{x:x+cos(direction)*reach,y:y+sin(direction)*reach})
        this.wild.push({...home,home,group,mon:makeMon(id,level),angle:1.6,away:this.save.defeated.includes(group)?40:0,timer:1.75+wanderSeed()*2,moving:false,distance:0,speed:0,watching:false})
      })
    })
    // Original seed position before the first collectible in a v1 world.
    const rand=random(480)
    for(let i=0;i<53;i++)rand()
    while(this.loot.length<36){
      const x=rand()*1660-830,y=rand()*1100-550
      if(this.world.walkable(x,y)&&Math.abs(x-river(y))>width(y)+19)this.loot.push({x,y})
    }
    for(const [x,y] of [...coastLoot,...caches,...ashLoot])this.loot.push(nearby(this.world,{x,y}))
  }
  private nextSoundscape=0
  private updateSoundscape(){
    const offset=river(this.hero.y)-this.hero.x
    this.sound.scene(this.area,isNight(this.save.time),Math.abs(offset)-width(this.hero.y),offset,this.hero.x)
    this.nextSoundscape=this.time+.16
  }
  get party(){return this.save.party}
  get starter(){return !this.party.length}
  get level(){return levelOf(this.save.xp)}
  get talentPoints(){return talentBudget(this.level)-this.save.talents.length}
  canLearn(id:number){
    return !this.fight&&!this.flight&&this.save.created&&canLearn(this.save.character.job,this.level,this.save.talents,id)
  }
  learnTalent(id:number){
    if(!this.canLearn(id))return false
    this.save.talents.push(id)
    this.sound.play('xp')
    this.persist()
    return true
  }
  resetTalents(){
    if(!this.save.created||this.fight||this.flight||!this.save.talents.length)return false
    this.save.talents=[]
    this.sound.play('link')
    this.persist()
    return true
  }
  createCharacter(character:Character){
    if(this.save.created)return
    this.save.character=loadCharacter(character)
    this.save.created=true
    this.sound.unlock();this.sound.play('summon')
    this.persist();this.paneTo()
  }
  equipSpell(spell:Spell){
    if(this.fight||!moves.includes(spell))return
    const list=this.save.spells
    if(list.includes(spell))list.splice(list.indexOf(spell),1)
    else if(list.length<slots)list.push(spell)
    else return this.notify('Remove a spell to free a slot')
    this.sound.play('tap')
    this.persist();this.render()
  }
  boss(w:Wild){
    const q=active(this.save.quests)
    return q?.boss&&bossReady(this.save.quests)&&q.groups.at(-1)===w.group&&
      this.wild.find(a=>a.group===w.group)===w?q.boss:undefined
  }
  get questReady(){return ready(this.save.quests)}
  get questTarget(){
    const q=active(this.save.quests)
    if(!q||this.questReady)return
    const targets=this.wild.filter(w=>needed(this.save.quests,w.group)&&(!bossReady(this.save.quests)||this.boss(w)))
    const score=(w:Wild)=>dist(this.hero,w)+(w.away?5000:0)
    return targets.sort((a,b)=>score(a)-score(b))[0]
  }
  get questPlace(){
    const t=this.questTarget
    return t?district(t.home.x,t.home.y)||zones[zone(t.home.x,t.home.y)]:''
  }
  get signalTarget(){
    const node=signals[nextSignal(this.save.lights)]
    return node?this.wild.find(w=>w.group===node.group)!:lighthouseDoor
  }
  selectPet(id:number){
    const s=this.save,pet=pets[id]
    if(this.fight||this.flight||this.starter||!pet)return
    if(!s.pets.includes(id)){
      if(s.coins<pet.price)return
      s.coins-=pet.price
      s.pets.push(id)
    }
    s.petId=s.petId===id?-1:id
    this.persist();this.sound.play(s.petId<0?'tap':'summon');this.render()
  }
  get mounts(){return stable.filter(m=>this.level>=m.level||this.save.stable.includes(m.id))}
  get mount(){
    const available=this.mounts
    return available.find(m=>m.id===this.save.mountId)??available[0]
  }
  keeperStats(power=gearPower(this.save.gear)){
    const s=this.save
    const values=keeperStats(s.character.job,s.xp,power,s.talents)
    for(const patch of [auraStats(s.auras),mountStats(s.adventure,this.mount)])
      for(const key of Object.keys(patch) as (keyof KeeperStats)[])values[key]+=patch[key]??0
    return values
  }
  selectMount(id:number){
    if(this.fight||this.flight||!this.mounts.some(m=>m.id===id))return
    this.save.mountId=id
    this.persist();this.sound.play('tap');this.render()
  }
  carrier(target?:Point){
    if(target&&dist(this.hero,target)>=flightRange)return this.mount
  }
  private ride(mount:Mount,end:Point,target:Point,label:string,waypoint=false){
    const path=mount.skill==='Gallop'?route(this.world,this.hero,end,clearTrail):undefined
    if(path&&(!path.length||dist(path.at(-1)!,end)>.1))return false
    this.depart(new Flight(this.hero,end,target,mount,label,waypoint,path))
    return true
  }
  private depart(flight:Flight){
    this.persist()
    this.flight=flight
    this.paneTo()
    this.sound.play('summon')
    this.sound.play('call',flight.mount.id,0,.24)
  }
  travel(target:Point,destination:string){
    const mount=this.carrier(target)
    const end=mount&&landing(this.world,this.hero,target,'group' in target)
    if(mount&&end&&this.ride(mount,end,target,destination))return
    this.paneTo()
    this.go(target,true)
    this.tracking=!!this.pending
  }
  trackQuest(){
    if(this.starter||this.fight||this.flight)return
    const q=active(this.save.quests)
    if(!q||this.questReady)return this.paneTo('quests')
    const target=this.questTarget
    if(!target)return
    // The party may have met a patrol just before accepting the chapter.
    if(target.away)for(const w of this.wild)if(w.group===target.group)w.away=0
    this.travel(target,this.questPlace)
  }
  private grantXP(xp:number){
    const old=this.level
    const unlock=stable.filter(m=>old<m.level&&!this.save.stable.includes(m.id))
    this.save.xp+=xp
    const slots=capacity(old)<this.teamSize?this.teamSize+' companions can now fight together':''
    const points=talentBudget(this.level)-talentBudget(old)
    return [...unlock.filter(m=>this.level>=m.level).map(m=>m.name+' unlocked'),old<this.level?'Keeper Lv. '+this.level:'',slots,points?'+'+points+' talent point'+(points>1?'s':''):''].filter(Boolean).join(' · ')
  }
  claimQuest(){
    if(this.starter||this.fight)return
    const q=claim(this.save.quests)
    if(!q)return
    this.save.coins+=q.coins
    const level=this.grantXP(q.xp)
    const reward=awardGear(this.save.gear,this.save.character.job,q.slot,q.tier)
    this.result=[reward,'+'+q.coins+' coins · +'+q.xp+' keeper XP',level].filter(Boolean).join('\n')
    this.sound.play('xp');this.persist();this.paneTo('reward')
  }
  followSignal(){
    if(this.starter||this.fight||this.flight||this.save.lights===15)return
    const node=signals[nextSignal(this.save.lights)]
    const target=this.signalTarget
    if(target===lighthouseDoor&&dist(this.hero,target)<49){
      const reward=awardGear(this.save.gear,this.save.character.job,prize.slot,prize.tier)
      this.save.lights=15
      this.save.coins+=prize.coins
      const level=this.grantXP(prize.xp)
      this.result=[reward,'+'+prize.coins+' coins · +'+prize.xp+' keeper XP',level].filter(Boolean).join('\n')
      this.sound.play('lighthouse')
      this.persist();this.paneTo('coastReward')
      return
    }
    if(node)for(const w of this.wild)if(w.group===node.group)w.away=0
    this.travel(target,node?.name??'Lighthouse')
  }
  get areaName(){return district(this.hero.x,this.hero.y)||zones[this.area]}
  get surveyCount(){return circles.filter((_,i)=>this.save.survey&(1<<i)).length}
  get area(){return zone(this.hero.x,this.hero.y)}
  // Compare committed levels by object identity so changing leader or
  // removing a reserve can never produce a spurious level-up.
  onLevels=(gains:{mon?:Mon,from:number,to:number}[])=>{}
  private priorLevel=0
  private priorLevels=new WeakMap<Mon,number>()
  private recordLevels(){
    const gains:{mon?:Mon,from:number,to:number}[]=[]
    if(this.priorLevel&&this.level>this.priorLevel)gains.push({from:this.priorLevel,to:this.level})
    this.priorLevel=this.level
    for(const mon of this.party){
      const from=this.priorLevels.get(mon)
      if(from&&mon.level>from)gains.push({mon,from,to:mon.level})
      this.priorLevels.set(mon,mon.level)
    }
    if(gains.length)this.onLevels(gains)
  }
  persist(){
    if(this.switchingProfile||this.flight||this.fight||!this.save.created)return
    this.recordLevels()
    this.save.pos={x:this.hero.x,y:this.hero.y}
    this.save.defeated=[...new Set(this.wild.filter(w=>w.away>0).map(w=>w.group))]
    const data=JSON.stringify(this.save)
    try{
      localStorage.setItem(this.localKey,data)
    }catch{this.notify('Device storage unavailable · Check cloud saves')}
    this.onSave(data)
  }
  paneTo(name=''){
    if(this.flight&&name)return
    this.pane=name;this.stop();this.render()
    if(name)this.sound.play('open')
  }
  private clearRoute(){
    this.destination=undefined;this.runSpeed=0;this.tracking=false
    this.keys.clear();this.path=[];this.stick={x:0,y:0};this.pending=undefined
  }
  stop(){this.clearRoute();this.hero.moving=false;this.pet.moving=false}
  select(i:number){this.selected=(i+3)%3;this.sound.play('tap');this.render()}
  choose(){
    this.party.push({...starters[this.selected].mon})
    this.save.adventure.seen|=1<<this.party[0].id
    const spawn=starters[this.selected]
    const ground=this.perspective?{x:cs*spawn.x+sn*spawn.y/tilt,y:cs*spawn.y/tilt-sn*spawn.x}:spawn
    const pos=nearby(this.world,ground)
    this.pet.x=pos.x;this.pet.y=pos.y
    this.follow.reset()
    this.sound.play('summon')
    this.sound.play('call',this.party[0].id,0,.54)
    this.fx('summon',this.pet,this.pet,1,this.party[0].id)
    this.persist();this.render()
    this.notify(nameOf(this.party[0])+' joined you · Tap the scroll for your first quest')
  }
  resetPet(){
    this.follow.reset()
    this.pet.moving=false
    const onBridge=spans.some(s=>Math.abs(s.x-this.hero.x)<85&&Math.abs(s.y-this.hero.y)<32)
    Object.assign(this.pet,nearby(this.world,{x:this.hero.x+42,y:this.hero.y+(onBridge?-4:7)}))
  }
  // Save species IDs so reordering the collection never silently changes
  // a support. Battle and reward code use a snapshot of party indices.
  get teamSize(){return capacity(this.level)}
  get lineup(){
    if(this.starter)return []
    return [0,...this.save.support.map(id=>this.party.findIndex(m=>m.id===id)).filter(i=>i>0)]
  }
  setFormation(preset:number){
    if(this.fight||this.flight||!formations[preset])return
    this.save.formation=[...formations[preset].cells]
    this.sound.play('tap');this.persist();this.render()
  }
  placeMember(i:number,cell:number){
    if(this.fight||this.flight||!Number.isInteger(cell)||cell<0||cell>8||!this.party[i])return
    const lineup=this.lineup,slot=lineup.indexOf(i)
    if(slot<0){
      const other=this.save.formation.indexOf(cell)
      if(other===0)return this.notify('Use Set leader to change your leader')
      if(other>0&&other<lineup.length)return this.setSupport(i,other-1)
      if(lineup.length>=this.teamSize)return this.notify('Choose a support to replace')
      if(!this.party[i].hp)return this.notify('Use a potion first')
      moveSlot(this.save.formation,lineup.length,cell)
      return this.setSupport(i)
    }
    moveSlot(this.save.formation,slot,cell)
    this.sound.play('tap');this.persist();this.render()
  }
  setSupport(i:number,replace?:number){
    if(this.fight||this.flight||i<=0||!this.party[i])return
    const supports=this.save.support,m=this.party[i],slot=supports.indexOf(m.id)
    if(slot>=0){
      // Compact the roster without moving the remaining creatures.
      const cells=this.save.formation
      const [removed]=cells.splice(slot+1,1)
      cells.splice(supports.length,0,removed)
      supports.splice(slot,1)
    }
    else if(!m.hp)return this.notify('Use a potion first')
    else if(replace!==undefined&&supports[replace]!==undefined)supports[replace]=m.id
    else if(supports.length<this.teamSize-1)supports.push(m.id)
    else return
    this.sound.play('tap')
    this.persist();this.render()
  }
  lead(i:number){
    if(this.fight||this.flight||i<=0||!this.party[i])return
    if(this.party[i].hp<=0)return this.notify('Use a potion first')
    const slot=this.save.support.indexOf(this.party[i].id)
    if(slot>=0)this.save.support[slot]=this.party[0].id
    const m=this.party.splice(i,1)[0];this.party.unshift(m);this.detail=0
    this.sound.play('summon');this.sound.play('call',m.id,0,.44);this.fx('summon',this.pet,this.pet,.8,m.id)
    this.persist();this.render()
  }
  rest(){
    if(this.pane!=='inn')return
    for(const m of this.party)m.hp=stats(m).hp
    this.save.time+=restDuration
    this.updateSoundscape()
    this.persist()
    this.sound.play('heal')
    this.paneTo()
    this.notify(timeLabel(this.save.time)+' · All companions restored')
  }
  usePotion(i:number){
    const m=this.party[i]
    if(!this.save.potions||m.hp===stats(m).hp)return
    this.save.potions--;m.hp=stats(m).hp;this.sound.play('heal');this.persist();this.render()
  }
  get contact(){
    const distance=(a:Point)=>dist(a,this.hero)
    const place=places.filter(a=>distance(a)<49).sort((a,b)=>distance(a)-distance(b))[0]
    if(place)return {name:place.name,obj:place}
  }
  private nearestWild(range:number){
    let nearest:Wild|undefined
    for(const w of this.wild){
      if(w.away>0)continue
      const dx=this.hero.x-w.x,dy=this.hero.y-w.y,d=dx*dx+dy*dy
      if(d<range*range&&clear(this.world,this.hero,w)){
        range=Math.sqrt(d)
        nearest=w
      }
    }
    return nearest
  }
  interact(obj?:Point){
    if(this.flight||this.pane||this.fight)return
    if(this.starter)return this.choose()
    const target=obj??this.contact?.obj??this.nearestWild(99)
    if(!target)return
    if('group' in target)return this.startBattle(target as Wild)
    const place=places.find(p=>p===target)
    if(place)this.paneTo(place.panel)
  }
  destination?:Point & {since:number,length:number}
  get routeLength(){
    let length=0,from:Point=this.hero
    for(const to of this.path){length+=dist(from,to);from=to}
    return length
  }
  go(to:Point,action=false,allowRide=true){
    if(this.flight||this.fight||this.starter)return
    if(allowRide&&!action&&dist(this.hero,to)>=mapFlightRange){
      const mount=this.mount
      // Snap water and scenery taps to land. Never use the spawn-point
      // fallback here, even if a tap lies beyond the eastern shoreline.
      const end=mount&&findClearing(this.world,to,500)
      if(mount&&end&&dist(this.hero,end)>=mapFlightRange){
        const label=district(end.x,end.y)||zones[zone(end.x,end.y)]
        if(this.ride(mount,end,end,label,true))return
      }
    }
    // Changing destination mid-run should preserve the current stride.
    if(action&&dist(this.hero,to)<('group' in to?100:49))return this.interact(to)
    const speed=this.runSpeed
    this.stop()
    // A shortcut which only samples every other pixel can graze an
    // obstacle. Trace the same cells that walking will actually cross.
    this.path=route(this.world,this.hero,to,clearTrail)
    const end=this.path.at(-1)
    if(end){
      this.runSpeed=speed
      this.destination={x:end.x,y:end.y,since:this.time,length:this.routeLength}
    }
    if(action){this.pending=to;this.tracking=places.includes(to as typeof places[number])}
  }
  foeLevel(w:Wild){
    const base=w.mon.level,q=active(this.save.quests)
    const partyLevel=this.team.reduce((sum,i)=>sum+this.party[i].level,0)/this.team.length
    if(!q||this.questReady||!needed(this.save.quests,w.group)){
      // Preserve the starter meadows. Remote packs keep some pace with
      // repeat visitors without erasing the value of upgrading equipment.
      if(base<3)return base
      return Math.max(base,Math.floor(partyLevel*(.46+.055*base)))
    }
    // A region has a fixed difficulty floor. Later story packs keep up
    // with an experienced party while still allowing players to outlevel them.
    const chapter=this.save.quests.index
    const factor=(this.boss(w)?1.06:bossReady(this.save.quests)?.94:.8)+chapter*.012
    return Math.max(base,Math.min(3+Math.floor(chapter*4),Math.round(partyLevel*factor)))
  }
  get battleRate(){return this.fight&&this.save.slowBattle ? .75 : 1}
  private observing?:Fighter
  get watched(){
    return this.fight&&this.observing?.mon.hp?this.observing:undefined
  }
  watch(index:number){
    const fighter=this.fight?.fighters[index]
    this.observing=fighter?.mon.hp&&fighter!==this.watched?fighter:undefined
  }
  battleStart=0
  private startBattle(wild:Wild){
    if(wild.away||!this.wild.includes(wild))return
    const team=this.lineup.filter(i=>this.party[i].hp>0)
    if(!team.length){
      this.stop()
      this.grace=this.time+3
      this.notify('Your team needs rest · Visit Willow Inn or use a potion')
      return
    }
    this.group=this.wild.filter(w=>w.group===wild.group&&!w.away)
    this.team=team
    this.observing=undefined
    this.battleStart=this.time
    this.captureLog=[];this.recruit=undefined;this.retryId=-1

    const allies:Spawn[]=[]
    const heading=Math.atan2(wild.y-this.hero.y,wild.x-this.hero.x)
    const lineup=this.lineup,posts=this.save.formation.map(station)
    const forward=cos(heading),across=sin(heading)
    const walking=team[0]===0&&dist(this.pet,this.hero)<200&&this.world.walkable(this.pet.x,this.pet.y)
    const anchor=walking?this.pet:this.hero
    const front=walking?posts[0]:{forward:1,lateral:0}
    const occupied:Point[]=[this.hero,...this.group]
    for(const index of team){
      const mon=this.party[index],post=posts[lineup.indexOf(index)]
      const depth=(post.forward-front.forward)*48,width=(post.lateral-front.lateral)*60
      const goal={x:anchor.x+forward*depth-across*width,y:anchor.y+across*depth+forward*width}
      const pos=index===0&&walking?this.pet:this.dropSite(this.hero,goal,occupied,anchor)
      occupied.push(pos)
      allies.push({x:pos.x,y:pos.y,mon,station:post,field:pos===this.pet?this.pet:undefined,
        idleTime:this.time,heading:Math.atan2(wild.y-pos.y,wild.x-pos.x)})
    }
    const foes:Spawn[]=this.group.map((w,i)=>{
      const boss=this.boss(w)
      const level=this.foeLevel(w)
      return {x:w.x,y:w.y,station:station(formations[0].cells[i]),mon:makeMon(w.mon.id,level),boss,field:w,idleTime:this.time+w.group}
    })
    // From the orchard onward, wide lineups draw reinforcements. Keep the
    // original field actors and quest IDs intact for targeting and saves.
    if(this.save.quests.index>=7&&needed(this.save.quests,wild.group)&&team.length>3){
      while(foes.length<team.length){
        const i=foes.length,base=foes[i%this.group.length]
        const post=station(formations[0].cells[i])
        const depth=(1-post.forward)*48,width=-post.lateral*60
        const goal={x:wild.x+forward*depth-across*width,y:wild.y+across*depth+forward*width}
        const pos=this.dropSite(wild,goal,occupied)
        occupied.push(pos)
        foes.push({...pos,station:post,mon:makeMon((wild.mon.id+i*3)%species.length,Math.max(1,base.mon.level-1))})
      }
    }
    for(const f of this.group)this.save.adventure.seen|=1<<f.mon.id
    this.beginFight(allies,foes,this.group.indexOf(wild),heading)
  }
  retryId=-1
  guardianId=-1
  visitGate(id=-1){
    if(this.starter||this.fight||this.flight)return
    this.guardianId=id
    this.travel(starGate,starGate.name)
  }
  startTrial(kind:TrialKind,id=0){
    const t=planTrial(this,kind,id)
    if(!t)return
    this.persist()
    this.trial=t
    this.team=t.team;this.group=[]
    this.battleStart=this.time;this.observing=undefined
    this.captureLog=[];this.recruit=undefined;this.retryId=-1
    this.effects=[];this.stop();this.pane=''
    Object.assign(this.hero,{x:ringCenter.x-135,y:ringCenter.y+26,angle:0})
    this.beginFight(t.allies,t.foes,0)
  }
  // Prefer the exact formation, then search reachable ground when a tree,
  // bridge, field actor or another rift is in the way.
  private dropSite(origin:Point,goal:Point,occupied:Point[],anchor=origin){
    let best=Infinity,site=origin
    const consider=(p:Point)=>{
      let cost=dist(p,goal)
      if(cost>=best||dist(p,origin)>164)return
      for(const q of occupied){
        const dx=p.x-q.x,dy=p.y-q.y
        const u=Math.abs(dx*cs-dy*sn),v=(dx*sn+dy*cs)*tilt
        cost+=Math.max(0,42-Math.hypot(dx,dy))*10
        cost+=Math.max(0,44-u-Math.max(0,-v-28,v-82)*.8)*.48
      }
      if(cost<best&&(clear(this.world,origin,p)||anchor!==origin&&clear(this.world,anchor,p))){site=p;best=cost}
    }
    consider(goal)
    if(best>0)for(const radius of [18,36])for(let n=0;n<8;n++){
      const a=n*Math.PI/4
      consider({x:goal.x+cos(a)*radius,y:goal.y+sin(a)*radius})
    }
    if(best>36)for(const radius of [30,54,78,110,138,160])for(let n=0;n<16;n++){
      const a=n*Math.PI/8
      consider({x:origin.x+cos(a)*radius,y:origin.y+sin(a)*radius})
    }
    return site
  }
  private beginFight(allies:Spawn[],foes:Spawn[],index:number,heading=0){
    const size=allies.length+foes.length
    const open=this.trial?(x:number,y:number)=>dist({x,y},ringCenter)<150&&this.world.walkable(x,y):this.world.walkable
    let count=0,last=0
    for(const a of allies)if(!a.field){
      a.landAt=last=dropTime+count++*.115
    }
    this.fight=new Battle(allies,foes,open,e=>this.combatFX(e),size>3?1.08:size===3?.94:.85,Math.random,heading)
    const target=this.fight.fighters.find(f=>f.mon===foes[index].mon)!
    this.target=target
    const spells=this.save.spells
    this.keeper=new Keeper(spells,target,this.hero,this.runSpeed,this.trial?open:undefined)
    this.clearRoute()
    const bonus=bonuses(this.save.character.job,this.save.xp,gearPower(this.save.gear),this.save.talents,this.keeperStats())
    this.fight.prepareKeeper(bonus,target)
    this.sound.battle(true);this.sound.play('call',target.mon.id,0,.16)
    // The keeper and field actors carry on moving. Keep the first strike
    // clear of the descent, preserving the interval between each fighter.
    this.fx('overture',this.hero,this.hero,.86,0)
    if(count)this.sound.play('summon')
    for(const f of this.fight.fighters){
      f.cooldowns[0]+=Math.max(0,last-.48)
      if(f.landAt)this.fx('summon',this.hero,f,riftLife+f.landAt-dropTime,f.mon.id,'',false,0,f)
    }
    this.render()
  }
  private release=(spell:Spell,target:Fighter)=>{
    if(!this.fight)return
    if(this.fight.cast(spell,target)){
      this.sound.play(spell)
      if(spell!=='bolt')for(const ally of this.fight.fighters){
        if(!ally.side&&ally.mon.hp)this.fx(spell+'Arc',this.hero,ally,.35,ally.mon.id)
      }
    }
  }
  fx(kind:string,source:Point,target:Point,life:number,id:number,label?:string,special=false,move:0|1|2=0,victim?:Fighter){
    this.effects.push({kind,caster:source,victim,source:{x:source.x,y:source.y},target:kind==="signature"||kind==="attack"||kind==="bolt"||kind.endsWith("Arc")?target:{x:target.x,y:target.y},age:0,life,id,label,special,move})
  }
  combatFX(e:CombatEvent){
    const {kind,source,target,amount,critical,duration,special}=e
    if(kind==='ko'&&target.celestial)return
    const pan=(a:Point)=>((a.x-this.hero.x)*cs-(a.y-this.hero.y)*sn)/185
    if(kind==='dodge')this.sound.play('dodge',0,pan(target))
    if(kind==='attack'||kind==='bolt'){
      this.fx(kind,kind==='bolt'?this.hero:e.origin??source,target,Math.max(duration,.18),source.mon.id,'',special,e.move)
      if(kind==='attack'&&source.signature)this.fx('signature',source,target,duration,source.mon.id,'',true,e.move)
      if(kind==='attack')this.sound.strike(source.mon.id,e.move,pan(e.origin??source),duration,!!e.origin)
    }else{
      const text=kind==='damage'?(critical?'Crit! ':'')+amount:kind==='dodge'?'Dodge':kind==='heal'?'+'+amount:kind==='buff'?(e.move===2||source.mon.id===15&&e.move===1?'Guard':'Power up'):''
      this.fx(kind,e.bolt?this.hero:e.origin??source,target,.72,kind==='ko'?target.mon.id:e.bolt?keeperBolt:source.mon.id,text,critical,e.move,target)
      if(kind==='damage'){this.shake=Math.max(this.shake,critical?.15:e.move||e.bolt?.09:0);this.sound.play('hit',0,pan(target))}
    }
  }
  endIn=0
  result=''
  battleRewards={fighterXP:0,keeperXP:0,coins:0}
  private growFarm(){
    for(const p of this.save.adventure.plots)if(p.left>0)p.left--
  }
  private finishTrial(t:Trial,win:boolean){
    const {coins,keeperXP,xp,notes}=resolveTrial(this,t,win,this.fight!.fighters)
    this.save.coins+=coins
    if(win){
      if(t.kind!=='bond')this.growFarm()
      const level=this.grantXP(keeperXP)
      if(level)notes.push(level)
      for(const i of t.team){
        const m=this.party[i],old=m.level
        awardXP(m,xp)
        if(m.level>old)notes.push(nameOf(m)+' reached Lv. '+m.level)
      }
    }
    if(!win&&t.kind==='bond')this.retryId=t.id
    this.battleRewards={fighterXP:xp,keeperXP,coins}
    this.result=notes.join('\n')
    this.sound.battle(false);this.sound.play(win?'win':'lose')
    this.trial=undefined;this.fight=null;this.keeper=undefined;this.target=undefined
    this.effects=[];this.grace=this.time+3
    Object.assign(this.hero,t.home,{moving:false})
    this.resetPet();this.persist()
    this.paneTo(win?'win':'lose')
  }
  finish(outcome:string){
    if(!this.fight)return
    if(this.fight.result&&outcome==='flee')return
    this.endIn=0
    if(this.trial){
      if(this.trial.kind==='bond'&&outcome==='win'&&this.fight.result!=='win')return
      return this.finishTrial(this.trial,outcome==='win')
    }
    const foes=this.fight.fighters.filter(f=>f.side)
    const leader=this.fight.fighters.find(f=>f.mon===this.party[0]&&f.mon.hp>0)
    this.keeper=undefined;this.fight=null;this.grace=this.time+3
    this.sound.battle(false)
    this.hero.moving=false
    const win=outcome==='win'
    for(const w of this.group){w.away=win?22:9;w.mon=makeMon(w.mon.id,w.mon.level);Object.assign(w,w.home,{goal:undefined,timer:1,speed:0,moving:false})}
    if(win){
      this.save.wins++
      this.growFarm()
      const quest=this.save.quests,wasReady=ready(quest)
      const advanced=onVictory(quest,this.group[0].group,this.group.length)
      const keeperXP=24+5*Math.min(4,foes.length-1),coins=10*foes.length
      const level=this.grantXP(keeperXP)
      // Share reinforcement XP across the larger lineup. Reward stronger
      // foes without making level scaling compound with pack size.
      const total=foes.reduce((sum,f)=>sum+42+4*(f.mon.level+Math.min(3,f.mon.level)),0)
      const xp=Math.round(total*.42*Math.min(1,3.4/foes.length))
      let gained=0
      const rewards:string[]=[]
      const patrol=earnPatrol(this.save.adventure,this.group[0].group,marketDay())
      if(patrol)rewards.push(patrol)
      const signal=signals.findIndex(a=>a.group===this.group[0].group)
      if(signal>=0&&!(this.save.lights&(1<<signal))){
        this.save.lights|=1<<signal
        this.sound.play('beacon')
        rewards.push(signals[signal].name+' beacon lit')
        if(this.save.lights===7)rewards.push('Return to the lighthouse')
      }
      if(advanced&&!ready(quest)){
        const q=active(quest)!
        rewards.push(bossReady(quest)?q.boss+' has appeared':q.title+' · '+quest.progress+'/'+q.target+' patrols')
      }
      if(level)rewards.push(level)
      if(!wasReady&&ready(quest))rewards.push('Quest complete · '+active(quest)?.title)
      for(let i of this.team){
        const m=this.party[i],old=m.level,oldName=nameOf(m)
        awardXP(m,xp);m.hp=Math.min(stats(m).hp,Math.max(1,m.hp)+Math.ceil(stats(m).hp*.34))
        if(nameOf(m)!==oldName){rewards.push(oldName+' evolved into '+nameOf(m)+'!');gained=2}
        else if(m.level>old){rewards.push(nameOf(m)+' reached Lv. '+m.level);gained=Math.max(1,gained)}
      }
      this.sound.play(gained===2?'evolve':'win')
      if(gained===1)this.sound.play('xp',0,0,1.55)
      this.save.coins+=coins
      this.battleRewards={fighterXP:xp,keeperXP,coins}
      this.result=rewards.join('\n')
      if(!leader)this.fx('summon',this.hero,this.hero,1,this.party[0].id)
    }else{
      if(outcome==='lose'){
        this.sound.play('lose')
        Object.assign(this.hero,{x:0,y:0})
        for(const m of this.party)m.hp=stats(m).hp
      }else for(const m of this.party)m.hp=Math.max(1,m.hp)
      this.result=outcome==='lose'?'Your team recovered at Willowbrook Inn.':''
    }
    if(leader&&outcome!=='lose'){
      this.follow.reset()
      Object.assign(this.pet,{x:leader.x,y:leader.y,angle:leader.angle,moving:false})
    }else this.resetPet()
    this.target=undefined;this.persist()
    if(outcome!=='flee')this.paneTo(win?'win':'lose')
    else this.render()
  }
  private fly(f:Flight,dt:number){
    const old=f.sample()
    f.age+=dt
    const pose=f.sample()
    const {x,y,angle,remaining}=pose
    Object.assign(this.hero,{x,y,angle})
    if(pose.land){
      if(Math.floor(old.cycle*2)<Math.floor(pose.cycle*2)){
        this.sound.play('step')
        if(!this.save.low){
          const hoof={x:x-14*cos(angle),y:y-14*sin(angle)}
          this.fx('step',this.hero,hoof,.32,this.area)
        }
      }
    }else if(pose.fold<.5&&Math.floor(old.cycle+.2)<Math.floor(pose.cycle+.2))this.sound.wing(pose.speed)
    if(old.remaining>0&&remaining<=0){
      this.resetPet()
      // Let the leader alight on the open flank, facing the encounter.
      // Keep an unobstructed walk back to the keeper after dismissal.
      const away=f.waypoint?angle+Math.PI:Math.atan2(y-f.target.y,x-f.target.x)
      let best=-Infinity
      for(let i=0;i<16;i++){
        const a=away+i*Math.PI/8
        const point={x:x+46*cos(a),y:y+46*sin(a)}
        if(!clear(this.world,this.hero,point))continue
        let score=cos(a-away)*2+Math.abs(cs*cos(a)-sn*sin(a))
        for(const w of this.wild)if(!w.away)score-=Math.max(0,60-dist(w,point))*.13
        if(score>best){best=score;Object.assign(this.pet,point)}
      }
      this.pet.angle=Math.atan2(f.target.y-this.pet.y,f.target.x-this.pet.x)
      this.sound.play('step')
    }
    // Wild packs still move below the rider. Hold the selected creature
    // at its landing site. No ground contact, pickups or battles in transit.
    for(const w of this.wild){
      if(w.away>0){w.away=Math.max(0,w.away-dt);continue}
      if(w===f.target){w.moving=false;w.speed=0;continue}
      if(Math.abs(x-w.x)<760&&Math.abs(y-w.y)<680)
        wander(w,this.hero,w.mon.id,this.world,dt,this.time)
    }
    if(f.age<f.duration)return
    const xp=rideXP(this.save.adventure,f.mount,f.duration)
    if(xp)this.notify(f.mount.name+' · +'+xp+' riding XP')
    this.flight=undefined
    Object.assign(this.hero,f.end,{angle:f.waypoint?angle:Math.atan2(f.target.y-y,f.target.x-x)})
    this.grace=this.time+2
    this.persist()
    if(f.waypoint)this.render()
    else this.interact(f.target)
  }
  update(dt:number){
    if(this.pane)return
    walkVisitors(this.visitors,dt)
    this.time+=dt
    this.save.time+=dt
    if(this.time>=this.nextSoundscape)this.updateSoundscape()
    this.shake=Math.max(0,this.shake-dt)
    for(let i=this.effects.length-1;i>=0;i--){
      const e=this.effects[i],before=e.age;e.age+=dt
      if(this.fight&&e.kind==='summon'&&e.victim?.landAt){
        // Crossings follow the simulation clock, including pauses and ¾ speed.
        const land=e.victim.landAt
        const pan=((e.target.x-e.source.x)*cs-(e.target.y-e.source.y)*sn)/82
        const swoosh=land-dropTime+.14
        if(before<swoosh&&e.age>=swoosh)this.sound.rift(pan,e.id,false)
        if(before<land&&e.age>=land)this.sound.rift(pan,e.id,true)
      }
      if(e.age>e.life)this.effects.splice(i,1)
    }
    if(this.starter)return
    updatePet(this,dt)
    if(this.flight)return this.fly(this.flight,dt)
    if(this.fight){
      this.keeper?.update(dt,this.hero,this.world,this.fight,this.release)
      this.fight.update(dt)
      if(!this.target?.mon.hp)this.target=this.fight.fighters.find(f=>f.side===1&&f.mon.hp>0)
      if(this.fight.result){
        // Finish playing the resolving spell before opening the rewards.
        this.endIn+=dt
        const returning=this.trial?.kind==='bond'&&this.fight.result==='win'
        if(returning&&this.endIn>=1.14&&this.endIn-dt<1.14)this.sound.play('evolve')
        if(this.endIn>=(returning?3.2:.7))this.finish(this.fight.result)
      }
      return
    }
    const hero=this.hero
    let dx=this.stick.x,dy=this.stick.y
    const held=(a:string,b:string)=>+(this.keys.has(a)||this.keys.has(b))
    const kx=held('d','arrowright')-held('a','arrowleft'),ky=held('s','arrowdown')-held('w','arrowup')
    if(kx||ky){
      const angle=keyboardHeading(kx,ky,this.keys.has('shift'))
      dx=cos(angle);dy=sin(angle)
      if(Math.abs(dx)<1e-6)dx=0
      if(Math.abs(dy)<1e-6)dy=0
    }
    const throttle=dx||dy?Math.min(1,Math.hypot(dx,dy)):1
    if(dx||dy){
      if(this.destination||this.pending||this.path.length){
        this.path.length=0;this.pending=this.destination=undefined;this.tracking=false
      }
      if(this.perspective){
        const u=dx,v=dy/tilt
        dx=u*cs+v*sn;dy=v*cs-u*sn
      }
    }
    while(this.path.length&&dist(hero,this.path[0])<1e-6)this.path.shift()
    if(this.path.length){dx=this.path[0].x-hero.x;dy=this.path[0].y-hero.y}
    hero.moving=false
    if(dx||dy){
      const ox=hero.x,oy=hero.y,len=Math.hypot(dx,dy)
      // A quick push-off into a run, with no slide when input stops.
      this.runSpeed+=(119*throttle-this.runSpeed)*(1-Math.exp(-dt*24))
      const step=Math.min(this.path.length?len:10,dt*this.runSpeed)
      const x=hero.x+dx/len*step,y=hero.y+dy/len*step
      const can=this.world.walkable
      if(can(x,y)){hero.x=x;hero.y=y;hero.moving=true}
      else if(Math.abs(dx)>.001&&can(x,hero.y)){hero.x=x;hero.moving=true}
      else if(Math.abs(dy)>.001&&can(hero.x,y)){hero.y=y;hero.moving=true}
      else this.path=[]
      const travel=Math.hypot(hero.x-ox,hero.y-oy)
      if(travel>1e-5){
        // Face the true direction of travel, including slides along scenery.
        const delta=Math.atan2(hero.y-oy,hero.x-ox)-hero.angle
        const turn=Math.atan2(sin(delta),cos(delta))
        hero.angle+=Math.max(-dt*24,Math.min(dt*24,turn))
      }else hero.moving=false
      hero.distance+=travel
      const stepAt=footstrike(hero.distance,travel)
      if(stepAt&&hero.moving){
        const deck=spans.some(a=>Math.abs(a.x-hero.x)<85&&Math.abs(a.y-hero.y)<33)
        this.sound.play(deck?'step-wood':'step')
        if(!deck&&!this.save.low){
          const {lateral,forward}=stepAt
          const x=hero.x+lateral*sin(hero.angle)+forward*cos(hero.angle)
          const y=hero.y-lateral*cos(hero.angle)+forward*sin(hero.angle)
          this.effects.push({kind:'step',source:{x:hero.x,y:hero.y},target:{x,y},age:0,life:.32,id:this.area})
        }
      }
    }
    if(!hero.moving)this.runSpeed=0
    if(!this.path.length)this.destination=undefined
    if(this.pending){
      if(dist(hero,this.pending)<('group' in this.pending?90:46))return this.interact(this.pending)
      if(!this.path.length){
        if(this.tracking){this.tracking=false;this.notify('Route blocked · Try another approach')}
        this.pending=undefined
      }
    }
    this.follow.update(hero,this.pet,this.world,dt)
    for(const w of this.wild){
      if(w.away>0){w.away=Math.max(0,w.away-dt);continue}
      const d=(w.x-hero.x)**2+(w.y-hero.y)**2
      if(d>620*620)continue
      if(d<155*155&&!(this.save.adventure.seen&1<<w.mon.id)){
        this.save.adventure.seen|=1<<w.mon.id
        if(!this.tracking)this.notify(nameOf(w.mon)+' discovered · Challenge at the Star Gate')
      }
      if(w===this.pending){w.moving=false;w.speed=0;continue}
      wander(w,hero,w.mon.id,this.world,dt,this.time)
    }
    // A tracked quest or a visit to town has its own destination. Honour
    // post-battle and landing grace for incidental encounters only.
    if(!this.tracking&&!this.pending&&this.time>this.grace){
      const nearest=this.nearestWild(62)
      if(nearest)return this.startBattle(nearest)
    }
    for(let i=0;i<circles.length;i++){
      if(this.save.survey&(1<<i))continue
      const [x,y]=circles[i]
      if((x-hero.x)**2+(y-hero.y)**2>55*55)continue
      this.save.survey|=1<<i
      const complete=this.surveyCount===circles.length
      const coins=complete?300:40
      this.save.coins+=coins
      this.fx('summon',{x,y},{x,y},.8,3);this.sound.play('beacon')
      this.notify('Stone compass '+this.surveyCount+'/'+circles.length+' · +'+coins+' coins')
      this.persist();this.render()
    }
    this.loot.forEach((a,i)=>{
      if(!this.save.loot.includes(i)&&dist(a,hero)<17){
        this.save.loot.push(i);this.sound.play('pickup')
        if(i%3){this.save.coins+=12;this.notify('Found 12 coins')}else{this.save.potions++;this.notify('Found a berry potion')}
        this.fx('summon',a,a,.4,1);this.persist();this.render()
      }
    })
    if(this.nextSave<this.time){this.nextSave=this.time+3;this.persist()}
    const c=this.contact?.name||''
    if(c!==this.lastContact){this.lastContact=c;this.render()}
  }
}
