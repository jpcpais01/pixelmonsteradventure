import {W,H,atBridge} from './bounds'
import {canvas,random,rect,round,oval,line,glow,sin,cos,type Ctx} from './pixels'
import {water,road,river,type Point,type Prop} from './world'
import {flora,cover,variation} from './biome'
import {elevation,floor} from './depth'
import {sun} from './lighting'

type Patch=Point&{size:number,color:number,region:number}
let sites:Patch[]|undefined
export function blooms(){
  if(sites)return sites
  const list:Patch[]=[]
  const cluster=(x:number,y:number,size:number,color:number,region=0)=>list.push({x,y,size,color,region})
  for(const [x,y,size,color] of [[-262,-26,20,1],[-231,-27,15,4],[-109,-27,15,2],[126,-26,19,1],[87,-30,20,4],[-205,85,19,1],[-128,97,18,3],[-122,104,11,1],[146,92,17,2],[346,-54,23,0],[102,153,16,3]]){
    cluster(x,y,size,color)
  }
  // Patches grow in small colonies with one dominant variety. Keep trails,
  // exposed rock, cliff lips and the centres of open clearings readable.
  const rng=random(24911)
  const families=[[0,1,2,4],[0,2,1],[1,3],[4,3,1,2],[3,1,4]]
  for(let i=0;i<460;i++){
    const x=round(rng()*(W+780)-W+100),y=round(rng()*(H-100)*2-H+100)
    if(Math.abs(x)<308&&Math.abs(y)<180||road(x,y)<22||water(x,y))continue
    const region=flora(cover(x,y,river(y)),variation(x>>5,y>>5))
    const family=families[region]
    const hue=family[Math.floor(rng()*family.length)]
    for(let n=0;n<3;n++){
      const u=round(x+cos(i*71+n*2)*n*16),v=round(y+sin(i*71+n*2)*n*14)
      const size=round(13+rng()*6-n*3)
      if(road(u,v)<size||water(u,v)||Math.abs(elevation(u-size,v)-elevation(u+size,v))>7)continue
      cluster(u,v,size,n===2&&i%3===0?1:hue,region)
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

type Project=(pt:Point,z?:number)=>Point&{scale:number}
type Visible=(pt:Point,margin?:number)=>boolean
type Hidden=(q:Point)=>boolean
const {min,max,abs}=Math
const cycle=(a:number)=>a-Math.floor(a)
const fade=(u:number)=>max(0,min(1,u*7,(1-u)*4))

// Light wells and flight paths are tied to the same flower colonies as the
// ground texture. Hover, touch down, then lift away in a lazy figure eight.
export function pollinators(p:Ctx,t:number,dark:number,near:Visible,at:Project,covered:Hidden){
  if(dark>=.52)return
  const sites=blooms()
  for(let i=6;i<sites.length;i+=7){
    const patch=sites[i]
    if(!near(patch,58))continue
    const a=t*(.72+.05*(i%4))+i*17
    const settle=max(0,cos(a*.63))**4
    const point={x:patch.x+cos(a)*(21-19*settle),y:patch.y+sin(a*2)*(9-8*settle)}
    const base=at(point)
    if(covered(base))continue
    const z=8+(1-settle)*(17+2*sin(a*5)+3*cos(a*3))
    const q=at(point,z)
    const k=q.scale*(.34+.055*(i%3))
    p.globalAlpha=min(1,(.52-dark)*3)
    const shadow=at({x:point.x+z*sun.x,y:point.y+z*sun.y})
    oval(p,'#2024413a',shadow.x,shadow.y,2,1)
    const frame=round(t*53+i+4*sin(a*3))%12
    const img=butterfly(i%3,frame)
    p.drawImage(img,q.x-16*k,q.y-13*k,32*k,26*k)
    p.globalAlpha=1
  }
}

// Five profiles from edge-on through the sunlit face to the turned back.
// One native pixel is kept for the petal's crease even at a distance.
const tones=[
  ['#ac4767','#fa899c','#ffbdc3','#fff2de'],
  ['#923223','#dc6324','#ffad25','#fff580'],
  ['#355226','#698820','#bbcf33','#faff96'],
  ['#a08167','#e8c995','#ffedbe','#fffbea'],
]
function flutter(p:Ctx,q:ReturnType<Project>,tone:number,spin:number,size:number){
  const [ink,shade,light,tip]=tones[tone]
  const x=q.x,y=q.y,k=q.scale*size
  const face=cos(spin),slope=sin(spin)
  const lit=face>0
  const dot=(u:number,v:number,w:number,h:number,c:string)=>{
    p.fillStyle=c
    p.fillRect(x+u*k,y+v*k,w*k,h*k)
  }
  if(abs(face)<.33){
    dot(-2,-.5,4,1.1,light)
    dot(slope>0?-2:1,-1.3,1.5,1.1,tip)
    return
  }
  const d=slope>.25?1:slope<-.25?-1:0
  dot(-1.5,-1,3,2.4,lit?light:shade)
  dot(-2.5,-.5+d,1.4,1.5,shade)
  dot(1,-1.2-d,1.4,1.8,lit?tip:light)
  dot(-1.5,.9,2,.8,lit?shade:ink)
  dot(-1,-1.6,2,1,lit?tip:light)
  if(tone===1||tone===2)dot(-3.3,.4+d,1.4,.85,ink)
}

type Crown={a:Prop,tone:number,count:number,phase:number,height:number}
const groves=new WeakMap<Prop[],Crown[]>()
function crowns(props:Prop[]){
  const cached=groves.get(props)
  if(cached)return cached
  const out:Crown[]=[]
  for(const a of props){
    if(a.kind!=='cherry'&&a.kind!=='tree')continue
    if(a.species===2)continue // evergreen
    const tone=a.kind==='cherry'?0:a.species===3?1:2
    const phase=cycle(sin(a.x*47+a.y*19)*187.3)
    out.push({a,tone,phase,count:tone===0?(a.x===128?16:10):tone===1?4:1,height:floor(a.x,a.y)})
  }
  groves.set(props,out)
  return out
}

function foliage(p:Ctx,t:number,dark:number,near:Visible,at:Project,covered:Hidden,props:Prop[],fight:boolean){
  for(const {a,tone,phase,count,height} of crowns(props)){
    if(!near(a,228))continue
    // A passing wave shakes loose several leaves in close succession.
    // The gust crosses neighbouring trees instead of restarting per camera.
    const gust=cycle((t-a.x*.018-a.y*.011)/14+phase*.14)*14
    const extra=!fight&&gust<5.4?3:0
    for(let i=-extra;i<count;i++){
      if(fight&&i%4!==2)continue
      const seed=phase*31+i*2.39996
      const burst=i<0
      const u=burst?(gust+i*.21)/4.7:cycle(t/(8+1.6*sin(seed))+phase+i*.618)
      if(u<=0||u>=1)continue
      const fall=min(1,u*1.17)
      const active=1-fall**9
      const arc=seed+fall*(12+sin(seed)*3)
      const wind=sin(a.x*.041+a.y*.029-t*2.15)
      const spread=burst?sin(phase*23)*24+sin(seed)*9:sin(seed)*a.w*.27
      const drift=fall*(burst?114:34+24*sin(seed*3))
      const x=a.x+spread+drift+active*(sin(arc)*11+3*wind)
      const y=a.y+22+22*cos(seed*5)+drift*.41+active*8*cos(arc)
      const point={x,y}
      // Interpolate the actual terrain height at the two ends of the arc.
      // A petal crossing a river bank should not follow the shape of the cliff.
      const z=max(0,(a.h*(.62+.1*cos(seed))+height-floor(x,y))*(1-fall)
        +active*(3*sin(arc*2)+(burst?17*sin(fall*Math.PI):0)))
      const q=at(point,z)
      let alpha=fade(u)*(1-dark*.47)*(fight?.52:.94)
      if(z<32){
        const base=at(point)
        if(covered(base))alpha*=z/32
        else{
          p.globalAlpha=alpha*(1-z/32)*.32
          const shadow=at({x:x+z*sun.x,y:y+z*sun.y})
          rect(p,'#281a3b',shadow.x-2,shadow.y,4,1)
        }
      }
      p.globalAlpha=alpha
      flutter(p,q,tone,arc*1.9,.83+.17*cos(seed*7))
    }
  }
}

const lights:HTMLCanvasElement[]=[]
function firefly(p:Ctx,q:ReturnType<Project>,pulse:number,cold=false){
  const key=cold?1:0
  if(!lights[key]){
    const s=canvas(32,32)
    glow(16,16,16,s,cold?'#66bdff':'#b8ee4e',.38)
    glow(16,16,6,s,cold?'#91ebff':'#fff448',.8)
    lights[key]=s.canvas
  }
  const r=q.scale*(7+7*pulse)
  p.globalAlpha=pulse
  p.globalCompositeOperation='lighter'
  p.drawImage(lights[key],q.x-r,q.y-r,2*r,2*r)
  p.globalCompositeOperation='source-over'
  p.fillStyle=cold?'#d8feff':'#fffd9f'
  p.fillRect(q.x-1,q.y-1,2,2)
}

function meadows(p:Ctx,t:number,dark:number,near:Visible,at:Project,covered:Hidden){
  const sites=blooms()
  for(let i=0;i<sites.length;i+=3){
    const a=sites[i]
    if(!near(a,100))continue
    const region=a.region
    // The sheltered wetland and reed beds light up more densely at dusk.
    if(dark>.22){
      const n=region===4?4:2
      for(let j=0;j<n;j++){
        const s=i*7.31+j*14.77,b=t*(.83+.18*sin(s))+s
        const blink=.5+.5*cos(s+t*(2.27+.3*cos(s))+sin(b*1.6))
        const strength=min(1,(dark-.22)*1.8)*blink**3
        if(strength<.04)continue
        const pos={x:a.x+32*sin(b)+7*cos(2*b),y:a.y+18*cos(b*.64)}
        const q=at(pos,13+7*cos(1.7*b)+3*sin(3*b))
        if(!covered(q))firefly(p,q,strength,region===2)
      }
    }
    if(dark>.85)continue
    for(let j=0;j<(region===3?4:2);j++){
      const s=i*19+j*2.4
      const u=cycle(t/(6+sin(s))+i*.127+j*.38)
      const pos={x:a.x+u*64+sin(7*u+s)*9,y:a.y+u*24+cos(6*u+s)*7}
      const q=at(pos,7+u*(34+12*cos(s))+sin(u*14+s)*4)
      if(covered(q))continue
      p.globalAlpha=fade(u)*min(1,(.85-dark)*2)*(.62+.31*sin(s+u*11))
      if(region===3&&j===0)flutter(p,q,a.color===4?0:3,s+11*u,.64)
      else{
        const r=q.scale*(1.3+.6*cos(s))
        p.fillStyle=region===2?'#c3fcff':'#fff6b8'
        p.fillRect(q.x,q.y,r,r)
      }
    }
  }
}

// Paint a softly scalloped cloud once, then let its lobes curl apart as
// they rise. The same stamp is stretched into very thin veils on the river.
let puff:HTMLCanvasElement|undefined
function vapour(){
  if(!puff){
    const s=canvas(48,32)
    for(const [x,y,r] of [[15,16,14],[25,12,12],[32,19,12],[22,21,10]]){
      for(let i=0;i<6;i++)oval(s,'#fffae928',x,y,r-i,(r-i)*.86)
    }
    puff=s.canvas
  }
  return puff
}

function air(p:Ctx,t:number,dark:number,near:Visible,at:Project,covered:Hidden){
  const flue={x:-232,y:-100}
  if(near(flue,304)){
    // Match the exact flue cap in architecture.ts. The flat map has its
    // own painted cap, 152 px above the inn's base.
    const top=at(flue,179)
    const flat=top.x===flue.x&&top.y===flue.y-179
    for(let i=0;i<14;i++){
      const u=cycle(t*.182+i/14)
      const pos={x:flue.x+48*u*u+u*13*sin(t*.9-u*8)+2*sin(t*2-u*13),y:(flat?-62:flue.y)+5*u}
      const q=at(pos,(flat?152:179)+u*82)
      const r=q.scale*(5+u*20)*(1+.12*sin(i*33))
      p.globalAlpha=min(1,u*25)*(1-u)**1.5*(.43-dark*.13)
      p.drawImage(vapour(),q.x-r,q.y-r*.72,r*2,r*1.44)
    }
  }
  for(let i=0;i<34;i++){
    const y=275+i*27
    if(atBridge(y,44))continue
    const pos={x:river(y)+sin(i*71+t*.2)*30,y:y+sin(t*.3+i)*8}
    if(!near(pos,95))continue
    const q=at(pos,21+5*cos(i+t*.42))
    if(covered(q))continue
    const r=(42+12*cos(t*.27+i))*q.scale
    // Broken ends and uneven depth keep the moving veils from lining up
    // like ripples, even where we see the entire width of the river.
    const opacity=(.11+.056*dark)*(.65+.33*sin(i*9+t*.48))
    for(let n=-1;n<=1;n++){
      const a=i*67+n*2.1+t*.39
      const w=r*(1+.28*cos(a)),h=r*(.16+.065*sin(a))
      p.globalAlpha=opacity*(n===0?1:.54)
      p.drawImage(vapour(),q.x-w+r*n*.59,q.y-h+r*sin(a*1.6)*.17,2*w,2*h)
    }
  }
}

export function ambience(p:Ctx,t:number,dark:number,inView:Visible,at:Project,obscured:Hidden,props:Prop[],fight:boolean){
  p.save()
  air(p,t,dark,inView,at,obscured)
  if(!fight){
    pollinators(p,t,dark,inView,at,obscured)
    meadows(p,t,dark,inView,at,obscured)
  }
  foliage(p,t,dark,inView,at,obscured,props,fight)
  p.restore()
}
