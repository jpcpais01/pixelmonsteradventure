import type {Mon} from './combat'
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

// Travel uses simulation time. Acceleration and braking integrate a smooth
// velocity ramp, giving a constant ground speed along the middle of the arc.
export class Flight{
  age=0
  readonly duration:number
  readonly heading:number
  readonly bend:number
  readonly span:number
  readonly start:Point
  readonly dx:number
  readonly dy:number
  readonly depart=.74
  readonly settle=.83
  constructor(from:Point,readonly end:Point,readonly target:Point,readonly mount:Mon,readonly destination:string,readonly waypoint=false){
    this.start={x:from.x,y:from.y}
    this.dx=end.x-from.x;this.dy=end.y-from.y
    this.span=hypot(this.dx,this.dy)
    this.heading=Math.atan2(this.dy,this.dx)
    this.bend=Math.min(this.span*.084,104)*(this.dy>0?-1:1)
    this.duration=this.depart+this.settle+1.62+this.span/385
  }
  sample(age=this.age){
    const time=age-this.depart,remaining=this.duration-age-this.settle
    const ramp=.82
    const integrate=(seconds:number)=>{
      const t=Math.max(0,seconds)/ramp
      return t<1?ramp*t*t*t*(1-t*.5):seconds-ramp*.5
    }
    const travelTime=this.duration-this.depart-this.settle-ramp
    const progress=time<=remaining?integrate(time)/travelTime:1-integrate(remaining)/travelTime
    const arc=sin(PI*progress)*this.bend
    const x=this.start.x+progress*this.dx-arc*sin(this.heading)
    const y=this.start.y+progress*this.dy+arc*cos(this.heading)
    const angle=this.heading+Math.atan(PI*cos(PI*progress)*this.bend/this.span)
    const height=smooth((time+.11)/.93)*smooth((remaining+.1)/1.01)
    const speed=smooth(time/ramp)*smooth(remaining/ramp)
    const mount=smooth((time+.38)/.36)*smooth((remaining+.41)/.36)
    const spread=smooth((time+.6)/.49)*smooth((remaining+.65)/.49)
    // Long downstrokes for lift and braking, a stretched glide in between.
    const beats=(t:number)=>.96*Math.min(.94,t)
    const cycle=.78*time+beats(time)+beats(.94)-beats(remaining)
    return {x,y,angle,time,remaining,progress,height,speed,mount,spread,cycle}
  }
}
export type FlightPose=ReturnType<Flight['sample']>
