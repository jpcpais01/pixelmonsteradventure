import type {Quad,Vec} from './mesh'
import {coastAtlas,panels as tex,type UV} from './sunspireArt'
export {drawSails} from './sunspireSails'

type Kind='lighthouse'|'windmill'
const {cos,sin,PI}=Math
const slice=PI/8

/** The local origin is the centre of the front threshold. All courses use
 * their apothem, so a balcony, window or lintel can sit flush on a facet. */
function masonry(q:Quad,radius:number){
  const img=coastAtlas()
  const at=(a:number,x:number,r:number,z:number):Vec=>[x*cos(a)+r*sin(a),r*cos(a)-x*sin(a)-radius,z]
  const sunlight=(a:number)=>.84+.135*cos(a)-.193*sin(a)
  function course(r:number,z:number,R:number,Z:number,uv:UV|((i:number)=>UV),light=1,n=16){
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,k=Math.tan(PI/n)
      const l=Z===z?1:sunlight(a)
      q(img,[at(a,-R*k,R,Z),at(a,R*k,R,Z),at(a,r*k,r,z),at(a,-r*k,r,z)],typeof uv==='function'?uv(i):uv,light*l)
    }
  }
  function belt(r:number,z:number,height:number,w:number,uv:UV,light=1){
    course(r,z,r,z+height,uv,light)
    course(r,z+height,r-w,z+height,uv,light*1.14)
  }
  function panel(a:number,x:number,r:number,z:number,w:number,h:number,uv:UV,lum=1,R=r){
    q(img,[at(a,x-w/2,R,z+h),at(a,x+w/2,R,z+h),at(a,x+w/2,r,z),at(a,x-w/2,r,z)],uv,lum)
  }
  function ledge(a:number,x:number,r:number,z:number,w:number,h:number,depth:number,uv:UV,cap=uv){
    const l=x-w/2,u=x+w/2
    panel(a,x,r,z,w,h,uv,sunlight(a))
    for(const k of [l,u])q(img,[at(a,k,r-depth,z+h),at(a,k,r,z+h),at(a,k,r,z),at(a,k,r-depth,z)],uv,k===l?.85:.6)
    q(img,[at(a,l,r-depth,z+h),at(a,u,r-depth,z+h),at(a,u,r,z+h),at(a,l,r,z+h)],cap,1.08)
  }
  function pole(x:number,y:number,z:number,h:number,fly=false){
    panel(0,x,y,z,3,h,tex.post)
    panel(-PI/2,y,-x,z,3,h,tex.post,.8)
    panel(0,x,y+1,z+h-3,7,7,tex.orb)
    if(fly){
      panel(0,x+20,y+.1,z+h-22,39,23,tex.flag)
      panel(0,x,y+.5,z+h-21,4,2,tex.gold)
    }
  }
  function threshold(){
    const r=radius
    ledge(0,0,r+10,-4,52,7,20,tex.rock)
    ledge(0,0,r+6,3,44,4,15,tex.rock)
    panel(0,0,r+1.6,7,40,61,tex.door,1)
    for(const x of [-18,18]){
      ledge(0,x,r+.2,7,4,40,10,tex.rock)
      ledge(0,x,r+2,43,7,4,9,tex.rock)
      ledge(0,x,r+2,7,7,7,9,tex.rock)
    }
    if(radius===65)panel(0,0,r+2.2,64,15,25,tex.grain)
    else panel(0,0,r+2.2,63,16,16,tex.crest)
    panel(slice*1.5,0,r+.8,31,16,22,tex.lamp)
    panel(-slice*1.5,0,r+3.6,1,16,23,tex.pot)
  }
  return {course,belt,panel,ledge,pole,threshold}
}
const ashlar=(i:number):UV=>[2+i%6*24,2,24,190]
const stucco=(i:number):UV=>[2+i%6*24,196,24,104]
const stones=(i:number):UV=>[150+i%2*28,238,28,18]

export function lighthouse(q:Quad){
  const {course,belt,panel,ledge,pole,threshold}=masonry(q,48)
  course(48,-23,48,13,stones,.76)
  belt(49,12,5,4,tex.rock)
  course(46,17,30,190,ashlar)
  belt(47,17,5,3,tex.blue)
  threshold()
  const radius=(z:number)=>46-16*(z-17)/173
  course(radius(128)+.6,128,radius(136)+.6,136,tex.blue)
  for(const z of [77,136]){
    const r=radius(z)
    belt(r+1,z,3,2,tex.rock)
    course(r+.8,z+3,r+.3,z+6,tex.gold)
  }
  for(const [a,z] of [[-2,33],[2,33],[0,88],[-4,88],[4,88],[-2,145],[2,145],[-6,145],[6,145]]){
    const r=radius(z),angle=a*slice
    panel(angle,0,r+.8,z,15,35,tex.slit,1,radius(z+35)+.8)
    ledge(angle,0,r+3,z-2,17,4,6,tex.rock)
    if(z===33)panel(angle,0,r+3.3,z-8,20,11,tex.flowers)
  }
  // Blue ceramic belt under the corbelled gallery. Carved outriggers
  // separate its broad stone lip from the narrow taper of the tower.
  course(32.7,175,32,185,tex.blue)
  course(32.6,182,32.6,189,tex.band)
  course(31,188,42,199,stones,.72)
  for(let i=0;i<16;i++){
    const a=i*slice
    ledge(a,0,38,189,5,9,7,tex.rock)
    ledge(a,0,44,196,7,4,8,tex.blue)
  }
  course(41,198,49,201,tex.gold,.77)
  belt(49,201,6,26,tex.rock)
  belt(49.6,201,2,2,tex.blue)
  course(48,207,48,226,tex.rail,1.04)
  belt(49,225,2,2,tex.gold)
  for(let i=0;i<16;i++){
    const a=(i+.5)*slice
    panel(a,0,49,207,3,22,tex.post)
    panel(a,0,49.5,226,4,4,tex.orb,1.1)
  }
  // Octagonal lantern housing and gilded Fresnel lens.
  belt(30,206,6,4,tex.blue)
  course(27,212,27,218,tex.band,1,8)
  course(26,218,26,268,i=>i===0?tex.beacon:tex.pane,1.04,8)
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/4
    ledge(a,0,29,216,3,53,4,tex.post)
    ledge(a,0,30,216,5,4,5,tex.gold)
  }
  belt(30,217,3,4,tex.gold)
  belt(31,265,6,6,tex.blue)
  belt(36,269,5,9,tex.gold)
  course(36,274,26,287,i=>[244+i%4*14,51,14,38],1.09)
  course(26,287,8,302,i=>[244+i%4*14,2,14,49],1.08)
  belt(8,301,4,8,tex.gold)
  panel(0,0,0,302,11,11,tex.orb)
  pole(0,0,305,23,true)
  pole(-45,0,206,54)
  pole(45,0,206,52,true)
  panel(0,-29,1,235,32,20,tex.flag,.89)
}

export function windmill(q:Quad){
  const {course,belt,panel,ledge,pole,threshold}=masonry(q,65)
  course(65,-25,65,13,stones,.85)
  belt(65,13,7,3,tex.blue)
  course(63,20,51,126,stucco)
  course(63.3,20,63.3,26,tex.band)
  threshold()
  const radius=(z:number)=>63-12*(z-20)/106
  for(const [side,z] of [[-2,37],[2,37],[-5,37],[5,37],[-3,86],[3,86],[-7,86],[7,86]]){
    const a=side*slice,r=radius(z)
    panel(a,0,r+1,z,29,33,tex.bay,1,radius(z+33)+1)
    ledge(a,0,r+3,z-2,29,4,6,tex.rock)
    ledge(a,0,radius(z+32)+3,z+31,28,4,5,tex.blue)
    ledge(a,0,r+6,z-8,25,7,9,tex.oak)
    panel(a,0,r+6.5,z-13,33,23,tex.flowers)
  }
  for(const i of [-4,-1,1,5]){
    const a=i*slice
    const z=i===-1?18:44
    panel(a,0,radius(z)+1.5,z,33,58,tex.vine,1,radius(z+58)+1.5)
  }
  panel(slice,0,69,0,21,30,tex.pot)
  // The axle emerges through a painted timber gable on the south wall.
  ledge(0,0,63,109,24,19,17,tex.oak)
  ledge(0,0,70,115,14,14,13,tex.gold)
  ledge(0,0,75,118,8,8,6,tex.post)
  belt(54,116,7,5,tex.blue)
  course(54,123,62,130,tex.oak,.64)
  course(60,115,60,130,tex.brace,.9)
  belt(64,129,5,7,tex.oak)
  belt(66,133,4,3,tex.gold)
  // Two pitches of curved terracotta, topped by a brass weather spindle.
  course(66,137,45,158,i=>[150+i%3*27,58,27,32],1.06)
  course(45,158,24,172,i=>[150+i%3*27,26,27,32],1.07)
  course(24,172,3,181,i=>[150+i%5*18,2,18,24],1.12)
  belt(5,180,4,5,tex.gold)
  pole(0,0,182,6)
}

// Orthographic fallback painter. Bake the same textured surfaces once
// with a tiny z-buffer, retaining transparent cutouts and real silhouettes.
const stamps=new Map<Kind,HTMLCanvasElement>()
let pigments:Uint8ClampedArray|undefined
export function towerStamp(kind:Kind):HTMLCanvasElement{
  const cached=stamps.get(kind)
  if(cached)return cached
  const w=kind==='windmill'?224:184,h=kind==='windmill'?204:310
  const dest=document.createElement('canvas')
  dest.width=w;dest.height=h
  const p=dest.getContext('2d')!,out=p.createImageData(w,h),pixels=out.data
  const atlas=coastAtlas(),src=pigments??=atlas.getContext('2d')!.getImageData(0,0,atlas.width,atlas.height).data
  const depth=new Float32Array(w*h).fill(-Infinity)
  const draw:Quad=(_,corners,uv,light=1)=>{
    if(!uv)return
    const [u,v,width,height]=uv
    const pts=corners.map(([x,y,z])=>[x+w/2,h+.48*y-.83*z,.83*y+.48*z,z])
    for(const [i,j] of [[1,2],[2,3]]){
      const [x,y,z]=pts[0],[x1,y1,z1]=pts[i],[x2,y2,z2]=pts[j]
      const a=x1-x,b=y1-y,c=x2-x,d=y2-y,det=a*d-b*c
      if(Math.abs(det)<.01)continue
      const x0=Math.max(0,Math.floor(Math.min(x,x1,x2))),end=Math.min(w,Math.ceil(Math.max(x,x1,x2)))
      const y0=Math.max(0,Math.floor(Math.min(y,y1,y2))),bottom=Math.min(h,Math.ceil(Math.max(y,y1,y2)))
      for(let row=y0;row<bottom;row++)for(let col=x0;col<end;col++){
        const dx=col+.5-x,dy=row+.5-y
        const s=(d*dx-c*dy)/det,t=(a*dy-b*dx)/det
        if(s<0||t<0||s+t>1)continue
        if(pts[0][3]*(1-s-t)+s*pts[i][3]+t*pts[j][3]<0)continue
        const pos=row*w+col,bias=z+s*(z1-z)+t*(z2-z)
        if(bias<depth[pos])continue
        const su=u+Math.floor((i===1?s+t:s)*(width-.01)),sv=v+Math.floor((i===1?t:s+t)*(height-.01))
        const k=4*(su+sv*atlas.width)
        if(src[k+3]<86)continue
        depth[pos]=bias
        for(let l=0;l<3;l++)pixels[4*pos+l]=src[k+l]*light
        pixels[4*pos+3]=255
      }
    }
  }
  if(kind==='lighthouse')lighthouse(draw)
  else windmill(draw)
  p.putImageData(out,0,0);stamps.set(kind,dest)
  if(stamps.size===2)pigments=undefined
  return dest
}
