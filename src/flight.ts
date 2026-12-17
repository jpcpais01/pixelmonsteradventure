import type {Mount} from './mounts'
import type {Point,World} from './world'

const {sin,cos,hypot,PI}=Math
export const flightRange=700,mapFlightRange=500
const smooth=(value:number)=>{
  const t=Math.max(0,Math.min(1,value))
  return t*t*(3-2*t)
}

// Look for a clearing on the approach side. Keep the pack visible beyond
// the rider and leave room for the returning leader and a landing flare.
export function landing(world:World,from:Point,target:Point,pack:boolean){
  const approach=Math.atan2(from.y-target.y,from.x-target.x)
  let best:Point|undefined,score=-Infinity
  for(const radius of pack?[72,56,40]:[34,23,12])for(let i=0;i<16;i++){
    const a=approach+i*PI/8,x=target.x+cos(a)*radius,y=target.y+sin(a)*radius
    if(!world.walkable(x,y))continue
    let value=cos(a-approach)*3+radius*.04
    for(let n=0;n<8;n++){
      if(world.walkable(x+cos(n*PI/4)*16,y+sin(n*PI/4)*16))value++
    }
    for(const prop of world.blockers){
      if(Math.abs(prop.x-x)<prop.w*.38+12&&prop.y>y-13&&prop.y<y+prop.h*.8)value-=5
    }
    if(value>score){best={x,y};score=value}
  }
  return best
}

// Follow the collision-checked path exactly. Use a short chord around each
// point for the heading so the rider looks into a turn before reaching it.
class Trail{
  readonly marks=[0]
  readonly length:number
  constructor(readonly path:Point[]){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      this.marks.push(this.marks[i-1]+hypot(b.x-a.x,b.y-a.y))
    }
    this.length=this.marks.at(-1)!
  }
  at(distance:number){
    const d=Math.min(this.length,Math.max(0,distance))
    let i=1
    while(this.marks[i]<d)i++
    const a=this.path[i-1],b=this.path[i]
    const t=(d-this.marks[i-1])/(this.marks[i]-this.marks[i-1]||1)
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
  }
}

export class Flight{
  age=0
  readonly duration:number
  readonly heading:number
  readonly bend:number
  readonly span:number
  readonly start:Point
  readonly dx:number
  readonly dy:number
  readonly depart:number
  readonly settle:number
  readonly trail?:Trail
  constructor(from:Point,readonly end:Point,readonly target:Point,readonly mount:Mount,readonly destination:string,readonly waypoint=false,path?:Point[]){
    this.start={x:from.x,y:from.y}
    if(path)this.trail=new Trail([this.start,...path])
    this.dx=end.x-from.x;this.dy=end.y-from.y
    this.span=this.trail?.length??hypot(this.dx,this.dy)
    this.heading=Math.atan2(this.dy,this.dx)
    this.bend=Math.min(this.span*.084,104)*(this.dy>0?-1:1)
    this.depart=path?.7:1.04
    this.settle=path?.7:1.08
    this.duration=this.depart+this.settle+(path?.64+this.span/245:1.68+this.span/385)
  }
  sample(age=this.age){
    const time=age-this.depart,remaining=this.duration-age-this.settle
    const land=!!this.trail
    const ramp=land?.59:1.09
    const integrate=(seconds:number)=>{
      const t=Math.max(0,seconds)/ramp
      return t<1?ramp*t*t*t*(1-t*.5):seconds-ramp*.5
    }
    const travelTime=this.duration-this.depart-this.settle-ramp
    const progress=time<=remaining?integrate(time)/travelTime:1-integrate(remaining)/travelTime
    const arc=sin(PI*progress)*this.bend
    let x=this.start.x+progress*this.dx-arc*sin(this.heading)
    let y=this.start.y+progress*this.dy+arc*cos(this.heading)
    let angle=this.heading+Math.atan(PI*cos(PI*progress)*this.bend/(this.span||1))
    const distance=progress*this.span
    if(this.trail){
      const p=this.trail.at(distance)
      const prev=this.trail.at(distance-21),next=this.trail.at(distance+26)
      x=p.x;y=p.y;angle=Math.atan2(next.y-prev.y,next.x-prev.x)
    }
    const speed=smooth(time/ramp)*smooth(remaining/ramp)
    const board=land?.43:.69
    const mount=smooth((time+board)/.36)*smooth((remaining+board)/.36)
    const spread=smooth(age/.36)*smooth((this.duration-age)/.36)
    // Spring out of the crouch. Descend on a longer glide, arrest the
    // descent with a flare, then flex the legs to absorb the last drop.
    const rise=Math.min(1,Math.max(0,time/1.26)),fall=Math.min(1,Math.max(0,remaining/1.53))
    const height=land?0:(smooth(rise)+.62*rise*(1-rise)**2)*(smooth(fall)+.29*fall*(1-fall)**2)
    const load=smooth((time+.44)/.28)*(1-smooth((time+.16)/.22))
    const absorb=smooth((.06-remaining)/.19)*smooth((remaining+.54)/.41)
    const crouch=load+absorb
    const extension=1-smooth(time/.47)*smooth(remaining/.64)
    const fold=1-smooth((time+.54)/.48)*smooth((remaining+.65)/.64)
    const pitch=.2*load-.26*smooth((time+.18)/.28)*smooth((1-time)/.94)
      -.32*smooth((1.13-remaining)/.61)*smooth((remaining+.1)/.49)+.13*absorb
    // Match the stroke to both contacts regardless of journey length.
    const beats=(t:number)=>.9*t+.96*Math.min(.92,t)
    const end=beats(this.span/385+1.68)
    const cycle=land?distance/85:beats(Math.max(-.54,time+Math.min(0,remaining+.65)))-.16+smooth(progress)*(Math.round(end-.38)+.38-end)
    // The saddle approaches from the side as the keeper vaults aboard.
    const offset=(time<remaining?-1:1)*14*(1-mount)
    return {offset,x,y,angle,time,remaining,progress,height,speed,mount,spread,cycle,crouch,extension,fold,pitch,land}
  }
}
export type FlightPose=ReturnType<Flight['sample']>
