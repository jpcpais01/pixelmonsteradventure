import {random} from './pixels'

/** Each nibble holds one habitat's share of a patch out of 15. Unused
 * weight is village grass. Keep navigation and save regions independent. */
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
  // Warp both axes at valley, hillside and grove scale. The snow line
  // follows the high spine westward, while wet grass reaches up the banks.
  const u=x+.19*y,v=y-.26*x
  const ridge=noise(u/340,v/255)*184+noise(x/123-9,y/97)*80
  const hollow=noise(u/292+19,v/219)*156+noise(x/93,y/121-13)*69
  const stand=noise(u/49,v/43+17)*34+noise(x/19+8,y/17)*14
  const basin=max(0,1-Math.abs(x-riverX)/390)
  const north=-y+hollow+stand-112*basin+min(160,max(0,-x-580)*.17)
  const wet=y+.64*ridge-.38*hollow-stand+174*basin-max(0,-x-850)*.12
  const west=-x+ridge+stand-105*Math.sin((y+310)/186)
  // Layer in order of exposure. At junctions several habitats coexist
  // instead of choosing a single dominant climate along a diagonal.
  const silver=round(15*fringe(north-806,305))
  let left=15-silver
  const reeds=round(left*fringe(wet-806,324))
  left-=reeds
  const pine=round(left*fringe(north-357-max(0,-x-465)*.32,225))
  left-=pine
  const copper=round(left*fringe(west-1175,340))
  left-=copper
  const amber=round(left*fringe(west-479,234))
  left-=amber
  const marsh=round(left*fringe(wet-355,210)*(1-fringe(x-riverX-45,263)))
  const bloom=round((left-marsh)*fringe(x-riverX+stand+.38*ridge,178))
  return amber|(pine<<4)|(bloom<<8)|(marsh<<12)|(silver<<16)|(copper<<20)|(reeds<<24)
}

export const coastEnd=1200
export function coastal(x:number,y:number){
  if(x<=840)return 0
  if(x>=coastEnd)return 1
  const t=(x-840)/(coastEnd-840)
  const fold=noise(x/147,y/168)*.39+noise(x/76,y/56+28)*.18+noise(x/22,y/27)*.064
  return smooth(min(1,max(0,t+4*t*(1-t)*fold)))
}

// A coordinate-stable draw, independent of the object-placement generator.
export function variation(x:number,y:number){
  let n=Math.imul(round(x),73856093)^Math.imul(round(y),19349663)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export function species(key:number,sample:number){
  let t=sample*15
  for(let i=1;i<=7;i++){
    t-=key&15
    if(t<0)return i
    key>>>=4
  }
  return 0
}

// Group the two forest, two upland and two wetland palettes by flora.
export function flora(key:number,sample:number){
  const k=species(key,sample)
  return k===5?2:k===6?1:k===7?4:k
}

export function turf(key:number,sample:number){
  const amber=key&15,pine=(key>>>4)&15
  // Pale oat grass and olive seed heads share the warmer forest edge.
  const warm=amber+sample*4-2
  if(amber>0&&warm>2&&warm<13)return warm>8?6:5
  if(pine>0&&pine+sample*4>5&&pine+sample*4<14)return 7
  const family=species(key,sample)
  return family===3?4:family===4?3:family>=5?family+3:family
}

/** Blend the same weights into the world's eight-tone textures and the
 * atlas's six-tone relief shading. Compute each combination only once. */
export function blendRamp(key:number,ramps:number[][]){
  const weights=[15]
  for(let i=0;i<7;i++){
    const w=key&15
    weights.push(w);weights[0]-=w
    key>>>=4
  }
  const warm=weights[1]+weights[6]
  return ramps[0].map((_,i)=>{
    let r=0,g=0,b=0
    for(let j=0;j<8;j++){
      const c=ramps[j][i],w=weights[j]
      r+=(c&255)*w;g+=((c>>>8)&255)*w;b+=((c>>>16)&255)*w
    }
    const lift=warm*(15-warm)*(i+2)/56
    return 0xff000000|round(r/15+lift*1.6)|(round(g/15+lift*1.4)<<8)|(round(b/15-lift)<<16)
  })
}
