import {canvas,random,rect,round,oval,line,glow,sin,cos,type Ctx} from './pixels'
import {water,road,zone,type Point} from './world'
import {elevation} from './depth'

type Patch=Point&{size:number,color:number}
let sites:Patch[]|undefined
export function blooms(){
  if(sites)return sites
  const list:Patch[]=[]
  const cluster=(x:number,y:number,size:number,color:number)=>list.push({x,y,size,color})
  for(const [x,y,size,color] of [[-262,-26,20,1],[-231,-27,15,4],[-109,-27,15,2],[126,-26,19,1],[87,-30,20,4],[-205,85,19,1],[-128,97,18,3],[-122,104,11,1],[146,92,17,2],[346,-54,23,0],[102,153,16,3]]){
    cluster(x,y,size,color)
  }
  // Patches grow in small colonies with one dominant variety. Keep trails,
  // exposed rock, cliff lips and the centres of open clearings readable.
  const rng=random(24911)
  const families=[[0,1,2,4],[0,2,1],[1,3],[4,3,1,2],[3,1,4]]
  for(let i=0;i<195;i++){
    const x=round(rng()*1840-920),y=round(rng()*1250-625)
    if(Math.abs(x)<308&&Math.abs(y)<180||road(x,y)<22||water(x,y))continue
    const family=families[zone(x,y)]
    const hue=family[Math.floor(rng()*family.length)]
    for(let n=0;n<3;n++){
      const u=round(x+cos(i*71+n*2)*n*16),v=round(y+sin(i*71+n*2)*n*14)
      const size=round(13+rng()*6-n*3)
      if(road(u,v)<size||water(u,v)||Math.abs(elevation(u-size,v)-elevation(u+size,v))>7)continue
      cluster(u,v,size,n===2&&i%3===0?1:hue)
    }
  }
  return sites=list
}

const wings=new Map<number,HTMLCanvasElement>()
function butterfly(hue:number,frame:number){
  const key=hue*12+frame
  const cached=wings.get(key)
  if(cached)return cached
  const p=canvas(32,26)
  const colors=[['#271e37','#9e412b','#ff9127','#fff8af'],['#182340','#296bc3','#62dcf8','#faffff'],['#381a44','#9b4a98','#fd99b8','#ffedb9']][hue]
  const [ink,shade,light,tip]=colors
  const open=(1+cos(frame*Math.PI/6))*.5
  for(const side of [-1,1]){
    const span=round(2+open*(side===1?10:8))
    const y=round(12-7*(1-open))
    for(let i=1;i<=span;i++){
      const d=i/span,u=15+side*i
      const upper=round(13+(y-13)*d-8*Math.sqrt(d)+d**8*4)
      const bottom=round(15+(y-13)*d+4*sin(d*Math.PI)-4*d**3)
      rect(p,ink,u,upper,1,bottom-upper+1)
      if(i<span){
        rect(p,d>.4?light:shade,u,upper+2,1,bottom-upper-3)
        rect(p,shade,u,round(13+d*(y-13)),1,2)
      }
      if(d>.52&&i%3===0)rect(p,tip,u,upper+1)
    }
    line(p,ink,15,12,15+side*2,9)
  }
  rect(p,ink,15,12,2,6)
  rect(p,tip,15,12,1,2)
  wings.set(key,p.canvas)
  return p.canvas
}

export function pollinators(p:Ctx,t:number,dark:number,near:(pt:Point)=>boolean,at:(pt:Point)=>Point&{scale:number},covered:(pt:Point)=>boolean){
  const sites=blooms()
  for(let i=6;i<sites.length;i+=7){
    const patch=sites[i]
    if(!near(patch))continue
    const a=t*.78+i*17
    const settle=Math.max(0,cos(a*.63))**4
    const point={x:patch.x+cos(a)*(21-19*settle),y:patch.y+sin(a*2)*(9-8*settle)}
    const q=at(point)
    if(covered(q))continue
    const z=(21-11*settle+2*sin(a*5)+3*cos(a*3))*q.scale
    if(dark>.2){
      const pulse=.5+.5*sin(a*3)
      p.globalAlpha=pulse*Math.min(1,(dark-.2)*2)
      glow(q.x,q.y-z,9,p,'#fadb4b',.72)
      rect(p,'#fffa94',q.x,q.y-z,2,2)
    }else{
      const k=q.scale*(.34+.055*(i%3))
      p.globalAlpha=1-dark*5
      oval(p,'#2024413a',q.x+z*.35,q.y+2,2,1)
      const frame=round(t*53+i+4*sin(a*3))%12
      const img=butterfly(i%3,frame)
      p.drawImage(img,q.x-16*k,q.y-z-13*k,32*k,26*k)
    }
    p.globalAlpha=1
  }
}
