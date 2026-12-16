import {canvas,random,round,rect as b,oval as o,line as l,type Ctx} from './pixels'
const {min,max,sin,cos,abs}=Math
const shades=(hex:string)=>hex.split(' ').map(v=>'#'+v)
export const shade=(ramp:string[],i:number)=>ramp[min(ramp.length-1,max(0,round(i)))]
export const slate=shades('202938 303b4e 455365 5b697e 737e8b 919798 abb1ac c6c6b5 ded9ba fff2ca')
export const moss=shades('1e3832 305042 496933 658533 86ad3b b6d447 e2ee71')
const crystalBlue=shades('132742 213f68 21658e 1999ac 2bd2d6 71f4ec beffed ffffff')

function rgba(hex:string){
  const rgb=parseInt(hex.slice(1,7),16)
  const a=hex.length===9?parseInt(hex.slice(7),16):255
  return ((a<<24)|((rgb&255)<<16)|(rgb&0xff00)|(rgb>>16))>>>0
}
const stoneColors=slate.map(rgba)
const mossColors=moss.map(rgba)
const gemColors=crystalBlue.map(rgba)

// Reuse a bounded set of tiny bank pebbles. Large rocks and mineral
// deposits each have their own geology and silhouette.
const pebbles=new Map<number,HTMLCanvasElement>()
export function stone(seed:number,r=16,crystal=false){
  if(crystal || r<4 || r>11)return paintStone(seed,r,crystal)
  const key=r*8+(Math.imul(seed^(seed>>>8),0x9e3779b9)>>>29)
  let pebble=pebbles.get(key)
  if(!pebble){
    pebble=paintStone(key*1031,r,false)
    pebbles.set(key,pebble)
  }
  return pebble
}
function paintStone(seed:number,r:number,crystal:boolean){
  const p=canvas(2*r+8,2*r+10),s=random(seed*373+1),x=r+4,y=2*r+7
  // Hundreds of these line the banks. Rasterize directly into one buffer per
  // sprite to avoid submitting a separate canvas operation for each pixel.
  const data=p.createImageData(p.canvas.width,p.canvas.height),pixels=new Uint32Array(data.data.buffer)
  const stride=data.width
  function spot(color:number,u:number,v:number,w=1,h=1){
    const x0=max(0,u),x1=min(stride,u+w)
    for(let j=max(0,v);j<v+h;j++)pixels.fill(color,j*stride+x0,j*stride+x1)
  }
  // Each rock has a broken ridge, a scree-covered foot and a few planes
  // divided by diagonal fault lines. Rim light follows their changes in angle.
  function rock(cx:number,base:number,w:number,h:number,light:number){
    const slant=(s()-.5)*.61
    const lobe=s()*.36-.23,plane=.12+s()*.29,crack=s()*1.14-.54
    const ridge=.16+s()*.30,cap=.21+s()*.39,drift=s()-.5
    const jitter=Array.from({length:32},()=>s()-.5)
    const rim:number[]=[]
    for(let i=0;i<h;i++){
      const v=i/h,a=v-.5
      const left=max(-1,-.60-v*1.25,-cap-v*2.7,-.82-(1-v)*1.6)+a*slant
      const right=min(1,.70+v*.49,cap+v*1.43,.79+(1-v)*1.4)+a*slant
      const edge=round(w*left+jitter[i%32]*1.3),end=round(w*right+jitter[(i+7)%32]*1.6)
      const row=base-h+i,shift=jitter[(i>>1)%32]
      for(let j=edge;j<=end;j++){
        const u=j/w,fracture=jitter[(i+(j>>2))&31],grit=s()
        const cut=(ridge+u*drift*.29-abs(u)*.18-v)*h+fracture*.8
        const flank=(u-plane-a*.48)*w+shift*.9
        const facet=(u+.56-a*.22-lobe)*w+shift*1.4
        const vein=abs((u-crack+v*.17+abs(v-.31)*drift)*w+shift)
        let value=cut>0?7.2+min(.9,-u):flank>0?2.45:facet<0?5.8:4.55
        if(cut>0 && cut<1.1)value+=1.25
        if(cut<0 && cut> -1.2)value-=1.1
        if(flank<0 && flank> -1 && cut<0)value+=.75
        if(cut<0 && facet>0 && facet<1)value-=1.25
        if(u>.75 && cut<=0)value+=.55
        if(vein<.75 && v<.64 && h>8 && cut<2)value-=2
        if(vein>=.75 && vein<1.5 && v<.46 && h>8 && cut<2)value+=1.35
        value+=fracture*.5+jitter[((i>>2)*3+(j>>2))&31]*1.3+light
        if(i===0 || j===edge)value+=1
        if(j===end)value-=1.6
        if(v>.72)value-=max(0,(v-.72)*11+(u+.3)*.65)
        if(grit<.08)value+=1.1
        if(grit>.93)value-=1.2
        if(i===h-1)value=1+u
        if(cx+j>=0 && cx+j<stride)pixels[row*stride+cx+j]=stoneColors[min(9,max(0,round(value)))]
        if(rim[j+w+2]===undefined)rim[j+w+2]=row
      }
    }
    if(w<6)return
    // Moss on one shoulder and tiny flecks of pale lichen on the lit face.
    const side=s()<.7?-1:1, patches=w*.65
    for(let i=0;i<patches;i++){
      const j=round((.20+s()*.57)*w*side)
      const v=(rim[j+w+2]??(base-h+1))+round(s()*h*.12)
      const t=side<0?4:3
      spot(mossColors[t-2],cx+j,v+1,2+round(s()*1.9),1+round(s()*1.6))
      spot(mossColors[t-1],cx+j,v,3,2)
      spot(mossColors[t],cx+j,v-1,2)
      if(s()<.74)spot(mossColors[t+1],cx+j-1,v-1)
      if(s()<.3)spot(mossColors[t+1],cx+j-1,v-2)
      if(s()<.5)spot(0xff98cac7,cx+j,v+4,2)
    }
  }
  const ry=max(1,round(.16*r))
  for(let j=-ry;j<=ry;j++){
    const half=round((r+2)*Math.sqrt(1-(j/(ry+.24))**2))
    spot(0x61402513,x+1-half,y-1+j,2*half+1)
  }
  const h=round(r*(.74+s()*.62))
  rock(x,y,r,h,0)
  if(r>10){
    const dir=s()<.7?1:-1
    rock(x+round(.70*r)*dir,y,round((.26+s()*.19)*r),round(r*(.37+s()*.32)),-.5-.35*dir)
    rock(x-round(.79*r)*dir,y+1,round(.28*r),round(r*(.25+s()*.2)),-.35+dir*.25)
    for(let i=0;i<r;i++){
      const u=x+round((s()-.5)*r*1.79),v=y-round(s()*2)
      spot(mossColors[1],u,v,3,2)
      spot(mossColors[2],u,v-1,2)
      if(s()<.68)spot(mossColors[4],u,v-1)
    }
  }
  if(crystal){
    const crystals=[
      [-.23-s()*.34,.68+s()*.52,-.30],
      [s()*.44-.15,1.05+s()*.43,.02],
      [.25+s()*.37,.59+s()*.38,.35]
    ]
    for(const [slant,height,offset] of crystals){
      const base=y-round(h*.60),t=min(base-1,round(r*height)),radius=max(2,round(r*.19))
      for(let i=0;i<t;i++){
        const u=x+round(r*offset+slant*i),v=base-i,tip=(t-i)/(radius*1.9)
        const w=max(0,round(radius*min(1,tip)-.5))
        const strength=min(0,i/t*8-2.6)
        for(let j=-w;j<=w;j++){
          let tone=j===-w||j===w?1:j< -1?5:j<1?4:2.5
          if(tip<1)tone+=1.45
          if(j===-1&&tip<2)tone+=1.8
          if(i+j===round(t*.57))tone++
          if(u+j>=0&&u+j<stride)pixels[v*stride+u+j]=gemColors[min(7,max(0,round(tone+strength)))]
        }
        if(i===t-2){spot(0xffeeffff,u-2,v,5);spot(0xffeeffff,u,v-1,1,3)}
      }
    }
    // A few shattered chips in front of the growth avoid a perfectly flat seam.
    for(let i=0;i<r*.8;i++){
      const u=x+round((s()-.5)*r*.9),v=y-round(h*.6+s()*2)
      const glint=round(s()*3)
      spot(gemColors[0],u,v+1,3,2)
      spot(gemColors[1+glint],u,v,3,2)
      spot(gemColors[3+glint],u,v,2)
    }
  }
  p.putImageData(data,0,0)
  return p.canvas
}

const foliage=[
  shades('102e37 0c4041 115347 176b42 268445 409739 61af38 8ac632 b0d943 cbe75d f6f893'),
  shades('302535 553235 7d402c 9a4a21 c25d1f db7924 f09823 f7b62d fbd541 fbe869 fff5a8'),
  shades('102339 143447 124b4a 115d51 167b5f 279366 40a960 60c166 87d961 aee779 e4f7a4'),
  shades('172c3c 213e47 32534e 366052 47764f 5d8a53 749e56 94af61 b4c976 d8dc8b f8edb0')
]
export function shrub(seed:number,kind=0){
  // The main stem leans into the light, with low growth on its sheltered
  // side. Branch length and crown height vary independently of the hitbox.
  const s=random(Math.imul(seed,7919)),pal=foliage[kind],shape=seed%6
  const spread=[20,22,17,18,24,16][shape],rise=[21,16,24,19,14,26][shape]
  const p=canvas(2*spread+18,rise+18),cx=spread+9,base=rise+14
  const lean=(s()-.5)*spread*.72
  const f=(t:number)=>shade(pal,t)
  o(p,'#0b1c3359',cx+1,base,spread,3)
  o(p,pal[0],cx,base-4,spread*.81,5)
  const clumps=[]
  for(let branch=0;branch<5;branch++){
    const side=(branch-2)*.5
    const h=(rise-4)*(1-side*side*.68)*(.71+s()*.29)
    const dx=side*(spread-4)+lean*(1-abs(side))
    l(p,pal[1],cx,base,cx+dx,base-h,2)
    for(let i=0;i<3;i++){
      const u=1-i*.34
      const x=round(cx+dx*(.8+u*.2)+s()*6-3)
      const y=round(base-3-u*h+s()*3)
      const r=round((i===0?5:6)+s()*2-abs(side))
      clumps.push({x,y,r,light:1.6-x/(cx*.8)-y/(base*.54)+s()*1.7})
    }
  }
  clumps.sort((a,b)=>a.y-b.y)
  for(const {x,y,r,light} of clumps){
    o(p,f(light+1),x,y,r,r-2)
    // Cluster individual bent leaves into sprays, revealing cooler undersides.
    for(let j=0;j<24;j++){
      const a=s()*6.28,d=Math.sqrt(s())*r
      const u=x+round(d*cos(a)),v=y+round(d*sin(a)*.69)
      const base=3.35+light+(y-v)*.55+(x-u)*.13+s()*1.7
      const dir=cos(a)>0?1:-1
      b(p,f(base-3),u-1,v+1,4,2)
      b(p,f(base-1),u-1,v,4,2)
      b(p,f(base),u-1+dir,v-1,3,2)
      b(p,f(base+1),u-1+dir,v-1,2)
      if(s()<.6)b(p,f(base+1),u+2*dir,v-2)
    }
    if(light>0 && s()<.6){
      const u=x+round(s()*6-3),v=y-r+1
      // An occasional spray of young leaves stands clear of the main body.
      l(p,f(2),u,v+3,u-1,v-2)
      b(p,f(5),u-3,v-2,3,2);b(p,f(8),u-4,v-3,3)
      b(p,f(6),u,v-1,3);b(p,f(7),u+1,v-2,2)
      b(p,f(9),u+3,v-3)
    }
    if(shape===3 && s()<.33){
      for(const [a,d] of [[0,0],[2,2],[-1,3]]){
        b(p,'#5f2339',x+a-1,y+d,3,3)
        b(p,'#d63445',x+a-1,y+d,3,2)
        b(p,'#ffb484',x+a-1,y+d)
      }
    }
    if((shape===1||shape===5)&&s()<.31){
      const bloom=kind===1?'#ffcd72':kind===2?'#a2c6fa':kind===3?'#dca6f5':'#fff4cd'
      for(let j=0;j<4;j++){
        const u=x+round(s()*8-4),v=y-round(s()*5)
        b(p,'#443149',u-1,v,3,2);b(p,bloom,u-1,v-1,3,2);b(p,'#fff5b1',u,v-2)
      }
    }
  }
  // Arcing fronds on the low outer shoots, offset from the upper leaves.
  if(shape===4||shape===2)for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const start=cx+d*(spread-8),w=6+round(s()*6),h=5+round(s()*12)
      for(let j=0;j<=w;j++){
        const t=j/w,u=start+j*d,v=base-1-h*t*(1.9-t)
        b(p,f(2+i*.5),u,v,1,3)
        if(j%2)b(p,f(4+t*4),u-1,v-1,3,2)
        else b(p,f(5+t*4),u,v)
      }
    }
  }
  return p.canvas
}

export const wood=shades('241e2a 3e2930 553534 704737 8b5a40 a3714c bd8d5c d6a96e ebc789 ffe6ac')
export const iron=shades('161d31 273041 354455 586473 85919c b8c1be efe2ba')
export const brass=shades('472d2a 74452a 996133 c18442 e5ad54 fdda78 fff3bd')
const greenery=shades('152e32 1d433b 2c603a 408036 619c37 97be38 cbe459 f7f9a0')
type Rand=()=>number

// Timber uprights with split grain, worn corners and visible end rings.
function post(p:Ctx,x:number,y:number,h:number,w:number,s:Rand){
  const top=y-h
  b(p,wood[0],x+1,top,w-2,h)
  b(p,wood[0],x,top+1,w,h-2)
  const lit=round(w*.59)
  for(let i=1;i<w-1;i++){
    const tone=i===1?6.6:i<=lit?5-(i%3)*.65:i===lit+1?1.35:2.2
    b(p,shade(wood,tone),x+i,top+2,1,h-3)
    for(let k=0;k<h/6;k++){
      const v=top+3+round(s()*(h-5)),length=min(y-v-1,round(1+s()*7))
      b(p,shade(wood,tone+s()*3-1.6),x+i,v,1,length)
    }
  }
  b(p,wood[6],x+1,top,w-2,3)
  b(p,wood[8],x+1,top,w-3)
  b(p,wood[8],x,top+1,1,2)
  b(p,wood[7],x+1,top+2,w-4)
  b(p,wood[4],x+2,top+1,w-5)
  b(p,wood[2],x+w-3,top+2,3)
  b(p,wood[9],x+1,top+2)
  b(p,wood[2],x+2,top+3,1,round(1+s()*3))
  b(p,'#1c183244',x,y-round(h*.22),w,round(h*.22))
  b(p,'#18112d65',x,y-3,w,2)
}

export function band(p:Ctx,x:number,y:number,w:number){
  b(p,iron[0],x,y,w,4)
  b(p,iron[3],x,y,w-1)
  b(p,iron[2],x+1,y+1,w-2,2)
  b(p,iron[1],x+w-3,y+1,2,2)
  b(p,iron[4],x+1,y,2,3)
  b(p,iron[5],x+1,y,2)
  b(p,iron[0],x+3,y+1,2,2)
  b(p,iron[5],x+3,y+1)
}

export function bolt(p:Ctx,x:number,y:number){
  b(p,wood[1],x-1,y,3,3)
  b(p,iron[2],x-1,y,2,2)
  b(p,iron[5],x-1,y,2)
  b(p,iron[6],x-1,y)
}

export function ivy(p:Ctx,x:number,y:number,len:number,s:Rand){
  for(let j=0;j<len;j++){
    const u=x+round(j*.24+sin(j*.51)),v=y+j
    b(p,greenery[0],u,v)
    if(j%2===0){
      const d=j%4===0?-1:1,lit=round(4+s()*2-j/len*2)
      b(p,greenery[0],u+d-1,v+1,3,2)
      b(p,greenery[lit-2],u+d-1,v,3,2)
      b(p,greenery[lit-1],u+d*2-1,v,3)
      b(p,greenery[lit+1],u+d*2-1,v)
    }
  }
}
export function tufts(p:Ctx,x:number,y:number,s:Rand){
  for(let j=0;j<7;j++){
    const u=x+round(s()*10-5),h=1+round(s()*4),d=round(s()*2-1)
    l(p,greenery[1],u,y-1,u+d,y-h)
    b(p,greenery[2+round(s())],u+d-1,y-h,1,2)
    b(p,greenery[4+round(s()*2)],u+d-1,y-h-1)
  }
}

// The arch is shared by the planks, railings, piers and their shadows.
const rise=(x:number)=>round(4-4*((x-85)/85)**2)
export function fence(n:number,bridge=false){
  const p=canvas(n*27+9,26),s=random(n*14827+(bridge?319:0))
  const posts=Array.from({length:n+1},(_,i)=>bridge?4-rise(i*27+4):round(s()*2)+1)
  for(let k=0;k<n;k++){
    const x=k*27+4,sag=bridge?0:1+round(s())
    for(let j=0;j<2;j++){
      const y=j*9+4
      for(let i=0;i<27;i++){
        const t=i/27
        const v=round(y+posts[k]*(1-t)+posts[k+1]*t+sin(t*3.14)*sag)
        const light=i<8?-2:i>23?-.8:0
        b(p,wood[0],x+i,v,1,6)
        b(p,shade(wood,4+light),x+i,v+1,1,4)
        b(p,shade(wood,7+light+s()),x+i,v)
        b(p,shade(wood,5+light+s()),x+i,v+1)
        b(p,shade(wood,3+light+sin(i*.67)),x+i,v+3)
        if(s()<.16)b(p,shade(wood,4+light+round(s()*3)),x+i,v+2,2)
        if(s()<.09)b(p,wood[1],x+i,v+4,2)
        if(i===7 || i===20)b(p,wood[2],x+i,v+1,1,2)
      }
      b(p,wood[2],x+10,y+posts[k]+sag+2,4)
      b(p,wood[5],x+11,y+posts[k]+sag+3,4)
    }
  }
  for(let i=0;i<=n;i++){
    const x=i*27,t=posts[i]
    post(p,x,26,26-t,9,s)
    if(bridge){
      band(p,x,t+3,9)
      b(p,wood[0],x,t+2,9)
      b(p,iron[2],x,t+1,9)
      b(p,iron[4],x+1,t,7,2)
      b(p,iron[6],x+1,t,4)
      b(p,iron[5],x+2,t+1,4)
      b(p,iron[3],x+6,t+1,2)
      b(p,brass[4],x+1,t+3,5)
      b(p,brass[6],x+1,t+3,2)
      band(p,x,21,9)
    }else{
      bolt(p,x+3,t+6)
      bolt(p,x+3,t+15)
      tufts(p,x+4,26,s)
      if(i<n && s()<.42)ivy(p,x+8,t+3,7+round(s()*7),s)
      if(i>0 && s()<.36)ivy(p,x-7,t+11,7,s)
    }
  }
  return p.canvas
}

export function deck(p:Ctx,x:number,y:number){
  const s=random(17)
  for(let i=0;i<12;i++){
    b(p,'#1619375a',x+6+i,y+38+i,166)
  }
  b(p,'#192137',x-3,y-31,178,73)
  // Nail dark transverse stringers along the arch and break the outline
  // with short support piles reaching below the lower rail.
  for(let i=0;i<171;i++){
    const v=y+42-rise(i)
    b(p,wood[1],x+i,v-9,1,10)
    b(p,wood[2],x+i,v-2,1,2)
    b(p,wood[4],x+i,v-3,1)
    b(p,wood[0],x+i,v+1,1)
  }
  for(let i=0;i<17;i++){
    const u=x+i*10,v=y-27-rise(i*10+5),length=63+round(s()*2)
    const wear=round(s()*2)-1
    const base=5.1+wear*.51-abs(i-8)*.065
    const grain=(t:number)=>shade(wood,base+t)
    b(p,wood[0],u,v-1,10,length+4)
    b(p,wood[2],u,v,10,length+2)
    b(p,grain(0),u,v,9,length)
    b(p,grain(-1),u+6,v,3,length)
    b(p,grain(1.7),u,v,2,length)
    b(p,grain(2.4),u,v,1,length)
    for(let j=0;j<28;j++){
      const a=round(s()*7),z=round(s()*(length-9)),h=2+round(s()*7)
      const tone=s()*2.9-1.35-a*.095
      b(p,grain(tone),u+a+1,v+z,1,h)
      if(s()<.37)b(p,grain(tone+.6),u+a,v+z+h-2,1,3)
    }
    const knot=u+round(3+s()*3),d=v+14+round(s()*32)
    if(s()<.57){
      o(p,grain(1),knot,d,2,4)
      o(p,grain(-1.6),knot,d-1,1,3)
      b(p,grain(-2.2),knot,d-3,1,4)
      b(p,grain(-1),knot,d-6,1,3)
      b(p,grain(.6),knot-1,d-1,1,3)
    }
    for(const z of [v+8,v+length-7])bolt(p,u+4,z)
    b(p,grain(1.5),u,v+length-1,8)
    b(p,wood[3],u+1,v+length,6)
    b(p,wood[1],u+6,v+length,2)
    b(p,'#12162e36',u,v+length-7,10,9)
  }
  for(let i=0;i<=6;i++){
    const u=x+27*i,v=y+46-rise(i*27+4)
    post(p,u,v,13,9,s)
    band(p,u,v-6,9)
    b(p,wood[0],u,v-2,9,2)
  }
  for(let i=0;i<169;i++){
    const v=y-19-rise(i)
    const j=i%27
    b(p,'#17143142',x+i,v-9,1,15)
    b(p,'#17143147',x+i,v,1,5)
    b(p,'#17143165',x+i+5,v+9,1,3)
    if(j<7)for(let k=0;k<15;k++)b(p,'#14103270',x+i+round(k*.58),v+k)
  }
  // Old dressed stones bed the end timbers into the river banks.
  for(const dx of [-1,1]){
    const u=dx===1?x+166:x-7
    let v=y-31
    for(const h of [13,9,13,11,10,16]){
      const w=10+round(s()*2),left=u+round(s()*2)-1
      b(p,slate[1],left,v+1,w,h-1)
      b(p,slate[2],left+1,v,w-2,h)
      b(p,slate[3],left+1,v,w-2,h-2)
      b(p,slate[5],left+1,v,w-4,h-3)
      b(p,slate[7],left+1,v,w-3)
      b(p,slate[6],left+1,v+1,2,h-5)
      b(p,slate[8],left+1,v,2)
      for(let j=0;j<12;j++){
        b(p,slate[4+round(s()*2)],left+1+s()*5,v+1+s()*(h-5),2)
      }
      if(s()<.75){
        const q=left+round(3+s()*3)
        b(p,slate[3],q,v,1,2)
        b(p,slate[3],q-1,v+2,1,2)
        b(p,slate[6],q,v+2,1,2)
      }
      if(v<y-16 || v>y+17){
        for(let j=0;j<9;j++){
          const a=left+4+round(s()*5-3)+dx*3,d=v+round(s()*(h-4))
          b(p,moss[1],a,d,3,3)
          b(p,moss[2+round(s())],a-1,d-1,3,3)
          b(p,moss[4+round(s())],a-1,d-1,2)
        }
        tufts(p,left+5+5*dx,v+h,s)
      }
      v+=h
    }
  }
  p.drawImage(fence(6,true),x,y-39)
}

export function sign(){
  const p=canvas(44,55),s=random(237)
  post(p,17,55,54,10,s)
  band(p,17,4,10)
  band(p,17,45,10)
  for(let i=0;i<2;i++){
    const v=6+i*16
    p.save()
    if(i){p.translate(44,0);p.scale(-1,1)}
    b(p,'#17112983',17,v+12,10,4)
    for(let j=0;j<14;j++){
      const d=abs(6-j)
      b(p,wood[0],1,v+j,42-d)
      if(j===0||j===13)continue
      const shadeY=j===1?8:j===2?6:j===12?2:j>7?4:5
      b(p,wood[shadeY],2,v+j,40-d)
      if(j>2 && j<12){
        for(let k=0;k<3;k++){
          b(p,wood[shadeY+round(s()*2)-1],4+round(s()*23),v+j,2+round(s()*5))
        }
      }
      b(p,wood[3],2,v+j)
      b(p,wood[7],3,v+j)
      b(p,wood[j<7?7:2],41-d,v+j)
    }
    b(p,wood[1],2,v+5,4);b(p,wood[2],5,v+5,4)
    b(p,wood[2],4,v+10,7);b(p,wood[7],6,v+2,7)
    bolt(p,21,v+3);bolt(p,21,v+9)
    // Carved arrow and gilded inlay. The lower bevel catches the light.
    for(const dy of [1,0]){
      const c=dy?wood[1]:wood[9]
      // The east path leads to flowers in Bloomfen, west to Amberwood.
      if(i){
        b(p,c,11,v+4+dy,1,7)
        b(p,c,10,v+5+dy,3)
        b(p,c,9,v+6+dy,5)
        b(p,c,8,v+8+dy,7)
      }else{
        b(p,c,11,v+6+dy,1,5)
        b(p,c,10,v+3+dy,3,3)
        b(p,c,9,v+4+dy,5,2)
        b(p,c,10,v+6+dy,3)
        b(p,c,8,v+8+dy,2)
        b(p,c,9,v+9+dy,2)
        b(p,c,13,v+8+dy,2)
        b(p,c,12,v+9+dy,2)
      }
      b(p,c,27,v+6+dy,10,2)
      l(p,c,33,v+3+dy,36,v+6+dy,2)
      l(p,c,36,v+6+dy,33,v+9+dy,2)
    }
    if(!i)b(p,brass[2],11,v+5)
    p.restore()
  }
  ivy(p,16,3,8,s)
  ivy(p,18,34,10,s)
  tufts(p,17,55,s);tufts(p,27,55,s)
  return p.canvas
}

export function lamp(){
  const p=canvas(32,68),s=random(393)
  post(p,5,68,67,8,s)
  l(p,wood[0],10,19,19,9,3)
  l(p,wood[4],11,18,19,9,2)
  l(p,wood[7],11,17,19,9)
  b(p,wood[0],1,5,29,5)
  b(p,wood[7],2,5,27)
  b(p,wood[4],2,6,27,2)
  b(p,wood[2],15,7,8)
  b(p,wood[2],26,5,3,4)
  b(p,wood[6],26,6,2)
  band(p,5,5,8);band(p,5,19,8)
  band(p,5,54,8);band(p,5,60,8)
  ivy(p,3,4,9,s);ivy(p,5,50,12,s)
  tufts(p,9,68,s)
  // Chain and verdigris roof.
  b(p,iron[0],21,6,4,9);b(p,brass[3],22,7,2,6)
  b(p,iron[0],22,10,2,2)
  b(p,iron[6],22,7)
  const copper=shades('172238 283344 344b55 47706b 68a082 b2c391 fff0b2')
  for(let j=0;j<6;j++){
    const r=2+j
    b(p,copper[0],22-r,12+j,r*2+2)
    b(p,copper[2],23-r,12+j,r*2)
    b(p,copper[4],23-r,12+j,r)
    b(p,copper[5],23-r,12+j)
    b(p,copper[1],24,12+j,round(r/2))
    b(p,copper[3],21,12+j)
  }
  b(p,iron[0],15,17,16,2)
  b(p,brass[4],16,17,13);b(p,brass[6],17,17,6)
  b(p,iron[0],16,19,14,10)
  b(p,iron[0],17,29,12,3)
  b(p,brass[2],17,19,12,10)
  b(p,brass[3],18,29,10,2)
  for(let j=0;j<10;j++){
    const t=j<2?1:j>7?0:2,w=j>7?3:4
    b(p,brass[3+t],18,19+j,10)
    b(p,t===2?'#fffbd3':'#ffb83d',22,19+j,w)
    b(p,t===2?'#fff599':'#ffac34',18,19+j,w-1)
    b(p,brass[1],21,19+j)
    b(p,brass[1],26,19+j)
    b(p,'#ffb642',27,19+j)
  }
  b(p,'#fffff0',22,22,3,4)
  b(p,iron[0],16,31,14,2)
  b(p,brass[5],17,31,8);b(p,brass[2],25,31,4)
  b(p,iron[1],19,33,8);b(p,iron[0],21,34,4,2)
  b(p,brass[4],21,34,2)
  return p.canvas
}
