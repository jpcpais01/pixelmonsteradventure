import {cs,sn,tilt,spans} from './depth'
import {keyboardHeading} from './direction'
import { Battle,makeMon,stats,nameOf,awardXP,evolved,type Mon,type CombatEvent,type Fighter } from './combat'
import { Sound } from './audio'
import { World,dist,zone,river,width,type Point } from './world'
import { route,nearby } from './navigation'
import { sin,cos,random } from './pixels'
export const starters=[1,0,2].map((id,i)=>({x:(i-1)*74,y:i===1?66:54,mon:makeMon(id)}))
export const moves=['heal','buff','bolt','link'] as const
const wait=[12,15,7,3]
export const places=[
  {x:12,y:-99,name:'Visit market',panel:'shop'},
  {x:-174,y:-50,name:'Rest at the inn',panel:'inn'},
  {x:-662,y:-36,name:'Rest at the lodge',panel:'inn'},
  {x:-76,y:-13,name:'Read signpost',panel:'map'},
  {x:-17,y:380,name:'Read signpost',panel:'map'}
]
const habitats=[
  [-116,129,1,3],[96,154,1,1],[418,-26,1,2],[-355,4,1,0],[4,-245,1,5],
  [-280,313,2,0,3],[-66,475,2,2,1],[100,318,2,2],[5,585,3,3,2],
  [516,205,2,1,3],[741,39,2,4,2],[617,-183,2,1],[783,227,3,0,4],
  [474,436,3,2,5],[770,524,4,1,3,2],
  [-497,107,2,0,5],[-827,168,3,4,0],[-649,305,3,3,4,0],[-532,487,3,1,5],
  [-771,538,4,0,5],[-660,-210,3,5,4],[-360,-318,2,5],[-104,-455,3,4,3],
  [124,-357,3,5,2],[-556,-518,4,4,5],[-788,-391,4,0,3,5],[579,-398,4,4,5,3],[816,-550,5,4,5,1]
]
export type Wild=Point&{mon:Mon,home:Point,angle:number,group:number,away:number,moving:boolean,timer:number}
type Save={party:Mon[],pos:Point,coins:number,potions:number,wins:number,music:boolean,ambience:boolean,sfx:boolean,time:number,close:boolean,low:boolean,loot:number[],defeated:number[]}
export type Effect={kind:string,source:Point,target:Point,age:number,life:number,id:number,label?:string,special?:boolean}
export const saveKey='wildkin/1'
export class Game{
  sound=new Sound()
  world=new World()
  perspective=false
  time=0
  hero={x:0,y:0,angle:Math.PI/2,moving:false}
  pet={...this.hero}
  save:Save={party:[],pos:{x:0,y:0},coins:60,potions:3,wins:0,music:true,ambience:true,sfx:true,time:0,close:false,low:false,loot:[],defeated:[]}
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
  cooldown=[0,0,0,0]
  effects:Effect[]=[]
  shake=0
  castAt=-1
  lastStep=0;grace=0
  nextSave=0
  render=()=>{}
  notify=(_text:string)=>{}
  lastContact=''
  trail:Point[]=[]
  captureLog:string[]=[]
  constructor(){
    try{
      const data=JSON.parse(localStorage.getItem(saveKey)||'null')
      if(data?.party?.length)this.save={...this.save,...data,ambience:data.ambience??data.sfx??true}
    }catch{}
    Object.assign(this.hero,nearby(this.world,this.save.pos))
    this.sound.set(this.save.music,this.save.sfx,this.save.ambience)
    this.updateSoundscape()
    this.resetPet()
    const rand=random(480)
    habitats.forEach(([x,y,level,...ids],group)=>{
      ids.forEach((id,i)=>{
        const home=nearby(this.world,{x:x+((i%2)*2-1)*i*25,y:y+i*19})
        this.wild.push({...home,home,group,mon:makeMon(id,level),angle:1.6,away:this.save.defeated.includes(group)?40:0,timer:1+rand()*2,moving:false})
      })
    })
    while(this.loot.length<36){
      const x=rand()*1660-830,y=rand()*1100-550
      if(this.world.walkable(x,y)&&Math.abs(x-river(y))>width(y)+19)this.loot.push({x,y})
    }
  }
  private nextSoundscape=0
  private updateSoundscape(){
    const hour=(this.save.time/24+9)%24
    const offset=river(this.hero.y)-this.hero.x
    this.sound.scene(this.area,hour>=18||hour<6,Math.abs(offset)-width(this.hero.y),offset)
    this.nextSoundscape=this.time+.16
  }
  get party(){return this.save.party}
  get starter(){return !this.party.length}
  get level(){return 1+Math.floor(this.save.wins/3)}
  get area(){return zone(this.hero.x,this.hero.y)}
  persist(){
    if(this.fight||this.starter)return
    this.save.pos={x:this.hero.x,y:this.hero.y}
    this.save.defeated=[...new Set(this.wild.filter(w=>w.away>0).map(w=>w.group))]
    try{localStorage.setItem(saveKey,JSON.stringify(this.save))}catch{this.notify('Storage unavailable · progress is temporary')}
  }
  paneTo(name=''){
    this.pane=name;this.stop();this.render()
    if(name)this.sound.play('open')
  }
  stop(){this.keys.clear();this.path=[];this.stick={x:0,y:0};this.pending=undefined;this.hero.moving=false;this.pet.moving=false}
  select(i:number){this.selected=(i+3)%3;this.sound.play('tap');this.render()}
  choose(){
    this.party.push(starters[this.selected].mon)
    Object.assign(this.pet,starters[this.selected])
    this.trail=[{x:this.hero.x+(this.selected===0?-37:37),y:this.hero.y+5}]
    this.sound.play('summon')
    this.sound.play('call',this.party[0].id,0,.54)
    for(let a of starters)this.fx('summon',a,a,1,a.mon.id)
    this.persist();this.render()
    this.notify(nameOf(this.party[0])+' joined you · Tap a wild creature to meet it')
  }
  resetPet(){
    this.trail=[]
    const onBridge=spans.some(s=>Math.abs(s.x-this.hero.x)<85&&Math.abs(s.y-this.hero.y)<32)
    Object.assign(this.pet,nearby(this.world,{x:this.hero.x+42,y:this.hero.y+(onBridge?-4:7)}))
  }
  lead(i:number){
    if(this.party[i].hp<=0)return this.notify('Use a potion first')
    const m=this.party.splice(i,1)[0];this.party.unshift(m);this.detail=0
    this.sound.play('summon');this.sound.play('call',m.id,0,.44);this.fx('summon',this.pet,this.pet,.8,m.id)
    this.persist();this.paneTo()
  }
  healAll(){for(const m of this.party)m.hp=stats(m).hp;this.persist();this.sound.play('heal');this.paneTo();this.notify('All companions restored')}
  usePotion(i:number){
    const m=this.party[i]
    if(!this.save.potions||m.hp===stats(m).hp)return
    this.save.potions--;m.hp=stats(m).hp;this.sound.play('heal');this.persist();this.render()
  }
  get contact(){
    const at=this.hero
    const near=this.wild.filter(w=>!w.away&&dist(at,w)<99).sort((a,b)=>dist(at,a)-dist(at,b))[0]
    if(near)return {name:'Meet '+nameOf(near.mon),obj:near}
    const place=places.find(a=>dist(a,at)<49)
    if(place)return {name:place.name,obj:place}
    return undefined
  }
  interact(obj?:Point){
    if(this.pane==='encounter')return this.start()
    if(this.pane||this.fight)return
    if(this.starter)return this.choose()
    const target=obj??this.contact?.obj
    if(!target)return
    if('group' in target){
      const w=target as Wild
      if(w.away)return
      this.group=this.wild.filter(other=>other.group===w.group)
      this.team=[0];this.detail=this.group.indexOf(w);this.paneTo('encounter');this.sound.play('call',w.mon.id,0,.16)
    }else{
      const place=places.find(p=>p===target)
      if(place)this.paneTo(place.panel)
    }
  }
  go(to:Point,action=false){
    this.stop()
    if(action&&dist(this.hero,to)<('group' in to?100:49))return this.interact(to)
    this.path=route(this.world,this.hero,to)
    if(action)this.pending=to
  }
  start(){
    this.paneTo()
    this.cooldown.fill(0);this.captureLog=[]
    const size=this.team.length+this.group.length
    const radius=size>3?60:31
    const allies=this.team.map((index,i)=>{
      const pos=nearby(this.world,{x:this.hero.x+cos(i*2.09)*radius,y:this.hero.y+sin(i*2.09)*radius})
      this.fx('summon',this.hero,pos,.68,this.party[index].id)
      return {...pos,mon:this.party[index]}
    })
    const foes=this.group.map(w=>({x:w.x,y:w.y,mon:w.mon}))
    this.fight=new Battle(allies,foes,this.world.walkable,e=>this.combatFX(e),size>3?1.04:size===3?.82:.6)
    this.target=this.fight.fighters.find(f=>f.mon===foes[this.detail].mon)
    this.sound.battle(true);this.sound.play('summon')
    this.render()
  }
  get odds(){
    if(!this.target)return 0
    const m=this.target.mon,f=m.hp/stats(m).hp
    return f<=.3?100:Math.round(20+(1-f)*105)
  }
  cast(i:number){
    if(this.pane||this.fight?.result||this.cooldown[i]>0||!this.fight||!this.target)return
    let move=moves[i]
    if(move==='link'){
      const m=this.target.mon
      if(!m.hp)return
      this.sound.play('link')
      if(Math.random()*100<this.odds){
        this.fx('summon',this.target,this.target,.7,m.id)
        this.fx('link',this.target,this.hero,.55,m.id)
        const found=this.party.find(a=>a.id===m.id)
        if(found){
          this.save.coins+=25
          this.captureLog.push(nameOf(m)+' · +25 coins for a repeat link')
        }else{
          this.party.push({...m,hp:stats(m).hp})
          this.captureLog.push(nameOf(m)+' joined your team')
        }
        m.hp=0;this.notify(this.captureLog.at(-1)!);this.sound.play('capture',0,0,.29)
      }else{
        this.sound.play('fail',0,0,.25);this.notify('Link slipped · Weaken it first')
        this.fx('link',this.hero,this.target,.4,m.id)
      }
    }else{
      if(!this.fight.cast(move,this.target))return
      this.sound.play(move)
    }
    this.hero.angle=Math.atan2(this.target.y-this.hero.y,this.target.x-this.hero.x)
    this.castAt=this.time;this.cooldown[i]=wait[i];this.render()
  }
  fx(kind:string,source:Point,target:Point,life:number,id:number,label?:string,special=false){
    this.effects.push({kind,source:{x:source.x,y:source.y},target:kind==="attack"||kind==="bolt"?target:{x:target.x,y:target.y},age:0,life,id,label,special})
  }
  combatFX(e:CombatEvent){
    const {kind,source,target,amount,critical,duration,special}=e
    const pan=(a:Point)=>((a.x-this.hero.x)*cs-(a.y-this.hero.y)*sn)/185
    if(kind==='dodge')this.sound.play('dodge',0,pan(target))
    if(kind==='attack'||kind==='bolt'){
      this.fx(kind,kind==='bolt'?this.hero:source,target,Math.max(duration,.18),source.mon.id,'',special)
      if(kind==='attack')this.sound.play('attack',source.mon.id,pan(source))
    }else{
      const text=kind==='damage'?(critical?'Crit! ':'')+amount:kind==='dodge'?'Dodge':kind==='heal'?'+'+amount:kind==='buff'?'Power up':''
      this.fx(kind,source,target,.72,source.mon.id,text,critical)
      if(kind==='damage'){this.shake=critical?.16:.06;this.sound.play('hit',0,pan(target))}
    }
  }
  endIn=0
  result=''
  finish(outcome:string){
    if(this.fight?.result&&outcome==='flee')return
    this.endIn=0
    this.fight=null
    this.sound.battle(false)
    this.hero.moving=false
    const win=outcome==='win'
    for(const w of this.group){w.away=win?50:9;w.mon=makeMon(w.mon.id,w.mon.level);Object.assign(w,w.home)}
    if(win){
      this.save.wins++
      const xp=this.group.reduce((sum,w)=>sum+42+w.mon.level*8,0)
      let gained=0
      const rewards:string[]=[]
      for(let i of this.team){
        const m=this.party[i],old=m.level,oldName=nameOf(m)
        awardXP(m,xp);m.hp=Math.min(stats(m).hp,Math.max(1,m.hp)+Math.ceil(stats(m).hp*.34))
        if(nameOf(m)!==oldName){rewards.push(oldName+' evolved into '+nameOf(m)+'!');gained=2}
        else if(m.level>old){rewards.push(nameOf(m)+' reached Lv. '+m.level);gained=Math.max(1,gained)}
      }
      this.sound.play(gained===2?'evolve':'win')
      if(gained===1)this.sound.play('xp',0,0,1.55)
      this.save.coins+=10*this.group.length
      this.result=['+'+xp+' XP per fighter   ·   +'+10*this.group.length+' coins',...this.captureLog,...rewards].join('\n')
      this.fx('summon',this.hero,this.hero,1,this.party[0].id)
    }else{
      if(outcome==='lose'){
        this.sound.play('lose')
        Object.assign(this.hero,{x:0,y:0})
        for(const m of this.party)m.hp=stats(m).hp
      }else for(const m of this.party)m.hp=Math.max(1,m.hp)
      this.result=outcome==='lose'?'You returned to Willowbrook. Your team has recovered.':''
    }
    this.resetPet();this.target=undefined;this.persist()
    if(outcome!=='flee')this.paneTo(win?'win':'lose')
    else this.render()
  }
  update(dt:number){
    if(this.pane)return
    this.time+=dt
    this.save.time+=dt
    if(this.time>=this.nextSoundscape)this.updateSoundscape()
    this.shake=Math.max(0,this.shake-dt)
    for(let i=this.effects.length-1;i>=0;i--){
      const e=this.effects[i];e.age+=dt;if(e.age>e.life)this.effects.splice(i,1)
    }
    if(this.starter)return
    if(this.fight){
      this.fight.update(dt)
      for(let i=0;i<4;i++)this.cooldown[i]=Math.max(0,this.cooldown[i]-dt)
      if(!this.target?.mon.hp)this.target=this.fight.fighters.find(f=>f.side===1&&f.mon.hp>0)
      if(this.fight.result){
        // Finish playing the resolving spell before opening the rewards.
        this.endIn+=dt
        if(this.endIn>=.7)this.finish(this.fight.result)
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
    if(dx||dy){
      this.path=[];this.pending=undefined
      if(this.perspective){
        const u=dx,v=dy/tilt
        dx=u*cs+v*sn;dy=v*cs-u*sn
      }
    }
    while(this.path.length&&dist(hero,this.path[0])<.5)this.path.shift()
    if(this.path.length){dx=this.path[0].x-hero.x;dy=this.path[0].y-hero.y}
    hero.moving=false
    if(dx||dy){
      let len=Math.hypot(dx,dy)
      const step=Math.min(this.path.length?len:10,dt*119)
      const x=hero.x+dx/len*step,y=hero.y+dy/len*step
      hero.angle=Math.atan2(dy,dx)
      const can=this.world.walkable
      if(can(x,y)){hero.x=x;hero.y=y;hero.moving=true}
      else if(Math.abs(dx)>.001&&can(x,hero.y)){hero.x=x;hero.moving=true}
      else if(Math.abs(dy)>.001&&can(hero.x,y)){hero.y=y;hero.moving=true}
      else this.path=[]
      if(this.time-this.lastStep>.27&&hero.moving){
        const deck=spans.some(a=>Math.abs(a.x-hero.x)<85&&Math.abs(a.y-hero.y)<33)
        this.sound.play(deck?'step-wood':'step');this.lastStep=this.time
      }
      if(!this.trail.length||dist(this.trail.at(-1)!,hero)>5)this.trail.push({x:hero.x,y:hero.y})
    }
    if(this.pending){
      if(dist(hero,this.pending)<('group' in this.pending?90:46))return this.interact(this.pending)
      if(!this.path.length)this.pending=undefined
    }
    const pet=this.pet
    if(this.trail.length>1&&dist(pet,this.trail[0])<4)this.trail.shift()
    while(this.trail.length>9)this.trail.shift()
    const follow=this.trail[0]??hero
    pet.moving=dist(pet,hero)>42&&dist(pet,follow)>2
    if(pet.moving){
      pet.angle=Math.atan2(follow.y-pet.y,follow.x-pet.x)
      const d=Math.min(dt*151,dist(pet,follow))
      pet.x+=d*cos(pet.angle);pet.y+=d*sin(pet.angle)
    }else if(!hero.moving)pet.angle=hero.angle
    for(const w of this.wild){
      if(w.away>0){w.away=Math.max(0,w.away-dt);continue}
      const d=dist(w,hero)
      if(d>490)continue
      const id=w.mon.id
      w.timer-=dt
      if(w.timer<=0){
        w.moving=!w.moving
        w.timer=.6+Math.random()*(w.moving?1.5:2.6)
        w.angle=dist(w,w.home)>29?Math.atan2(w.home.y-w.y,w.home.x-w.x):Math.random()*6.28
      }
      if(d<70){
        w.moving=false;w.angle=Math.atan2(hero.y-w.y,hero.x-w.x)
        if(w.mon.level>=3&&d<38&&this.time>this.grace)return this.interact(w)
      }
      if(w.moving){
        let v=[26,16,19,25,14,9][id]*dt
        let a=w.angle+(id===4?sin(this.time*3)*.65:0)
        const x=w.x+cos(a)*v,y=w.y+sin(a)*v
        if(this.world.walkable(x,y)&&Math.hypot(x-w.home.x,y-w.home.y)<54){w.x=x;w.y=y}
        else w.angle+=Math.PI
      }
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
