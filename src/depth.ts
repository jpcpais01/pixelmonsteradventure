import {basaltHeight,heat} from './volcanic'
import {crossings} from './bounds'
import {coastCliff,shore} from './coast'
import {river,width,type Point} from './world'
const {abs,min,max,sin,cos}=Math
const smooth=(n:number)=>{const a=min(1,max(0,n));return a*a*(3-2*a)}
export const fieldPitch=50
export const tilt=sin(fieldPitch*Math.PI/180)
export const yaw=-14*Math.PI/180
export const cs=cos(yaw),sn=sin(yaw),focal=940
export const spans=crossings.map(y=>({x:y===7?246:Math.round(river(y)),y}))
export function elevation(x:number,y:number){
  if(y<=1112)return oldHeight(x,y)
  const h=basaltHeight(x,y)
  if(y>=1296)return h
  return h+(oldHeight(x,y)-h)*(1-heat(x,y))
}
function oldHeight(x:number,y:number){
  const bank=abs(x-river(y))-width(y)
  const flatTown=smooth(max(-x-560,x-240,abs(y)-275)/112)
  // Stagger the two highland shelves. A gentler bend below each shelf
  // lets the foothills interleave with the mixed stands on the slopes.
  const north=-y+39*sin(x/172)+18*sin(x/86+y/164)
  const west=-x-48*sin((y+310)/186)+19*cos(y/87+x/175)
  const h=flatTown*(13*sin(x/86+y/139)+12*cos(y/56)+5*sin(x/48-y/34)
    +smooth((north-232)/106)*38+smooth((north-405)/102)*42
    +smooth((west-339)/96)*26
    +smooth((west-1010)/230)*(20+15*cos(y/138)+12*sin(x/86))
    +smooth((y-680+53*sin(x/199))/170)*(25+13*cos(x/109)))

  if(x>840){
    const cliff=coastCliff(y)
    const land=smooth((shore(y)-x)/(58-31*cliff))
    const hills=15+11*sin(x/94+y/105)+8*cos(y/67)+34*smooth((-y-237)/160)
    const coast=-12+land*(12+hills*(1-smooth((x-1400)/200))+(6+23*cliff)*smooth((x-1415)/155))
    return h+(coast-h)*smooth((x-840)/(215+37*sin(y/118)))
  }
  // Smooth approaches to the crossings, with a lowered river bed.
  return (min(145,h)*smooth((bank-10)/96))-30*smooth((9-bank)/13)-16*smooth(-bank/32)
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
  pitchSin=tilt;pitchCos=cos(fieldPitch*Math.PI/180)
  pitch(degrees:number){
    const radians=degrees*Math.PI/180
    this.pitchSin=sin(radians);this.pitchCos=cos(radians)
  }
  focus(x:number,y:number,w:number,h:number){
    this.cx=x;this.cy=y;this.cz=floor(x,y);this.w=w;this.h=h
  }
  project(x:number,y:number,z=floor(x,y)){
    const u=x-this.cx,v=y-this.cy,d=sn*u+cs*v,b=z-this.cz
    const scale=focal/(focal-this.pitchCos*d-this.pitchSin*b)
    return {x:this.w*.5+(cs*u-sn*v)*scale,y:this.h*.5+(this.pitchSin*d-this.pitchCos*b)*scale,scale}
  }
  unproject(x:number,y:number):Point{
    // Ray/height-field intersection, stepping down from the highest landscape.
    const u=x-this.w*.5,v=(y-this.h*.5)/this.pitchSin
    let lo=-52,hi=155,wx=0,wy=0
    for(let i=0;i<15;i++){
      const z=(lo+hi)*.5,b=z-this.cz
      const f=(focal-b/this.pitchSin)/(focal+v*this.pitchCos)
      const d=v*f+b*this.pitchCos/this.pitchSin
      wx=this.cx+cs*u*f+sn*d;wy=this.cy-sn*u*f+cs*d
      if(floor(wx,wy)>z)lo=z
      else hi=z
    }
    return {x:wx,y:wy}
  }
}
