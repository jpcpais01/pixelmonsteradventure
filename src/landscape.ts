import {blooms} from './nature'
import {road,water} from './world'
import {mapWidth} from './bounds'
import {canvas,random,round,rect,oval,line,cos,sin,type Ctx} from './pixels'
const {abs,max,min}=Math

// Contact shadow, wall, bevel, face, lighter plane, sunlit edge.
const limestone=['#3030437a','#50535a','#6a6d70','#8f948b','#a6ab98','#d0ceab']
const slate=['#1b294485','#3f4757','#546074','#748092','#909ea8','#b9cbc0']
const gritstone=['#73492867','#996242','#b88b63','#ceaa80','#dcb88a','#f7d49e']
const sandstone=['#79391f63','#a16949','#bd895e','#d49f6f','#dfa979','#f8c58a']
const flagstone=['#6c422c66','#89604a','#ac8469','#c09e82','#d0ad8e','#ebcda2']

/** Draw rows of a clipped, chipped stone with a thin shaded lip. */
function slab(p:Ctx,r:()=>number,pal:string[],x:number,y:number,w:number,h:number,depth:number){
  const left=round(r()*2+1),right=round(r()*2+1)
  const plane=round(w*(.5+r()*.45)),scar=round(2+r()*(w-5))
  const cracked=w>10&&r()<.32
  for(let i=0;i<h;i++){
    const a=round(max(0,left-i,right-h+i+1)*1.25)+(r()<.15?1:0)
    const b=w-round(max(0,2-i,left-h+i+1)*1.2)-(r()<.15?1:0)
    if(b<=a)continue
    const u=x+a,v=y+i,n=b-a
    rect(p,pal[0],u+1,v+depth+1,n)
    rect(p,pal[1],u,v+depth,n)
    rect(p,pal[2],u,v,n)
    if(n<3)continue
    rect(p,pal[3],u,v,n-1)
    const light=min(n-1,plane-a-i+round(r()*2))
    if(light>0)rect(p,pal[4],u,v,light)
    if(i<h*.63)rect(p,pal[5],u,v,i===0?n-1:1)
    if(cracked&&i<h*.58)rect(p,pal[2],x+scar-round(i*.6),v)
    if(n>7&&r()<.3)rect(p,pal[r()<.65?3:4],u+2+round(r()*(n-6)),v,2)
  }
}

/** A broken pavement follows the axis of each old foundation. */
export function ruinFooting(p:Ctx,x:number,y:number){
  const r=random(x*831+y*779)
  const moss=x< -420?'#aa922d':y< -290?'#33795b':'#598738'
  p.save()
  oval(p,'#18243743',x,y,28,25)
  for(let row=-3;row<=3;row++){
    const v=y+row*11
    for(let col=-2;col<=2;col++){
      const u=x+col*16+(row%2)*7
      if(abs(u-x)<13&&abs(v-y)<13||r()<.06+(row*row+col*col)*.066)continue
      const w=round(9+r()*6),h=round(6+r()*4)
      p.globalAlpha=.72+r()*.25
      slab(p,r,y<0&&r()<.76?slate:limestone,u-7,v-4,w,h,2)
      if(r()<.7){
        const a=u-6+round(r()*(w-4)),b=v+h-6
        rect(p,'#2c483e',a,b,4,2)
        rect(p,moss,a-1,b-1,4,2)
        rect(p,moss,a+3,b-2,2)
      }
    }
  }
  p.restore()
}

/** The flagging is intact at doorsteps, then breaks up where carts cross it. */
export function paving(p:Ctx,road:(x:number,y:number)=>number,water:(x:number,y:number)=>boolean){
  const r=random(2289)
  p.save()
  function apron(x:number,y:number,rows:number,breadth:number){
    for(let i=0;i<rows;i++){
      const v=y+9*i,k=i/rows
      const half=breadth*(1-k*.26)
      let u=round(x-half-r()*5)
      while(u<x+half-5){
        const w=min(round(x+half-u+r()*3),round(10+r()*8))
        if(r()>k*k*.98||i<2){
          const h=round(6+r()*2)
          p.globalAlpha=.96-k*k*.48
          const pal=r()<.43?flagstone:r()<.75?gritstone:sandstone
          slab(p,r,pal,u,v+round(r()),w,h,i<2?2:1)
        }
        u+=w+round(r())
      }
    }
  }
  apron(-174,-66,7,17)
  apron(11,-109,8,23)
  apron(-662,-49,8,16)

  // Short runs of curb stones at each turn of the village road.
  for(const [x,y,w] of [[-144,-24,14],[-128,-25,11],[-109,-25,17],
    [-228,37,11],[-212,34,13],[-201,31,9],[-185,27,16],
    [-70,21,10],[-58,29,12],[-45,42,8],[68,35,12],[82,41,14],
    [109,0,13],[124,1,16],[142,-1,9]]){
    p.globalAlpha=.53+.27*r()
    slab(p,r,r()<.5?flagstone:gritstone,x,y,w,round(5+r()*2),1)
  }

  // Traces of older paving along the verges. Avoid busy marks at crossings.
  for(let j=0;j<3900;j++){
    const x=round(r()*1880-940),y=round(r()*1330-665)
    const d=road(x,y)
    if(d>2||d< -11||water(x,y))continue
    if(abs(x+66)<240&&y> -135&&y<55||abs(x+662)<24&&y<20)continue
    const north=y< -300&&x> -420
    const stone=north?slate:r()>.6?flagstone:gritstone
    if(r()<.19){
      const w=round(9+r()*7)
      p.globalAlpha=(north ? .48 : .6)+r()*.24
      slab(p,r,stone,x-4,y-2,w,round(5+r()*2),1)
      if(r()<.6&&road(x-9,y)<0)slab(p,r,stone,x-13,y,8,5,1)
    }
    p.globalAlpha=.7
    for(let i=0;i<3;i++){
      const a=x+round(17*r()-8),b=y+round(11*r()-5),w=round(1+r()*3)
      rect(p,stone[1],a+1,b+1,w)
      rect(p,stone[5],a,b,w)
    }
  }
  p.restore()
}

const amber=['#7b371f','#c75922','#f68b2a','#ffca50']
const ochre=['#925022','#ce7e18','#f3ac22','#ffda5f']
const rose=['#712f52','#c25872','#ef8e9c','#ffccd1']
const mint=['#214646','#38785c','#65a96d','#9cc779']
const lime=['#30532f','#588331','#8cba41','#c7d753']

const petals=[
  ['#8b3034','#c63b32','#f05a37','#ff9754','#ffd78c'], // poppies
  ['#926552','#d8b381','#fff1c1','#fff9de','#fffffa'], // daisies
  ['#ac5b1d','#db8119','#ffb416','#ffdf49','#fff493'], // buttercups
  ['#402966','#653ca6','#8866df','#b9a2ff','#f0d7ff'], // lupines
  ['#832e58','#b63f77','#e16295','#ff9caf','#ffe2d8'], // bells
  ['#392962','#5e3a9a','#8058d5','#b895ff','#ebdfff'], // lavender
  ['#462669','#7349a4','#ac65d7','#dc99ef','#f9d6ff'],
]
let nursery:HTMLCanvasElement|undefined
/** Eight silhouettes per flower. Each 64x48 cell has a transparent outer gutter. */
export function flowerSheet(){
  if(nursery)return nursery
  const p=canvas(512,48*petals.length),r=random(296115)
  for(let k=0;k<petals.length;k++)for(let j=0;j<8;j++){
    const [shade,mid,hue,light,tip]=petals[k]
    const spire=k===3||k>=5,lav=k>=5
    const base=k*48+44,center=j*64+32,wind=r()*7-3.5
    const stems=round((lav?18:8)+r()*5-(j%4)*1.5)
    const leaves=lav?['#1e4042','#326354','#619764','#abca83']:['#245137','#428037','#84af3f','#c6d95c']
    oval(p,leaves[0],center,base-1,18,2)
    for(let i=0;i<stems;i++){
      const side=r()*2-1,x=center+side*17,y=base-3+i/stems*3
      const h=(.61+.39*r())*(1-.36*abs(side))*(spire?34:29)
      const u=round(x+side*4+wind),v=round(y-h)
      line(p,leaves[0],x,y,u,v,2)
      line(p,leaves[2],x-1,y-1,u-1,v)
      // Alternating lanceolate leaves, with sun along one edge.
      for(const d of [-1,1]){
        const a=x+(u-x)*.18,b=y-h*r()*.27
        const m=a+d*(4+r()*4),n=b-3-r()*6
        line(p,leaves[0],a,b,m,n,3)
        line(p,leaves[1],a,b-1,m,n-1,2)
        line(p,leaves[r()<.65?2:3],a,b-1,m,n-2)
      }
      if(i%7===0){
        oval(p,mid,u,v,2,2);rect(p,light,u-1,v-1,2,2)
      }else if(spire){
        const len=round(h*(lav ? .39 : .49))
        for(let l=len;l>=0;l-=2){
          const m=round(u+(x-u)*l/h),n=v+l
          const a=l<3||lav&&i%4===0?1:lav?2:3
          rect(p,shade,m-a+1,n,a*2,3)
          rect(p,l>len*.68?mid:hue,m-a,n,a*2,2)
          rect(p,l>len*.46?light:tip,m-a+(l%4?1:0),n-1,a,2)
        }
      }else if(k===0||k===4){
        const flip=k===0?1:-1
        oval(p,shade,u,v+1,5,3);oval(p,hue,u-1,v,4,3)
        rect(p,mid,u-1,v,5,3);rect(p,light,u-4,v-2*flip-1,4,3)
        rect(p,hue,u+1,v-3*flip-1,4,3);rect(p,tip,u-4,v-2*flip-1,3)
        if(k===0)rect(p,'#5e3031',u,v-1,3,2)
      }else{
        oval(p,shade,u,v+1,5,3)
        for(let l=0;l<5;l++){
          const a=l*1.257+side
          oval(p,l<3?hue:tip,u+cos(a)*3,v+sin(a)*2,2,2)
        }
        rect(p,k===1?'#e09515':mid,u-1,v-1,3,3)
        rect(p,k===1?'#ffcd25':light,u-1,v-1,2,2)
      }
    }
    if(lav){
      // A low silver-green collar of new shoots around the woody stems.
      for(let t=-4;t<=4;t++){
        const d=(t%3)*2,x=center+t*4,y=base-1
        line(p,leaves[1],x,y,x+d,y-4-abs(d),2)
        line(p,leaves[3],x-1,y-2,x+d-1,y-5-abs(d))
      }
    }
  }
  return nursery=p.canvas
}

// Include the corners of the root ball so that the flower plane cannot
// straddle an obstacle on a slope or lean through the toes of a rock.
export function roomToGrow(x:number,y:number,w:number,walkable?:(x:number,y:number)=>boolean){
  if(!walkable)return true
  const side=w*.41
  return walkable(x,y)&&walkable(x-side,y-3)&&walkable(x+side,y-3)
    &&walkable(x-side,y+2)&&walkable(x+side,y+2)
}

type Plant={x:number,y:number,w:number,k:number,form:number}
let plants:Plant[]|undefined
/** Satellite plants follow the wind outwards, with a smaller, looser fringe. */
export function wildBeds(){
  if(plants)return plants
  const r=random(837202),beds:Plant[]=[]
  const village=[[-211,73,1],[-138,95,3],[-81,67,2],[-39,142,0],[82,103,4],[77,164,1],[167,68,2],[-144,214,3]]
    .map(([x,y,color])=>({x,y,color,size:20,region:0}))
  for(const {x,y,size,color,region} of [...village,...blooms()]){
    const angle=r()*6.28,n=(size>=20?4:1)+Math.floor(r()*r()*(size>12?7:3))
    for(let i=0;i<n;i++){
      const d=i*(7+4*r()),a=angle+(r()-.5)*1.45
      const u=round(x+cos(a)*d),v=round(y+sin(a)*d*.74)
      const w=round((size+7)*(1+r()*.45)/(1+.21*i))
      if(road(u,v)<w*.39||water(u,v)||water(u-w*.4,v)||water(u+w*.4,v))continue
      const k=i>0&&r()<.21?(region===1?2:1):color
      beds.push({x:u,y:v,w,k,form:Math.floor(r()*8)})
    }
  }
  return plants=beds
}

/** Low, overlapping leaves and windblown litter. Taller grass is grown in 3D. */
export function thickets(p:Ctx,road:(x:number,y:number)=>number,water:(x:number,y:number)=>boolean){
  const r=random(637582)
  function leaf(x:number,y:number,pal:string[],size:number){
    const d=r()<.5?1:-1
    if(size<4){
      rect(p,pal[0],x,y+1,size)
      rect(p,pal[2],x,y,size)
      rect(p,pal[3],x+d,y-1,size-1)
      return
    }
    for(let i=0;i<size;i++){
      const u=x+d*i,v=y-round(i*.65),wide=i>0&&i<size-1
      rect(p,pal[0],u,v+2)
      rect(p,pal[1],u,v+1)
      rect(p,pal[2],u,v-(wide?1:0),1,wide?2:1)
      if(i>1)rect(p,pal[3],u,v-1)
    }
  }
  p.save()
  for(let j=0;j<560;j++){
    const x=round(r()*1880-990),y=round(r()*1440-720)
    const autumn=x< -440,north=y< -300
    if(water(x,y)||road(x,y)<(autumn?-6:13))continue
    p.globalAlpha=.57+r()*.33
    if(autumn){
      // Narrow ribbons of leaves blown across the edge of the path.
      const n=round(4+r()*8)
      for(let i=0;i<n;i++){
        const d=round(r()*36-18)
        leaf(x+d,y+round(r()*11+d*.28),r()<.52?amber:ochre,round(2+r()*4))
      }
    }else{
      const pal=north||y>265?mint:lime
      const angle=r()*6.28,count=round(2+r()*5),fern=pal===mint&&r()<.55
      for(let i=0;i<count;i++){
        const d=i*(4+r()*4)
        const u=x+round(cos(angle)*d+r()*8),v=y+round(sin(angle)*d*.62+r()*6)
        if(water(u,v)||road(u,v)<10)continue
        if(fern){
          for(let a=-1;a<=1;a++){
            const h=round(6+r()*7)
            line(p,pal[0],u,v,u+a*h,v-h)
            for(let t=2;t<=h;t+=2)leaf(u+a*t,v-t,pal,t<h-2?4:2)
          }
        }else{
          for(let t=0;t<3+i%3;t++)leaf(u+round(r()*8-4),v+round(r()*6-3),pal,round(2+r()*4))
        }
      }
    }
  }
  const sheet=flowerSheet()
  for(const {x,y,w,k,form} of wildBeds()){
    p.globalAlpha=.30
    oval(p,'#1b4335',x+2,y+1,w*.44,w*.14)
    p.globalAlpha=.76
    p.drawImage(sheet,64*form,48*k,64,48,x-round(w*.5),y-round(w*.34),w,round(w*.43))
    p.globalAlpha=.8
    for(let t=0;t<4;t++){
      const u=x+round(w*(r()-.5)),v=y+round(w*(r()-.5)*.51)
      rect(p,petals[k][1],u,v,2)
      rect(p,petals[k][3],u,v-1,2)
    }
  }
  // Light drifts of petals beneath the two cherry trees.
  for(const [x,y] of [[128,-58],[156,266]]){
    for(let j=0;j<17;j++){
      const u=x+round(r()*84-47),v=y+round(r()*52-10)
      if(water(u,v)||road(u,v)< -5)continue
      p.globalAlpha=.6+r()*.3
      for(let i=0;i<5;i++)leaf(u+round(r()*15-7),v+round(r()*7-3),rose,round(2+r()))
    }
  }
  p.restore()
}

/** Mossy limestone ruins. Keystones are carved with the same lozenge as the Link. */
export function pillar(seed:number,h:number,crystal=false){
  const p=canvas(44,h+18),s=random(seed),bottom=h+16
  const pal=crystal?['#273048','#374454','#515c72','#67788a','#8097a0','#b6c4bc','#dbdfbf']:['#2c3237','#444742','#625e50','#797463','#928d79','#b2ac8c','#dbd799']
  function course(x:number,y:number,w:number,h:number){
    rect(p,pal[0],x,y,w,h+1)
    rect(p,pal[2],x+1,y+1,w-2,h-2)
    rect(p,pal[4],x+1,y+1,w*.68,h-2)
    rect(p,pal[1],x+w-5,y+1,4,h-1)
    rect(p,pal[5],x+1,y,4,h-2)
    rect(p,pal[6],x+1,y,w-4,2)
    for(let i=0;i<h;i++){
      const u=x+s()*(w-7),v=y+s()*(h-1)
      rect(p,pal[2+round(s()*3)],u,v,round(s()*4),1)
    }
  }
  course(2,bottom-10,40,11);course(5,bottom-16,34,7)
  const top=bottom-h
  course(9,top+6,26,h-22)
  for(let i=0;i<4;i++)rect(p,pal[3],12+i*4,top+11,1,h-32)
  course(7,top+6,30,7);course(3,top,38,7)
  for(let i=0;i<3;i++){
    const x=round(13+s()*17),y=round(top+s()*(h-12))
    line(p,pal[1],x,y,x-5,y+6);line(p,pal[1],x-5,y+6,x-3,y+10)
  }
  if(h>50){
    for(let i=-9;i<=9;i++){
      const w=round((9-abs(i))*.7)
      rect(p,pal[0],18-w,top+26+i,w*2+2)
      if(w>1)rect(p,crystal?'#66fff0':'#ffb25d',19-w,top+26+i,w*2)
      if(w>2)rect(p,pal[1],20-w,top+26+i,w*2-2)
    }
  }
  for(let i=0;i<80;i++){
    const x=round(5+s()*25),y=round(top+s()**3*18)
    rect(p,'#305343',x,y,4,3);rect(p,s()>.5?'#5c9542':'#82b641',x,y,3)
  }
  return p.canvas
}

// Precompute speckled light so the renderer only composites one layer per frame.
export function lightMap(){
  const p=canvas(mapWidth,1440),s=random(72464)
  p.translate(1000,720)
  for(let n=0;n<230;n++){
    const x=s()*2000-1000,y=s()*1440-720
    const r=28+s()*85
    const grad=p.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,'#0e18455e');grad.addColorStop(1,'#0d255100')
    p.fillStyle=grad;p.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let [x,y,r] of [[-247,42,99],[128,-27,64],[245,70,72],[-388,112,86],[-45,-122,40],[91,202,108],[335,-104,110],[990,80,74],[1197,273,62],[1466,-134,55],[1260,-460,112]]){
    for(let i=0;i<95;i++){
      const a=s()*6.28,d=s()*r,u=x+cos(a)*d,v=y+sin(a)*d*.55
      p.globalAlpha=.04+s()*.13
      oval(p,'#192149',u,v,round(6+s()*14),round(3+s()*7))
    }
    for(let i=0;i<160;i++){
      const a=s()*6.28,d=s()*r,u=x+cos(a)*d,v=y+sin(a)*d*.55
      p.globalAlpha=.02+s()*.075
      for(let j=0;j<6;j++)rect(p,'#ffe294',u+s()*8,v+s()*4,2+s()*3,1+s()*2)
    }
  }
  p.globalAlpha=1
  return p.canvas
}
