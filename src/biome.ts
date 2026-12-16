import {random} from './pixels'

/** Art-only habitat weights. Quest regions and the walkable map stay exact.
 * Four nibbles store Amberwood, Ridge, Bloomfen and Mistwater coverage out
 * of 15. The remaining coverage belongs to the village's common meadow. */
const {floor,round,max,min}=Math
const smooth=(t:number)=>t*t*(3-2*t)
const fringe=(distance:number,radius:number)=>smooth(max(0,min(1,.5+.5*distance/radius)))
const seed=random(42073)
const values=Float32Array.from({length:128*128},()=>seed()*2-1)
function noise(x:number,y:number){
  const u=floor(x),v=floor(y)
  const a=smooth(x-u),b=smooth(y-v)
  const left=u&127,right=(u+1)&127,top=(v&127)<<7,bottom=((v+1)&127)<<7
  return (values[left+top]*(1-a)+values[right+top]*a)*(1-b)+
         (values[left+bottom]*(1-a)+values[right+bottom]*a)*b
}

export function cover(x:number,y:number,riverX:number){
  // The valley meanders at a larger scale than its individual stands of
  // trees. Break the contour again at the scale of a single grass patch.
  const drift=noise(x/142,y/138)*72+noise(x/66+20,y/64)*41
  const stand=noise(x/35,y/32+7)*25+noise(x/15+8,y/13)*12
  const edge=noise(x/106-37,y/92)*64
  const west=fringe(-420-x+drift+stand,161)
  const high=fringe(-290-y+edge-stand,139)
  const east=fringe(x-riverX+stand*.4,109)
  const south=fringe(y-246+drift*.75+edge*.38+stand,135)
  const amber=round(15*west)
  const ridge=round((15-amber)*high)
  const meadow=round((15-amber-ridge)*east)
  const marsh=round((15-amber-ridge-meadow)*south)
  return amber|(ridge<<4)|(meadow<<8)|(marsh<<12)
}

// A coordinate-stable draw, independent of the object-placement generator.
export function variation(x:number,y:number){
  let n=Math.imul(round(x),73856093)^Math.imul(round(y),19349663)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export function species(key:number,sample:number){
  let t=sample*15
  for(let i=1;i<=4;i++){
    t-=key&15
    if(t<0)return i
    key>>>=4
  }
  return 0
}

export function turf(key:number,sample:number){
  const amber=key&15,pine=(key>>>4)&15
  // Pale oat grass and olive seed heads share the warmer forest edge.
  const warm=amber+sample*4-2
  if(amber>0&&warm>2&&warm<13)return warm>8?6:5
  if(pine>0&&pine+sample*4>5&&pine+sample*4<14)return 7
  const family=species(key,sample)
  return family===3?4:family===4?3:family
}

/** Mix whole eight-tone ramps at once, then reuse the result at every
 * detail level. A warmer middle tone keeps mixed ochres out of grey. */
export function blendRamp(key:number,ramps:number[][],out:Uint32Array){
  const weights=[0,key&15,(key>>>4)&15,(key>>>8)&15,key>>>12]
  weights[0]=15-weights[1]-weights[2]-weights[3]-weights[4]
  const gold=weights[1]*(15-weights[1])/56
  for(let i=0;i<8;i++){
    let r=0,g=0,b=0
    for(let j=0;j<5;j++){
      const c=ramps[j][i],w=weights[j]
      r+=(c&255)*w;g+=((c>>>8)&255)*w;b+=((c>>>16)&255)*w
    }
    const lift=gold*(i+2)
    out[8*key+i]=0xff000000|round(r/15+lift*1.6)|(round(g/15+lift*1.4)<<8)|(round(b/15-lift)<<16)
  }
}
