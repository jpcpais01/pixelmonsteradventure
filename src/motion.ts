import {dist,type Point,type World} from './world'
import {clear,route} from './navigation'

export type Body=Point&{angle:number,moving:boolean,distance:number}
export type Roamer=Body&{home:Point,timer:number,goal?:Point,speed:number,watching:boolean}

const {atan2,cos,sin,min,max,hypot}=Math
function turn(a:number,b:number,limit:number){
  const arc=atan2(sin(b-a),cos(b-a))
  return a+min(limit,max(-limit,arc))
}
function move(body:Body,x:number,y:number){
  const step=hypot(body.x-x,body.y-y)
  body.moving=step>1e-5
  body.distance+=step
  body.x=x;body.y=y
}

export class Follow {
  // History from the most recent bend back along the player's actual route.
  // The target slides between samples, including on frames with no new sample.
  private trail:Point[]=[]
  private speed=0
  private detour:Point[]=[]
  private lastPath=0
  reset(){
    this.trail.length=this.detour.length=0
    this.speed=this.lastPath=0
  }
  update(hero:Body,pet:Body,world:World,dt:number){
    const trail=this.trail
    if(!trail.length)trail.push({x:hero.x,y:hero.y})
    let target:Point=hero,gap=46
    for(let i=trail.length-1;i>=0;i--){
      const point=trail[i],length=dist(target,point)
      if(length>=gap){
        target={x:target.x+(point.x-target.x)*gap/length,y:target.y+(point.y-target.y)*gap/length}
        if(i)trail.splice(0,i)
        gap=0
        break
      }
      gap-=length
      target=point
    }
    if(dist(hero,trail.at(-1)!)>=2.5)trail.push({x:hero.x,y:hero.y})
    // At spawn, ease from the companion's actual position into formation.
    if(gap>0){
      const offset=dist(pet,target)
      const u=min(1,gap/Math.max(.001,offset))
      target={x:target.x+(pet.x-target.x)*u,y:target.y+(pet.y-target.y)*u}
    }
    const error=dist(pet,target)
    pet.moving=false
    if(error<.22){
      this.speed=0
      this.detour.length=0
      return
    }
    // A bend around an obstacle can put the continuous target behind a corner.
    this.lastPath-=dt
    if(!clear(world,pet,target)){
      if(this.lastPath<=0||!this.detour.length){
        this.detour=route(world,pet,target)
        this.lastPath=.18
      }
      while(this.detour.length&&dist(pet,this.detour[0])<1)this.detour.shift()
      const next=this.detour[0]
      if(!next)return
      target=next
    }else this.detour.length=0
    const desired=min(164,error*14)
    this.speed+= (desired-this.speed)*(1-Math.exp(-dt*23))
    const dx=target.x-pet.x,dy=target.y-pet.y
    const frac=min(1,this.speed*dt/hypot(dx,dy))
    const x=pet.x+dx*frac,y=pet.y+dy*frac
    if(world.walkable(x,y)){
      pet.angle=turn(pet.angle,atan2(dy,dx),dt*16)
      move(pet,x,y)
    }else this.lastPath=0
  }
}

const pace=[43,29,32,41,26,21],turnRate=[5.7,3.8,4.7,3.5,4.2,2.7]
export function wander(w:Roamer,hero:Point,id:number,world:World,dt:number,time:number){
  const d=dist(w,hero)
  w.watching=d<(w.watching?82:68)
  w.timer-=dt
  if(w.watching){
    w.goal=undefined
    w.timer=.44
    w.angle=turn(w.angle,atan2(hero.y-w.y,hero.x-w.x),dt*turnRate[id])
  }else if(w.timer<=0){
    w.goal=undefined
    for(let attempt=0;attempt<6;attempt++){
      const a=Math.random()*Math.PI*2,r=23+Math.random()*29
      const goal={x:w.home.x+cos(a)*r,y:w.home.y+sin(a)*r}
      if(dist(goal,w)>22&&clear(world,w,goal)){w.goal=goal;break}
    }
    w.timer=w.goal?6:1
  }
  let speed=0
  if(w.goal){
    const length=dist(w,w.goal)
    if(length<3){
      w.goal=undefined
      w.timer=.95+Math.random()*2.2
    }else{
      const weave=(id===4?.42:id===3?.24:id===2?.18:0)*sin(3*time+w.home.x)*min(1,length/20)
      const theta=atan2(w.goal.y-w.y,w.goal.x-w.x)+weave
      w.angle=turn(w.angle,theta,dt*turnRate[id])
      speed=min(length*5,pace[id])*max(0,cos(theta-w.angle))
    }
  }
  w.speed+=(speed-w.speed)*(1-Math.exp(-dt*10))
  w.moving=false
  if(w.speed<1.6)return
  const x=w.x+cos(w.angle)*dt*w.speed,y=w.y+sin(w.angle)*dt*w.speed
  if(world.walkable(x,y)&&hypot(x-w.home.x,y-w.home.y)<57)move(w,x,y)
  else { w.goal=undefined;w.timer=.8;w.speed=0 }
}
