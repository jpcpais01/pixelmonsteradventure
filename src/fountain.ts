import type {Quad,Vec} from './mesh'
import {canvas,random,rect,glow,sin,cos,type Ctx} from './pixels'
import type {Point} from './world'
import {windows} from './buildings'

type Project=(a:Point,z?:number)=>Point&{scale:number}
const center={x:-129,y:-4}
const tau=Math.PI*2
const tiers=[[36,11,0,9,12],[18,33,23,9,8],[9,53,13,31,6]]
// Tier rims and jets share the same coordinates, including the near side
// of the basin. This keeps splashes on the water even during a camera lift.
function jet(a:number,r:number,h:number,end:number,base:number,t:number):Vec{
  const d=r+(end-r)*t
  return [d*cos(a),d*sin(a),h+.6+t*7-(h+7-base)*t*t]
}
export function fountainMesh(quad:Quad){
  const p=canvas(128,96),lamp=canvas(128,96),rng=random(1812)
  const palette=['#3c3441','#69585a','#957866','#c6a37c','#e7c89b','#fff0c7',
    '#604029','#b77931','#ecaf46','#ffe992','#153740','#245959','#418a78','#7dc49f',
    '#125576','#118da1','#1bc6c3','#8ef4ec','#eeffff']
  for(let i=0;i<palette.length;i++){
    rect(p,palette[i],0,i*5,128,5)
    if(i>13)rect(lamp,palette[i],0,i*5,128,5)
    for(let j=0;j<52;j++){
      const x=rng()*124,y=i*5+rng()*3+1
      rect(p,j%2?'#ffffff24':'#31182925',x,y,rng()*4+1)
    }
    if(i>=14){
      for(let j=0;j<12;j++)rect(p,'#bdfbff99',rng()*119,i*5+1+rng()*2,rng()*6+2)
    }
  }
  windows.set(p.canvas,lamp.canvas)
  const point=(a:number,r:number,z:number):Vec=>[r*cos(a),r*sin(a)+center.y-31,z]
  const strip=(a:Vec,b:Vec,c:Vec,d:Vec,i:number,s:number=1)=>{
    quad(p.canvas,[a,b,c,d],[Math.floor(rng()*82),i*5+.6,24,3.8],s)
  }
  function lathe(rows:number[][],count=20){
    for(let i=0;i<count;i++){
      const a=tau*(i-.5)/count,b=tau*(i+.5)/count
      const light=.84-.22*cos(a+.22)-.1*sin(a+.22)
      for(let j=1;j<rows.length;j++){
        const [r,h]=rows[j-1],[u,z,k]=rows[j]
        const shade=k>=14?.93+sin(i*4.3)*.07:z===h?1:light
        strip(point(a,r,h),point(b,r,h),point(b,u,z),point(a,u,z),k,shade)
      }
    }
  }
  // Travertine plinth with a shadow course and an inlaid brass moulding.
  lathe([[46,-1],[46,2,1],[44,4,4],[42,4,5],[42,6,2],[41,7,3],[41,9,7],
    [43,10,4],[43,12,3],[42,13,5],[37,13,4],[36,12,5],[36,9,1],
    [34,9,14],[32,9,15],[26,9,16],[15,9,15],[0,9,14]],24)
  for(const [z,r] of [[9,11],[31,6]]){
    lathe([[r+3,z],[r+3,z+2,11],[r,z+4,13],[r,z+6,7],[r-2,z+7,9],
      [r-3,z+11,12],[r,z+13,11],[r+2,z+14,8]],12)
  }
  for(const [r,h] of tiers.slice(1)){
    lathe([[2,h-10],[r-3,h-6,10],[r,h-4,12],[r+1,h-3,13],[r+1,h-2,7],
      [r+1,h-1,8],[r,h,9],[r-2,h,5],[r-2,h-2,11],[0,h-2,16]],16)
  }
  lathe([[4,51],[4,56,11],[6,58,7],[6,59,9],[3,60,8],[2,62,7]],10)
  // Faceted aquamarine in the finial, framed by four curling bronze leaves.
  for(let i=0;i<8;i++){
    const a=i*tau/8,b=a+tau/8
    strip(point(a,0,61),point(b,0,61),point(b,6,69),point(a,6,69),14+i%3)
    strip(point(a,6,69),point(b,6,69),point(b,0,78),point(a,0,78),i===2?18:16+i%2)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12
    strip(point(a-.042,42.4,6),point(a,42.6,3),point(a+.042,42.4,6),point(a,42.5,10),8)
    strip(point(a-.024,42.7,6),point(a,42.9,5),point(a+.024,42.7,6),point(a,42.8,9),9)
  }
  for(const [r,h,end,base,count] of tiers.slice(1))for(let i=0;i<count;i++){
    const a=i*tau/count+.18
    const edge=(t:number,d:number):Vec=>{
      const [x,y,z]=jet(a,r,h,end,base,t)
      return [x+d,y-35,z]
    }
    for(let j=0;j<6;j++){
      const u=j/6,v=(j+1)/6
      strip(edge(u,-1.45),edge(u,1.45),edge(v,1.45),edge(v,-1.45),15)
      strip(edge(u,-.86),edge(u,.66),edge(v,.66),edge(v,-.86),17,1.06)
    }
  }
}
export function fountainWater(p:Ctx,t:number,dark:number,project:Project){
  const gem=project(center,70)
  glow(gem.x,gem.y,16*gem.scale,p,'#54ffef',.22+.1*sin(t*3)+dark*.2)
  p.save()
  for(const [r,h,end,base,count] of tiers.slice(1))for(let i=0;i<count;i++){
    const a=i*tau/count+.18
    if(sin(a-.244)<-.6)continue
    for(let j=0;j<3;j++){
      const u=(t*1.65+i*.73+j*.36)%1
      const [x,y,z]=jet(a,r,h,end,base,j===2?1:u)
      const splash=j===2?sin(u*Math.PI):0
      const q=project({x:center.x+x+cos(a)*splash*4,y:center.y+y+sin(a)*splash*4},z+4*splash)
      p.globalAlpha=.94-.38*u
      rect(p,'#f3ffff',q.x,q.y,1,j===2?1:2.4)
      if(j===2){
        const wake=project({x:center.x+x,y:center.y+y},base+.35)
        p.globalAlpha=.84*(1-u)
        rect(p,'#bfffff',wake.x-u*4,wake.y+u*2,2+u*6)
        rect(p,'#eeffff',wake.x-u*2,wake.y,4)
      }
    }
  }
  p.restore()
}
