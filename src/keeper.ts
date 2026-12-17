import {stats,type Battle,type Fighter} from './combat'
import {cs,sn,tilt,floor} from './depth'
import {clear} from './navigation'
import {dist,type Point,type World} from './world'
import type {Body} from './motion'

export const moves=['heal','buff','bolt','link'] as const
export type Spell=typeof moves[number]
export const spellInfo={
  heal:{name:'Mend',description:'Restore 35% team HP',cooldown:12,windup:.4,recovery:.42},
  buff:{name:'Rally',description:'Boost power and speed',cooldown:15,windup:.38,recovery:.44},
  bolt:{name:'Bolt',description:'Strike a vulnerable foe',cooldown:7,windup:.31,recovery:.34},
  link:{name:'Link',description:'Catch the targeted foe',cooldown:3,windup:.36,recovery:.48},
}
export const slots=3
export function loadSpells(value:unknown):Spell[]{
  if(!Array.isArray(value))return ['heal','bolt','link']
  return moves.filter(key=>value.includes(key)).slice(0,slots)
}
type Cast={spell:Spell,target:Fighter,age:number,released:boolean}
const {sin,cos,min,max,abs,atan2,exp}=Math
const hp=(f:Fighter)=>f.mon.hp/f.maxHP
const toward=(a:Point,b:Point)=>atan2(b.y-a.y,b.x-a.x)
function face(body:Body,angle:number,dt:number){
  const turn=angle-body.angle
  body.angle+=min(dt*15,max(-dt*15,atan2(sin(turn),cos(turn))))
}

/** The keeper is a noncombatant. Move on the same collision map as the
 * creatures, keeping a clear view of their projected formation. */
export class Keeper {
  cast?:Cast
  cooldown={heal:0,buff:0,bolt:0,link:0}
  private destination?:Point
  private nextPlan=0
  private vx:number
  private vy:number
  private delay=.62
  private elapsed=0
  private linked=false
  constructor(readonly spells:readonly Spell[],readonly preferred:Fighter,approach?:Body,speed=0){
    this.vx=approach?cos(approach.angle)*speed:0
    this.vy=approach?sin(approach.angle)*speed:0
  }

  private position(h:Body,units:Fighter[],world:World){
    const center={x:0,y:0}
    for(const f of units){center.x+=f.x/units.length;center.y+=f.y/units.length}
    const radius=units.length>3?155:118
    // Score open sightlines, side-on spacing and short approaches. An
    // obstructed arena (e.g. a bridge) can use a nearer or diagonal perch.
    const score=(p:Point)=>{
      const x=p.x-center.x,y=p.y-center.y
      const u=x*cs-y*sn,v=x*sn+y*cs
      let nearest=Infinity
      const z=floor(p.x,p.y)
      for(const f of units){
        const dx=p.x-f.x,dy=p.y-f.y
        nearest=min(nearest,Math.hypot(dx*cs-dy*sn,(dx*sn+dy*cs-z+floor(f.x,f.y))*tilt))
      }
      return min(90,nearest)*1.7-abs(abs(u)-radius)*.58-abs(v-14)*.29-dist(p,h)*.22
    }
    let best=score(h)+19,goal:Point|undefined
    const consider=(p:Point,bias=0)=>{
      const value=score(p)+bias
      if(value>best&&world.walkable(p.x,p.y)&&clear(world,h,p)){
        best=value;goal=p
      }
    }
    if(this.destination)consider(this.destination,14)
    for(const side of [-1,1])for(const fraction of [1,.75,1.22]){
      for(const depth of [12,66,-52,106,-96]){
        const u=side*radius*fraction
        consider({x:center.x+cs*u+sn*depth,y:center.y-sn*u+cs*depth})
      }
    }
    // Local escape directions for a narrow or concave corner.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      consider({x:h.x+cos(a)*53,y:h.y+sin(a)*53})
    }
    this.destination=goal
    this.nextPlan=.42
  }

  private decide(fight:Battle,units:Fighter[]):[Spell,Fighter]|undefined{
    const ready=(s:Spell)=>this.spells.includes(s)&&!this.cooldown[s]
    const allies=units.filter(a=>!a.side),foes=units.filter(a=>a.side)
    if(!allies.length||!foes.length)return
    const weakest=allies.reduce((a,b)=>hp(a)<hp(b)?a:b)
    const link=ready('link')&&!this.linked&&this.preferred.mon.hp>0
    if(link&&hp(this.preferred)<=.3)return ['link',this.preferred]
    if(ready('heal')&&(hp(weakest)<.61||allies.filter(a=>hp(a)<.77).length>=2))
      return ['heal',weakest]
    if(ready('buff')&&!fight.buffTime&&foes.some(f=>hp(f)>.34))
      return ['buff',allies.reduce((a,b)=>stats(a.mon).attack>stats(b.mon).attack?a:b)]
    if(ready('bolt')){
      const score=(f:Fighter)=>1-hp(f)+(f.markTime?.42:0)-(f.guardTime?.45:0)+(f===this.preferred?.19:0)
      const candidates=foes.filter(f=>!link||f!==this.preferred||hp(f)>.48)
      if(candidates.length)return ['bolt',candidates.reduce((a,b)=>score(a)>score(b)?a:b)]
    }
  }

  update(dt:number,h:Body,world:World,fight:Battle,release:(spell:Spell,target:Fighter)=>void){
    this.elapsed+=dt
    this.nextPlan-=dt
    this.delay-=dt
    for(const spell of this.spells)this.cooldown[spell]=max(0,this.cooldown[spell]-dt)
    h.moving=false
    if(!this.cast&&!fight.result){
      const units=fight.fighters.filter(u=>u.mon.hp>0)
      if(!units.length)return
      if(this.nextPlan<=0)this.position(h,units,world)
      const goal=this.destination
      const urgent=fight.linkTarget&&hp(fight.linkTarget)<=.3
      if(urgent||this.delay<=0&&(!goal||this.elapsed>1.16)){
        const decision=this.decide(fight,units)
        if(decision){
          const [spell,target]=decision
          this.cast={spell,target,age:0,released:false}
          this.vx=this.vy=0
        }else this.delay=.12
      }
      if(!this.cast){
        // Carry the last stride into the turn. Steer the velocity instead
        // of immediately sliding sideways or sprinting to the flank.
        const d=goal?dist(h,goal):0
        const rate=min(108,d*4.5)
        const angle=goal?toward(h,goal):h.angle
        const ease=1-exp(-dt*10)
        this.vx+=(cos(angle)*rate-this.vx)*ease
        this.vy+=(sin(angle)*rate-this.vy)*ease
        const x=h.x+this.vx*dt,y=h.y+this.vy*dt
        const step=Math.hypot(x-h.x,y-h.y)
        if(step>dt*3&&world.walkable(x,y)){
          face(h,atan2(this.vy,this.vx),dt)
          h.x=x;h.y=y;h.distance+=step;h.moving=true
          return
        }
        if(d<1)this.destination=undefined
        else if(step>dt*3){this.vx=this.vy=0;this.nextPlan=0}
        const target=this.preferred.mon.hp?this.preferred:units.find(u=>u.side)
        if(target)face(h,toward(h,target),dt)
        return
      }
    }
    const cast=this.cast
    if(!cast)return
    const {spell,target}=cast,info=spellInfo[spell]
    cast.age+=dt
    if(!cast.released){
      face(h,toward(h,target),dt)
      if(cast.age>=info.windup){
        cast.released=true
        // A heal during the wind-up can take a creature out of Link range.
        if(!fight.result&&target.mon.hp&&(spell!=='link'||hp(target)<=.3)){
          release(spell,target)
          this.cooldown[spell]=fight.spellCooldown(spell,info.cooldown)
          if(spell==='link')this.linked=true
        }
      }
    }
    if(cast.age>=info.windup+info.recovery){
      this.cast=undefined
      this.delay=.7
      this.nextPlan=0
    }
  }
}
