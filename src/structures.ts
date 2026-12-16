export {pillar} from './pillars'
import type {Quad} from './mesh'
import {canvas,random,round,rect as b,oval as o,line as l,type Ctx} from './pixels'
import {wood,iron,slate,moss,brass,shade,bolt,band,ivy,tufts} from './props'

type UV=[number,number,number,number]
type Dice=()=>number
const profile=(x:number)=>15*(1-(x/85)**2)
const railY=29
const plankCount=17
let atlas:HTMLCanvasElement|undefined

/** Planks run across the river span. Bake the shadows of the northern
 * railings into the wood in plan view so they conform to the arched deck. */
function boards(p:Ctx,s:Dice){
  for(let i=0;i<plankCount;i++){
    const u=1+i*10
    const base=5.75+(s()-.5)*1.3-Math.abs(8-i)*.062
    const tone=(d:number)=>shade(wood,base+d)
    b(p,wood[1],u,1,10,66)
    b(p,tone(0),u,1,9,66)
    b(p,tone(.65),u+1,1,3,66)
    b(p,tone(-1),u+7,1,2,66)
    b(p,tone(2.1),u,1,1,66)
    for(let k=0;k<37;k++){
      const a=round(s()*7),d=2+round(s()*56),h=1+round(7*s())
      const t=1.1-.2*a+(s()-.5)*2.8
      b(p,tone(t),u+1+a,d,1,h)
      if(s()<.32)b(p,tone(t-.65),u+a,d+h-2,1,3)
    }
    const knot=u+round(3+s()*3),v=round(14+s()*37)
    if(s()<.82){
      o(p,tone(1),knot,v,2,4)
      o(p,tone(-1.6),knot,v-1,1,3)
      b(p,tone(-2.2),knot,v-3,1,4)
      b(p,tone(-1),knot,v-6,1,3)
      b(p,tone(.6),knot-1,v-1,1,3)
    }
    for(const z of [11,56])bolt(p,u+4,z)
    b(p,tone(1.7),u,65,8)
    b(p,wood[3],u+1,66,8)
    // End grain of each cross plank.
    b(p,wood[1],u,69,10,5)
    b(p,tone(-1.9),u,69,9,4)
    b(p,tone(-.9),u,69,9,1)
    b(p,tone(-2.8),u+3,70,4,1)
    b(p,tone(-1),u+1,70,1,3)
    // A continuous beam carries the deck above the stonework.
    b(p,wood[1],u,76,10,6)
    b(p,wood[4],u,77,10,4)
    b(p,wood[6],u,77,10)
    b(p,wood[3],u+2,79,round(3+s()*5))
  }
  p.save()
  p.beginPath()
  p.rect(1,1,170,66)
  p.clip()
  for(let k=0;k<7;k++){
    const u=5+27*k
    b(p,'#1c173676',u-4,2,10,8)
    b(p,'#21163473',u-4,58,9,8)
    for(let d=0;d<23;d++)b(p,'#281d3a82',u-4+round(d*.84),1+d,9)
  }
  b(p,'#1a173533',1,1,170,8)
  b(p,'#1a173542',1,7,170,5)
  b(p,'#1a173554',13,17,170,5)
  b(p,'#17163535',1,61,170,6)
  p.restore()
}

function timber(p:Ctx,s:Dice){
  // Four post faces for each of the oak and iron-bound styles.
  for(let i=0;i<8;i++){
    const x=1+i*10
    for(let k=0;k<8;k++){
      const t=[6.7,5.6,4.7,5.2,4.6,5.1,3.8,2.4][k]
      b(p,shade(wood,t),x+k,85,1,32)
      for(let j=0;j<6;j++){
        const d=round(26*s())
        b(p,shade(wood,t+2.6*s()-1.45),x+k,85+d,1,round(1+s()*5))
      }
    }
    b(p,wood[1],x+round(2+s()*3),85,1,round(3+s()*6))
    b(p,'#1817395a',x,109,8,8)
    b(p,'#0d153946',x,114,8,3)
    if(i<4){
      bolt(p,x+3,91);bolt(p,x+4,104)
    }else{
      band(p,x,86,8)
      band(p,x,109,8)
      b(p,brass[4],x+1,86,6)
      b(p,brass[6],x+1,86,2)
      bolt(p,x+3,95)
    }
  }
  // Square oak end grain and folded iron post caps with a brass boss.
  b(p,wood[4],83,86,8,8)
  b(p,wood[8],83,86,7,7)
  b(p,wood[6],84,87,6,6)
  b(p,wood[7],85,88,4,4)
  b(p,wood[5],86,89,2,2)
  b(p,wood[9],83,86,5)
  b(p,wood[5],89,86,1,3)
  b(p,wood[5],85,91,2)
  b(p,iron[0],93,86,10,10)
  b(p,iron[5],93,86,9,9)
  b(p,iron[2],94,87,8,8)
  b(p,iron[3],94,87,7,7)
  b(p,iron[6],93,86,6)
  o(p,brass[0],98,91,2,2)
  o(p,brass[4],97,90,2,2)
  b(p,brass[6],96,89,2)
  b(p,iron[1],93,98,10,3)
  b(p,iron[3],93,98,10)
  b(p,iron[5],94,98,6)
  // Rails perpendicular to the posts. Keep the end mortises shaded.
  for(let i=0;i<5;i++){
    const x=1+26*i
    for(let k=0;k<24;k++){
      const edge=k<3||k>21?-1:0
      b(p,shade(wood,edge+4),x+k,120,1,6)
      b(p,shade(wood,edge+7),x+k,120)
      b(p,shade(wood,edge+5+s()),x+k,121)
      b(p,shade(wood,edge+2),x+k,125)
      b(p,shade(wood,edge+6+s()),x+k,128,1,4)
      b(p,shade(wood,edge+8+s()),x+k,131)
      if(s()<.16)b(p,wood[3],x+k,123,2)
      if(s()<.25)b(p,wood[5],x+k,129,2)
      if(s()<.21)b(p,wood[5],x+k,124)
    }
    const d=x+5+round(s()*11)
    b(p,wood[3],d,121,5);b(p,wood[6],d+1,122,3)
  }
}

function masonry(p:Ctx,s:Dice){
  function block(x:number,y:number,w:number,h:number,t:number){
    const c=(n:number)=>shade(slate,t+n)
    b(p,c(-3),x,y,w,h)
    b(p,c(-1.6),x+1,y+1,w-2,h-2)
    b(p,c(0),x+1,y+1,w-3,h-3)
    b(p,c(1.2),x+1,y+1,1,h-3)
    b(p,c(1.4),x+1,y,w-3)
    b(p,c(2.35),x+1,y,round(w*.35))
    for(let k=0;k<w*h/9;k++){
      const u=x+round(2+s()*(w-6)),v=y+round(1+s()*(h-4))
      b(p,c(s()*2.75-1.6),u,v,1+round(s()*2))
    }
    if(s()<.66){
      const a=x+round(w*(.36+s()*.38))
      l(p,c(-2),a,y,a-2,y+2)
      b(p,c(-1),a-2,y+3,1,2)
      b(p,c(1),a-1,y+3,1,2)
    }
  }
  // Alternating voussoirs follow the radial joints under the deck.
  for(let i=0;i<6;i++)block(1+18*i,135,16,12,4+s()*1.25)
  block(109,135,16,12,6)
  for(let i=-4;i<=4;i++){
    const w=4-Math.abs(i)
    b(p,brass[0],116-w,140+i,w*2+1)
    if(w>0)b(p,brass[4],117-w,140+i,w*2-1)
    if(w>1)b(p,brass[1],118-w,140+i,w*2-3)
  }
  for(let i=0;i<4;i++){
    let u=1
    for(let j=0;j<6;j++){
      const w=j===5?91-u:13+round(s()*5)
      block(u,149+i*9,w,9,(3-i)*.4+3.45+s())
      u+=w
    }
  }
  for(let k=0;k<90;k++){
    const u=1+round(s()*85),v=184-round(s()**3*16)
    b(p,moss[1],u,v,3,2)
    b(p,moss[2+round(s())],u,v-1,3)
    if(s()<.38)b(p,moss[4],u,v-2,2)
  }
  block(94,149,18,16,6)
  block(114,149,18,16,5.5)
  for(let k=0;k<14;k++){
    const a=114+round(s()*8),d=150+round(s()*10)
    b(p,moss[1],a,d,3,3)
    b(p,moss[3],a,d-1,3,2)
    b(p,moss[5],a,d-1,2)
  }
  for(let i=0;i<4;i++){
    const u=136+i*19
    ivy(p,u+4,138,10+round(s()*6),s)
    ivy(p,u+9,138,5+round(s()*7),s)
    tufts(p,u+7,165,s)
  }
}
function material(){
  if(!atlas){
    const p=canvas(256,192),s=random(65537)
    boards(p,s);timber(p,s);masonry(p,s)
    atlas=p.canvas
  }
  return atlas
}

// Emit a sloping timber or tapered plinth with a separate texture on
// the upper surface. Hidden end grain is omitted where the rails join posts.
function beam(q:Quad,x0:number,x1:number,y:number,d:number,z0:number,z1:number,
    h:number,face:UV,top:UV,ends:boolean,taper=0,light=1){
  const a=material(),back=y-d/2,front=y+d/2
  const l=x0+taper,r=x1-taper,n=back+taper,s=front-taper
  q(a,[[l,n,z0],[r,n,z1],[r,s,z1],[l,s,z0]],top,light)
  q(a,[[l,s,z0],[r,s,z1],[x1,front,z1-h],[x0,front,z0-h]],face,.89*light)
  q(a,[[l,n,z0],[r,n,z1],[x1,back,z1-h],[x0,back,z0-h]],face,.78*light)
  if(ends){
    q(a,[[r,s,z1],[r,n,z1],[x1,back,z1-h],[x1,front,z1-h]],face,.63*light)
    q(a,[[l,s,z0],[l,n,z0],[x0,back,z0-h],[x0,front,z0-h]],face,light)
  }
}

function balustrade(q:Quad,n:number,y:number,arched:boolean){
  const a=material(),s=random(100777*n+y*57)
  const elevation=(x:number)=>arched?profile(x):0
  const variation=Array.from({length:n+1},()=>arched?0:round(s()*3)-2)
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*27,z=elevation(x),height=(arched?21:28)+variation[i]
    const uv:UV=[1+10*((arched?4:0)+round(s()*3)),85,8,32]
    beam(q,x-4.5,x+4.5,y,8,z+height,z+height,height+2,uv,[83,86,8,8],true)
    if(arched){
      beam(q,x-4.6,x+4.6,y,9,z+height+1.6,z+height+1.6,1.7,[93,98,10,3],[93,86,10,10],true,.8)
    }else{
      const k=round(s()*3)
      q(a,[[x-7,y+4.3,7],[x+8,y+4.3,7],[x+8,y+4.3,-.25],[x-7,y+4.3,-.25]],[136+k*19,158,15,7])
    }
    if(i===n)continue
    for(let j=0;j<2;j++){
      const u=1+round(s()*4)*26
      const lift=arched?8+j*10:12+j*11
      const l=x+3.75,r=x+23.25
      const a=elevation(l)+lift+variation[i],b=elevation(r)+lift+variation[i+1]
      beam(q,l,r,y,4.2,a,b,arched?4.7:5.5,[u,120,24,6],[u,128,24,4],false)
    }
    if(!arched && s()<.64){
      const k=round(s()*3),h=23+variation[i]
      q(a,[[x-2,y+5,h+2],[x+15,y+5,h+2],[x+15,y+5,h-15],[x-2,y+5,h-15]],[136+k*19,137,17,17])
    }
  }
}

export function railing(n:number,quad:Quad):void{
  balustrade(quad,n,0,false)
}

function foundations(q:Quad){
  const a=material()
  // Stone voussoirs follow the soffit of the arch, with radial mortar
  // joints that fan outward from the river and a heavier central keystone.
  const vault=(x:number)=>-3-20*(x/55)**2
  for(let i=0;i<11;i++){
    const x=(i-5.5)*11,u=x+11
    const l=x*10/11,r=u*10/11
    const z=profile(x)-9.8,w=profile(u)-9.8
    const f=vault(l),g=vault(r)
    const uv:UV=[i===5?109:1+18*((i*5)%6),135,16,12]
    for(const dir of [-1,1]){
      const y=dir*31
      q(a,[[x,y,z],[u,y,w],[r,y,g],[l,y,f]],uv,dir===1?.92:.61)
    }
    q(a,[[l,-31,f],[r,-31,g],[r,31,g],[l,31,f]],[1,149,16,35],.32)
  }
  for(const side of [-1,1]){
    // The stone retaining walls run all the way down into the river.
    const inner=side*55,outer=side*85
    for(const dir of [-1,1]){
      const y=32*dir
      q(a,[[inner,y,profile(inner)-10],[outer,y,-10],[outer,y,-26],[inner,y,-26]],[1,151,35,34],.77)
      const x=side*55,b=dir*29
      // Stepped pier, coping and apron.
      beam(q,x-9,x+9,b,18,-15,-15,11,[39,171,20,13],[94,149,18,16],true,.9,.70)
      beam(q,x-7,x+7,b,15,3,3,20,[6,156,15,24],[94,149,18,16],true,1,.95)
      beam(q,x-8,x+8,b,17,5,5,4,[94,149,18,8],[114,149,18,16],true,.45)
      const v=dir*37.7
      q(a,[[x-8,v,5.2],[x+8,v,5.2],[x+8,v,-10],[x-8,v,-10]],[136+19*(dir+1),138,17,16],.9)
    }
    q(a,[[inner,-32,profile(inner)-10],[inner,32,profile(inner)-10],[inner,32,-26],[inner,-32,-26]],[1,149,62,34],.55)
    // Close both approach faces. On a sloping bank either end can be
    // exposed just above the path when viewed from the side.
    q(a,[[outer,-33,0],[outer,33,0],[outer,33,-4],[outer,-33,-4]],[1,76,66,6],.84)
    q(a,[[outer,-32,-4],[outer,32,-4],[outer,32,-10],[outer,-32,-10]],[21,76,64,6],.62)
    q(a,[[outer,-32,-10],[outer,32,-10],[outer,32,-26],[outer,-32,-26]],[1,161,62,24],.67)
  }
}

export function bridge(quad:Quad):void{
  const a=material()
  foundations(quad)
  for(let i=0;i<plankCount;i++){
    const l=-85+i*10,r=l+10,z=profile(l),w=profile(r)
    const uv=1+i*10
    quad(a,[[l,-33,z],[r,-33,w],[r,33,w],[l,33,z]],[uv,1,10,66],1.03-l*.0013)
    for(const side of [-1,1]){
      const y=33*side,b=32*side
      quad(a,[[l,y,z],[r,y,w],[r,y,w-4],[l,y,z-4]],[uv,69,10,5],.94)
      quad(a,[[l,b,z-4],[r,b,w-4],[r,b,w-10],[l,b,z-10]],[uv,76,10,6],.86)
    }
  }
  balustrade(quad,6,-railY,true)
  bridgeFront(quad)
}

// The same physical front rail supplies the actor occlusion mask.
export function bridgeFront(quad:Quad){
  balustrade(quad,6,railY,true)
}
