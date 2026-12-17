import type {Game} from './game'
import type {Battle,Fighter} from './combat'
import type {Point} from './world'
import {glow,rect,line,type Ctx} from './pixels'
import {clear} from './navigation'
import {yaw} from './depth'
import {keeperCycle} from './runner'
import {petFrame} from './petArt'
export {petIcon} from './petArt'

export const pets=[
  {name:'Pipwing',price:0,color:'#ffb456',skill:'Feather rush',
    description:'A scarlet macaw that circles overhead and lands on your shoulder.',
    assist:'Fires a sun quill and cuts a fighter’s cooldowns by 1 second.'},
  {name:'Luma',price:240,color:'#74ffdc',skill:'Moon dew',
    description:'A lantern spirit that drifts beside you, trailing stardust.',
    assist:'Fires a moonbeam and restores 8% HP to the weakest fighter.'},
  {name:'Nib',price:210,color:'#f9a079',skill:'Acorn guard',
    description:'A woodland squirrel with a stash of enchanted acorns.',
    assist:'Slings an acorn and guards a threatened fighter for 2 seconds.'}
]

const {PI,min,max,cos,sin,atan2,hypot,exp}=Math
const TAU=2*PI
const orbit=13/3
const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
const release=.22,impact=.62
type Shot={age:number,foe:Fighter,friend?:Fighter}
type Trail=Point&{
  id:number,angle:number,cycle:number,running:boolean,age:number,air:number,
  fight:Battle|null,cooldown:number,shot?:Shot
}
type Project=(a:Point)=>Point&{scale:number}
const trails=new WeakMap<Game,Trail>()
function active(g:Game){
  const id=g.save.petId
  if(!pets[id]||!g.save.pets.includes(id)||g.flight||g.starter){
    trails.delete(g)
    return
  }
  let s=trails.get(g)
  if(!s||s.id!==id){
    s={id,x:g.hero.x,y:g.hero.y,angle:g.hero.angle,cycle:0,running:false,age:0,air:0,fight:null,cooldown:0}
    trails.set(g,s)
  }
  return s
}

// Prioritize unguarded foes. When a Link is underway the entire team
// stops short of a finishing hit, including an already airborne quill.
function opponent(g:Game,fight:Battle){
  let target:Fighter|undefined,best=-Infinity
  for(const f of fight.fighters){
    if(!f.side||!f.mon.hp||f===fight.linkTarget&&f.mon.hp<=1)continue
    const score=(f===g.target?1:0)+(f.markTime?.5:0)-(f.guardTime?1:0)-f.mon.hp/f.maxHP
    if(score>best){best=score;target=f}
  }
  return target
}

function support(g:Game,fight:Battle,id:number){
  let target:Fighter|undefined,best=-Infinity
  for(const f of fight.fighters){
    if(f.side||!f.mon.hp||g.time-g.battleStart<(f.landAt??0))continue
    const score=id===0?f.cooldowns.reduce((sum,t)=>sum+min(1,max(0,t)),0):
      1-f.mon.hp/f.maxHP-(id===2?f.guardTime:0)
    if(score>best){best=score;target=f}
  }
  if(!target)return
  const ally=target,mon=ally.mon
  if(id===1){
    const heal=min(ally.maxHP-mon.hp,Math.ceil(ally.maxHP*.08))
    if(heal<=0)return
    mon.hp+=heal
    g.fx('heal',g.hero,ally,.61,mon.id,'+'+heal,false,0,ally)
  }else{
    if(id===0){
      for(let i=0;i<3;i++)ally.cooldowns[i]=max(0,ally.cooldowns[i]-1)
    }else ally.guardTime=max(2,ally.guardTime)
    g.fx('buff',g.hero,ally,.55,mon.id,'',false,0,ally)
  }
  return ally
}

function assist(g:Game,s:Trail,dt:number){
  const fight=g.fight
  if(s.fight!==fight){
    s.shot=undefined
    s.cooldown=.97
    s.fight=fight
  }
  if(!fight||fight.result){
    s.shot=undefined
    return
  }
  s.cooldown-=dt
  if(s.cooldown<=0){
    const foe=opponent(g,fight)
    if(!foe)return
    s.shot={age:0,foe}
    s.cooldown=[5,5.8,5.6][s.id]
  }
  const shot=s.shot
  if(!shot)return
  if(!shot.foe.mon.hp&&shot.age<impact){
    const target=opponent(g,fight)
    if(!target){s.shot=undefined;return}
    shot.foe=target
  }
  const prev=shot.age
  shot.age+=dt
  if(prev<impact&&shot.age>=impact){
    fight.petStrike(shot.foe,[.56,.36,.48][s.id])
    shot.friend=support(g,fight,s.id)
  }
  if(shot.age>impact+.54)s.shot=undefined
}

// Nib changes sides only when terrain cuts off the shorter line.
// A small dead zone lets the squirrel stop instead of pacing in place.
function scurry(g:Game,s:Trail,dt:number){
  const h=g.hero
  if(hypot(h.x-s.x,h.y-s.y)>95){s.x=h.x;s.y=h.y}
  const angle=h.angle+1.85
  let goal:Point=h
  for(const turn of [0,1.3,2.52]){
    const pt={x:h.x+cos(angle+turn)*21,y:h.y+sin(angle+turn)*21}
    if(clear(g.world,h,pt)&&clear(g.world,s,pt)){goal=pt;break}
  }
  if(goal===h&&!clear(g.world,s,h)){
    s.x=h.x;s.y=h.y
  }
  const x=goal.x-s.x,y=goal.y-s.y,d=hypot(x,y)
  s.running=d>(s.running?.74:4.5)
  if(!s.running)return
  const step=min(d,dt*max(71,d*14)),k=step/d
  s.x+=x*k;s.y+=y*k
  s.cycle+=step/23
  const delta=atan2(y,x)-s.angle
  s.angle+=atan2(sin(delta),cos(delta))*(1-exp(-20*dt))
}

export function updatePet(g:Game,dt:number){
  const s=active(g)
  if(!s)return
  s.age+=dt
  assist(g,s,dt)
  if(s.id===2)scurry(g,s,dt)
  if(s.id===0){
    const t=s.age%13
    const takeoff=smooth((t-4.8)/.78)*smooth((9.7-t)/.91)
    s.air+=(max(g.fight?.86:0,takeoff)-s.air)*(1-exp(-7*dt))
  }
}

function twinkle(p:Ctx,x:number,y:number,r:number,color:string){
  rect(p,color,x-r,y,2*r+1,1)
  rect(p,color,x,y-r,1,2*r+1)
  rect(p,'#ffffde',x,y)
}

function projectile(p:Ctx,at:Project,s:Trail,x:number,y:number,low:boolean){
  const shot=s.shot!
  const color=pets[s.id].color
  const t=(shot.age-release)/(impact-release)
  if(t<0){
    glow(x,y,14,p,color,.65*(t+.55))
    return
  }
  if(t<1){
    const end=at(shot.foe),dx=end.x-x,dy=end.y-y-16*end.scale
    const arc=s.id===2?37:16
    for(let i=low?3:9;i>=0;i--){
      const u=max(0,t-i*.019),v=x+dx*u,w=y+dy*u-sin(u*PI)*arc
      p.globalAlpha=1-i/11
      if(i)rect(p,i>2?color:'#fff4c2',v-1,w-1,2,2)
      else{
        glow(v,w,11,p,color,.72)
        if(s.id===2){
          rect(p,'#763134',v-3,w-3,6,6)
          rect(p,'#ffb255',v-2,w-1,4,4)
          line(p,'#adff8d',v,w-4,v+3,w-6,2)
        }else if(s.id===1)twinkle(p,v,w,4,'#a2fff5')
        else{
          const a=atan2(dy-PI*arc*cos(PI*t),dx)
          line(p,'#ff6a35',v,w,v-9*cos(a),w-9*sin(a),3)
          line(p,'#fffebe',v,w,v-6*cos(a),w-6*sin(a),2)
        }
      }
    }
  }else if(shot.friend){
    const ally=at(shot.friend)
    for(let i=0;i<5;i++){
      const u=(shot.age-impact)/.54,a=TAU*i/5+u*.88
      p.globalAlpha=1-u
      twinkle(p,ally.x+15*cos(a),ally.y+6*sin(a)-24*u,1,color)
    }
  }
}

export function drawPet(g:Game,p:Ctx,at:Project,dark:number){
  const s=active(g)
  if(!s)return
  const h=g.hero,t=s.age,id=s.id
  const q=at(id===2?s:h),k=q.scale
  let x=0,lift=0,heading=h.angle+(g.perspective?yaw:0),moving=false,cycle=t*.62
  const cast=s.shot?sin(PI*min(1,s.shot.age/impact)):0
  if(id===0){
    const a=TAU*(t-4.8)/orbit
    x=-11.7+s.air*(11-30*cos(a))
    const bob=h.moving?1.57*cos(TAU*2*keeperCycle(h.distance)):.41*sin(t*3)
    lift=26.4+bob*(1-s.air)+s.air*(22+8*sin(a))+cast*4
    moving=s.air>.045
    if(moving){cycle=t*4.15;heading=atan2(-cos(a),sin(a))}
    else heading=PI-.68*sin(heading)-.26*cos(t*1.84)
  }else if(id===1){
    x=23+4*sin(2*t);lift=21+3.46*sin(2.84*t)+cast*4
    cycle=t*1.14
  }else{
    heading=s.angle+(g.perspective?yaw:0)
    moving=s.running
    if(moving)cycle=s.cycle
    lift=cast*5
  }
  const u=q.x+x*k,v=q.y-lift*k
  if(s.shot){
    const target=at(s.shot.foe)
    heading=atan2(target.y-q.y,target.x-u)
  }
  const frame=petFrame(id,heading,cycle,moving)
  p.save()
  p.imageSmoothingEnabled=false
  if(id!==0||s.air>.17){
    p.globalAlpha=(id===2?.52:id===1?.22:.16*s.air)*(1-.3*dark)
    p.fillStyle='#141428'
    p.beginPath()
    p.ellipse(u,q.y,7*k,2.84*k,0,0,TAU)
    p.fill()
    p.globalAlpha=1
  }
  if(id===1){
    glow(u,v-7*k,19*k,p,'#4ef9ed',.15+dark*.23)
    if(!g.save.low)for(let i=0;i<4;i++){
      const a=(t*.74+i*.25)%1
      p.globalAlpha=sin(a*PI)
      twinkle(p,u+12*k*sin(i*7+t),v+(a*21-12)*k,i%2,'#acffff')
    }
    p.globalAlpha=1
  }
  const scale=k*(id===0?.31:id===1?.36:.315)
  p.globalAlpha=1-dark*(id===1?.06:.16)
  p.drawImage(frame.image,u-frame.ox*scale,v-frame.oy*scale,frame.image.width*scale,frame.image.height*scale)
  p.globalAlpha=1
  if(s.shot)projectile(p,at,s,u,v-7*k,g.save.low)
  p.restore()
}
