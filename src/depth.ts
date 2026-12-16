import {coastCliff,shore} from './coast'
import {river,width,type Point} from './world'
const {abs,min,max,sin,cos}=Math
const smooth=(n:number)=>{const a=min(1,max(0,n));return a*a*(3-2*a)}
export const tilt=Math.SQRT1_2
export const yaw=-14*Math.PI/180
export const cs=cos(yaw),sn=sin(yaw),focal=940
export const spans=[{x:246,y:7},{x:Math.round(river(399)),y:399}]
export function elevation(x:number,y:number){
  const bank=abs(x-river(y))-width(y)
  const flatTown=smooth((max(abs(x)*.7,abs(y))-168)/120)
  const h=flatTown*(13*sin(x/86+y/139)+12*cos(y/56)+5*sin(x/48-y/34)
    +smooth((-y-235)/75)*38+smooth((-y-415)/72)*42
    +smooth((-x-360)/52)*26)
  if(x>840){
    const cliff=coastCliff(y)
    const land=smooth((shore(y)-x)/(58-31*cliff))
    const hills=15+11*sin(x/94+y/105)+8*cos(y/67)+34*smooth((-y-237)/160)
    const coast=-12+land*(12+hills*(1-smooth((x-1400)/200))+(6+23*cliff)*smooth((x-1415)/155))
    return h+(coast-h)*smooth((x-840)/185)
  }
  // Smooth approaches to both crossings, with a lowered river bed.
  return (h*smooth((bank-10)/96))-30*smooth((9-bank)/13)-16*smooth(-bank/32)
}
export function floor(x:number,y:number){
  for(const a of spans){
    const u=(x-a.x)/85
    if(abs(u)<=1&&abs(y-a.y)<=34)return 15*(1-u*u)
  }
  return elevation(x,y)
}
export class Lens{
  cx=0;cy=0;cz=0;w=1;h=1
  focus(x:number,y:number,w:number,h:number){
    this.cx=x;this.cy=y;this.cz=floor(x,y);this.w=w;this.h=h
  }
  project(x:number,y:number,z=floor(x,y)){
    const u=x-this.cx,v=y-this.cy,d=sn*u+cs*v,b=z-this.cz
    const scale=focal/(focal-tilt*(d+b))
    return {x:this.w*.5+(cs*u-sn*v)*scale,y:this.h*.5+tilt*(d-b)*scale,scale}
  }
  unproject(x:number,y:number):Point{
    // Ray/height-field intersection, stepping down from the highest landscape.
    const u=x-this.w*.5,v=(y-this.h*.5)/tilt
    let lo=-52,hi=155,wx=0,wy=0
    for(let i=0;i<15;i++){
      const z=(lo+hi)*.5,b=z-this.cz
      const f=(focal-2*b*tilt)/(focal+v*tilt)
      const d=v*f+b
      wx=this.cx+cs*u*f+sn*d;wy=this.cy-sn*u*f+cs*d
      if(floor(wx,wy)>z)lo=z
      else hi=z
    }
    return {x:wx,y:wy}
  }
}
