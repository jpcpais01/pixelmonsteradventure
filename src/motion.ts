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

// The navigation grid uses 8px cells. Check the actual ground more closely
// here: a rounded corner or a narrow bridge entrance can fall between cells.
function visible(world:World,a:Point,b:Point){
  const n=Math.ceil(dist(a,b)*2)
  for(let i=1;i<=n;i++){
    if(!world.walkable(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false
  }
  return true
}

// A clear line between grid cells can still nick a corner at pixel scale.
// Insert a short sidestep instead of following the bad segment repeatedly.
function corner(world:World,a:Point,b:Point){
  const length=dist(a,b)
  const nx=(a.y-b.y)/length,ny=(b.x-a.x)/length
  for(const offset of [2,-2,4,-4,8,-8,16,-16]){
    const mid={x:(a.x+b.x)*.5+nx*offset,y:(a.y+b.y)*.5+ny*offset}
    if(visible(world,a,mid)&&visible(world,mid,b))return mid
  }
}

export class Follow {
  private trail:Point[]=[]
  private speed=0
  private detour:Point[]=[]
  private lastPath=0
  private stalled=0
  private separated=0

  reset(){
    this.trail.length=this.detour.length=0
    this.speed=this.lastPath=this.stalled=this.separated=0
  }

  // Last resort for an invalid spawn, disconnected terrain or a warp. Pick
  // a reachable spot behind the hero. A recall isn't a walking stride.
  private recall(hero:Body,pet:Body,world:World){
    this.reset()
    pet.angle=hero.angle
    pet.moving=false
    for(const radius of [46,32,16,0]){
      for(const offset of [0,1,-1,2,-2,3,-3,4]){
        const a=hero.angle+offset*Math.PI/4
        const point={x:hero.x-cos(a)*radius,y:hero.y-sin(a)*radius}
        if(world.walkable(point.x,point.y)&&visible(world,hero,point)){
          pet.x=point.x
          pet.y=point.y
          return
        }
      }
    }
  }

  update(hero:Body,pet:Body,world:World,dt:number){
    pet.moving=false
    if(!world.walkable(pet.x,pet.y))return this.recall(hero,pet,world)
    const trail=this.trail
    const last=trail.at(-1)
    const step=last?dist(hero,last):0
    // A relocation isn't a walkable segment. Interpolating through it can
    // pin the formation target to the wrong side of a river indefinitely.
    if(step>46)return this.recall(hero,pet,world)
    if(!last||step>=.5)trail.push({x:hero.x,y:hero.y})
    // Never discard the path around a bend just because the hero passed it.
    // Keep unreached samples until the follower has a clear shortcut.
    if(trail.length>512)trail.shift()
    let target:Point=hero,gap=46
    let before=0
    for(let i=trail.length-1;i>=0;i--){
      const point=trail[i],length=dist(target,point)
      if(length>=gap){
        target={x:target.x+(point.x-target.x)*gap/length,y:target.y+(point.y-target.y)*gap/length}
        if(!world.walkable(target.x,target.y))target=trail[i+1]??hero
        before=i
        gap=0
        break
      }
      gap-=length
      target=point
    }
    // Ease into formation from a fresh spawn, but don't settle through a wall.
    if(gap>0){
      const offset=dist(pet,target)
      const u=min(1,gap/max(.001,offset))
      const goal={x:target.x+(pet.x-target.x)*u,y:target.y+(pet.y-target.y)*u}
      if(visible(world,target,goal))target=goal
    }
    const error=dist(pet,target)
    if(error<.22){
      this.speed=this.stalled=this.separated=0
      this.detour.length=0
      if(before)trail.splice(0,before)
      return
    }

    this.lastPath-=dt
    const direct=visible(world,pet,target)
    this.separated=(!direct||dist(hero,pet)>180)?this.separated+dt:0
    if(this.stalled>.65||this.separated>2)return this.recall(hero,pet,world)

    let reached=before
    if(!direct){
      // Look back along the precise route, including tight bends that the
      // coarser navigation grid cannot represent.
      while(reached>=0&&!visible(world,pet,trail[reached]))reached--
      if(reached>=0&&dist(pet,trail[reached])>.2){
        target=trail[reached]
        this.detour.length=0
      }else{
        // A new leader can spawn away from the trail. Rate-limit even failed
        // searches, and never steer into a blocked first grid waypoint.
        if(this.lastPath<=0){
          this.detour=route(world,pet,target)
          this.lastPath=.2
        }
        while(this.detour.length&&dist(pet,this.detour[0])<.3)this.detour.shift()
        let next=this.detour[0]
        if(next&&!visible(world,pet,next)){
          const via=corner(world,pet,next)
          if(via)this.detour.unshift(via)
          else this.detour.length=0
          next=this.detour[0]
        }
        if(!next){
          this.stalled+=dt
          return
        }
        reached=0
        target=next
      }
    }else{
      this.detour.length=0
      this.lastPath=0
    }

    const desired=min(164,error*14)
    this.speed+=(desired-this.speed)*(1-Math.exp(-dt*23))
    const dx=target.x-pet.x,dy=target.y-pet.y
    const frac=min(1,this.speed*dt/hypot(dx,dy))
    const x=pet.x+dx*frac,y=pet.y+dy*frac
    if(!world.walkable(x,y)){
      this.stalled+=dt
      return
    }
    if(reached>0)trail.splice(0,reached)
    this.stalled=0
    pet.angle=turn(pet.angle,atan2(dy,dx),dt*16)
    move(pet,x,y)
  }
}

const pace=[43,29,32,41,26,21,56,22,37,48,31,32,55,34,23,39,26,38,25,42,49,29],turnRate=[5.7,3.8,4.7,3.5,4.2,2.7,6.1,3.8,2.9,4.2,3.1,2.9,4.4,4.1,3.5,4.6,2.4,3.2,3.1,5.1,3.7,2.8]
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
      const weave=(id===17?.32:id===19?.51:id===13?.40:id===12?.23:id===8?.35:id===4?.42:id===3?.24:id===2?.18:0)*sin(3*time+w.home.x)*min(1,length/20)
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
