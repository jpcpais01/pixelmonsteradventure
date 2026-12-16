import {building,windows} from './buildings'
import type {Quad, Vec} from './mesh'

type UV=[number,number,number,number]
const atlases = new Map<number,HTMLCanvasElement>()

// All geometry for a building shares a single texture. Keep individual panels
// in the native coordinate space of the painter, including the transparent
// edges of the carved dormers and scalloped canvas.
function atlas(kind:number) {
  const cached=atlases.get(kind)
  if (cached) return cached
  const layers=['tiles','west','dormers','gable','facade','ornaments'] as const
  const first=building(kind,'tiles')
  const result=document.createElement('canvas')
  result.width=first.width*3
  result.height=first.height*2
  const p=result.getContext('2d')!
  const mask=document.createElement('canvas')
  mask.width=result.width;mask.height=result.height
  const glow=mask.getContext('2d')!
  layers.forEach((name,i)=>{
    const sheet=building(kind,name),glass=windows.get(sheet)
    const x=i%3*first.width,y=i>2?first.height:0
    p.drawImage(sheet,x,y)
    if(glass)glow.drawImage(glass,x,y)
  })
  windows.set(result,mask)
  atlases.set(kind,result)
  return result
}

export function architecture(kind:number,quad:Quad):void {
  const img=atlas(kind)
  const w=img.width/3,h=img.height/2
  const shop=kind===1
  const half=shop?56:82
  const eave=shop?74:90
  const peak=shop?124:155
  const ridge=-43
  const verge=half+(shop?6:10)
  const south=7,north=-93
  const side=(x:number,y:number,u:number,v:number):UV=>[w+x,y,u,v]
  const dormer=(x:number,y:number,u:number,v:number):UV=>[2*w+x,y,u,v]
  const gable=(x:number,y:number,u:number,v:number):UV=>[x,h+y,u,v]
  const wall=(x:number,y:number,u:number,v:number):UV=>[w+x,h+y,u,v]
  const detail=(x:number,y:number,u:number,v:number):UV=>[2*w+x,h+y,u,v]
  const timber=side(93,20,shop?30:37,5)
  const post=side(93,41,7,56)
  const stone=side(101,42,19,14)
  const tiles:UV=shop?[11,8,102,48]:[14,20,156,69]
  const cap:UV=shop?[12,8,99,6]:[14,20,156,6]
  function front(x:number,y:number,z:number,width:number,height:number,uv:UV,light=1){
    const l=x-width/2,r=x+width/2
    quad(img,[[l,y,z+height],[r,y,z+height],[r,y,z],[l,y,z]],uv,light)
  }
  function flank(x:number,y:number,z:number,depth:number,height:number,uv:UV,light=.74){
    quad(img,[[x,y,z+height],[x,y-depth,z+height],[x,y-depth,z],[x,y,z]],uv,light)
  }
  function slab(x:number,y:number,z:number,width:number,depth:number,uv:UV,light=1){
    const l=x-width/2,r=x+width/2
    quad(img,[[l,y-depth,z],[r,y-depth,z],[r,y,z],[l,y,z]],uv,light)
  }
  // An extruded sill, step, box or stone course. The back is embedded in the wall.
  function block(x:number,y:number,z:number,width:number,depth:number,height:number,face:UV,top:UV=face,end:UV=face) {
    front(x,y,z,width,height,face)
    slab(x,y,z+height,width,depth,top,1.08)
    flank(x+width/2,y,z,depth,height,end)
    flank(x-width/2,y,z,depth,height,end,.86)
  }
  function edge(a:Vec,b:Vec,drop:number,uv:UV,light=.81) {
    quad(img,[a,b,[b[0],b[1],b[2]-drop],[a[0],a[1],a[2]-drop]],uv,light)
  }
  const face=shop?wall(6,54,112,61):wall(10,89,164,64)
  // Continue the masonry footings into the ground even on uneven terrain.
  const foundation=side(5,shop?100:138,84,14)
  for(const y of [0,-86]){
    front(-half/2,y,-18,half,18,foundation,.67)
    front(half/2,y,-18,half,18,foundation,.67)
  }
  front(0,0,0,half*2,eave+3,face)
  front(0,-86,0,half*2,eave+3,face,.78)
  for(const dir of [-1,1]){
    flank(half*dir,0,-18,86,18,foundation,.61)
    flank(half*dir,0,0,86,peak+1,side(4,0,86,shop?114:152),dir>0?.76:.92)
    // Exposed end beams. A narrow ledge casts the reveal below the attic.
    flank((half+2)*dir,1,eave-5,88,5,timber,.71)
    slab((half+1)*dir,1,eave,2,88,timber)
    for (const y of [-20,-62]) {
      const z=shop?14:15
      const x=dir*(half+3)
      slab(x,y+11,z+6,6,22,side(17,shop?88:126,18,4))
      flank(x+dir*3,y+11,z,22,6,timber)
      front(x,y+11,z,6,6,timber)
    }
  }

  // Twin continuous slopes. Smaller cross-gables intersect them to form
  // valleys. The lip and fascia have thickness, including the raking edges.
  for(const y of [south,north]){
    const a:Vec=[-verge,ridge,peak], b:Vec=[verge,ridge,peak]
    const c:Vec=[verge,y,eave], d:Vec=[-verge,y,eave]
    quad(img,[a,b,c,d],tiles,y===south?1:.8)
    edge(d,c,5,timber)
    edge(a,d,5,timber)
    edge(b,c,5,timber,.69)
  }
  slab(0,ridge+2,peak+1,verge*2,4,cap)
  front(0,ridge+2,peak-2,verge*2,3,cap,.92)
  for(const dir of [-1,1]) flank(dir*verge,ridge+2,peak-2,4,3,timber)

  function pediment(x:number,y:number,z:number,radius:number,height:number,texture:UV,padding:number) {
    const top=z+height
    const rear=south-(top-eave)/(peak-eave)*(south-ridge)
    const depth=y-Math.max(ridge,rear)+1
    const plane:UV=shop?[12,13,35,36]:[14,25,radius>28?43:32,radius>28?62:37]
    // Front is a cutout of the decorated truss, just in front of the bargeboards.
    front(x,y+.4,z-padding,radius*2+2*padding,height+padding,texture,1.04)
    for(const dir of [-1,1]){
      const a:Vec=[x,y,top],b:Vec=[x,y-depth,top]
      const c:Vec=[x+dir*radius,y-depth,z],d:Vec=[x+dir*radius,y,z]
      quad(img,[a,b,c,d],plane,dir>0?.84:1.04)
      edge(d,c,4,timber,.73)
      edge(a,d,3,timber)
    }
    slab(x,y,top+.6,3,depth,[cap[0],cap[1],3,6])
    // An apron closes the reveal under the dormer where it meets the slope.
    const lip=radius>30?6:11
    front(x,y-.25,z-lip,radius*2,lip+1,timber,.82)
    for (const dir of [-1,1]) flank(x+dir*(radius-1),y,z-lip,depth,lip,timber)
  }
  if(shop) {
    pediment(0,1,88,22,37,gable(34,0,54,49),5)
    block(0,5,83,18,4,4,timber,gable(52,40,18,3),timber)
    // Tensioned cloth bends over the front support, with a loose valance.
    quad(img,[[-47,1,71],[35,1,71],[39,13,62],[-51,13,62]],dormer(13,54,84,12))
    quad(img,[[-51,13,62],[39,13,62],[42,21,55],[-54,21,55]],dormer(7,66,96,10))
    front(-6,21,42,98,13,dormer(6,76,98,12))
    block(-6,19,51,96,4,4,timber)
    for (const x of [-47,36]) {
      block(x,18,0,4,4,56,post,timber,post)
    }
    block(-48,22,68,4,20,3,timber,timber,timber)
    block(-48,22,54,3,4,16,post,timber,post)
    front(-49,23,50,24,24,dormer(1,8,24,24))
    block(-6,16,0,76,15,20,detail(17,100,76,16),detail(17,88,76,13),timber)
    front(-6,14,18,76,16,detail(17,86,76,14))
    block(46,12,1,18,12,22,detail(98,97,19,19),detail(98,92,19,7),detail(111,98,5,17))
    front(46,10,20,21,10,detail(97,90,21,8))
    front(-51,19,23,14,23,detail(4,79,14,20))
    front(45,8,43,33,37,detail(90,49,33,30))
  } else {
    pediment(0,10,89,42,68,gable(42,0,100,99),8)
    if(kind===0) block(0,15,84,24,5,5,timber,gable(80,83,24,3),timber)
    for(const x of kind===0?[-58,58]:[-58]){
      pediment(x,0,108,19,32,dormer(x+68,31,48,47),5)
      block(x,4,102,18,4,5,timber,dormer(x+83,71,18,3),timber)
    }

    const flue=kind===2?58:-58
    block(flue,-30,123,17,16,51,side(135,17,16,36),stone,side(101,42,19,48))
    block(flue,-28,174,21,20,5,side(133,11,20,5),side(133,7,20,4),stone)
    block(0,11,0,49,11,4,wall(68,154,49,6),wall(68,154,49,6),stone)
    block(0,6,4,39,6,4,wall(73,148,39,6),wall(73,148,39,6),stone)
    for(const x of [-58,58]){
      block(x,5,24,26,5,6,wall(x+79,130,26,6),wall(x+79,129,26,3),timber)
      block(x,3,67,28,3,5,timber)
    }
    for(const x of [-21,21]){
      block(x,2,6,6,2,72,wall(x+89,95,6,50),timber,post)
      block(x,3,1,8,3,9,stone,stone,stone)
    }
    for(const x of [-32,32]){
      block(x,10,1,15,9,12,detail(x+85,146,15,9),detail(x+85,138,15,7),timber)
    }
    front(0,8,43,184,57,detail(0,71,184,48))
    front(0,9,0,184,43,detail(0,119,184,41))
  }
}
