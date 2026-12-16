import {coastal,coastEnd} from './biome'
import {W,H as half,E as right} from './bounds'
import {flowerSheet,roomToGrow} from './landscape'
import {canvas,random,rect,oval,line,round,type Ctx} from './pixels'
import type {Quad} from './mesh'

const {sin,cos,min,max,abs,sqrt,floor}=Math
const left=840
const clamp=(v:number)=>min(1,max(0,v))
const smooth=(t:number)=>{t=clamp(t);return t*t*(3-2*t)}
function curve(a:number,b:number,c:number,d:number,t:number){
  return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))
}

// Headlands and sheltered inlets are shared by the land mesh, navigation,
// spray and surf. Even the fine rock edge is a continuous line.
const cape=[1736,1630,1600,1695,1655,1604,1670,1802,1742,1594,1564,1640,1660,1565,1625,1740,1697,1580,1625]
export function shore(y:number){
  const u=max(0,min(18,(y+720)/80)),j=min(17,floor(u))
  const extension=max(0,abs(y)-720)
  return min(1,extension/110)*(58*sin(extension/59)-81*sin(extension/126))+curve(cape[max(0,j-1)],cape[j],cape[j+1],cape[min(18,j+2)],u-j)
    +sin(y*.036)*9+sin(y*.083)*5+sin(y*.173)*1.8
}
export function coastCliff(y:number){
  const bay=min(abs(y+995)/86,abs(y-975)/125,abs(y+570)/92,abs(y+320)/67,abs(y-42)/128,abs(y-322)/74,abs(y-626)/88)
  return smooth((bay-.27)*1.3+.10*sin(y*.099)+.07*sin(y*.027))
}

type Stop=[number,number,number]
// Centre and verge radius. The two western approaches match the existing
// road until the paths reach the first forks in the low meadows.
const trails:Stop[][]=[
  [[807,17,26],[840,24,26],[885,27,25],[955,15,23],[1040,-4,23],[1153,8,22],[1285,-20,23],[1375,-14,22],[1463,-51,20],[1540,-94,31],[1540,-118,23]],
  [[1065,0,17],[1038,-78,16],[1047,-168,15],[1080,-269,23],[1080,-291,19]],
  [[1076,-253,15],[1143,-312,14],[1274,-349,16],[1353,-415,15],[1460,-452,25],[1460,-471,19]],
  [[1460,-453,15],[1510,-371,15],[1405,-290,14],[1378,-192,17],[1410,-118,17],[1462,-54,18]],
  [[1091,4,19],[1098,65,17],[1068,156,17],[1095,222,17],[1166,262,23],[1190,255,28]],
  [[805,399,16],[840,399,16],[917,399,16],[1006,365,16],[1067,312,17],[1157,263,18]],
  [[1189,259,22],[1264,265,16],[1340,332,17],[1460,367,24],[1460,341,19]],
  [[1458,362,14],[1438,285,15],[1396,217,14],[1422,127,15],[1387,65,16],[1375,-12,18]]
]
// The old post roads join the four bridge decks dead level. Curve the
// approach on dry land so the bank, road texture and map line up.
const outer:Stop[][]=[
  [[-920,399,16],[-782,364,15],[-610,398,18],[-426,452,16],[-241,380,14],[-71,359,16],[104,399,16],[370,399,16],[537,365,16],[695,418,16],[838,399,16]],
  [[-766,12,24],[-940,-5,23],[-1120,-68,21],[-1360,-20,22],[-1580,78,26],[-1790,14,16],[-1890,-206,14],[-1720,-357,14],[-1520,-482,16],[-1320,-427,17],[-1120,-68,17]],
  [[-1520,-482,17],[-1600,-660,16],[-1810,-846,21],[-1690,-1035,16],[-1410,-1042,17],[-1160,-875,14],[-849,-926,19],[-575,-810,15],[-238,-872,19]],
  [[-1580,78,18],[-1590,280,18],[-1410,429,22],[-1110,407,15],[-920,399,16]],
  [[-1590,280,14],[-1850,491,18],[-1780,741,15],[-1510,898,16],[-1320,1046,16],[-1030,900,20],[-774,1000,14],[-418,895,20],[0,933,16],[130,930,16],[380,930,16],[630,996,16],[850,930,14],[1120,847,19],[1340,956,18],[1500,889,15],[1475,637,14],[1460,367,16]],
  [[-1410,429,15],[-1283,648,13],[-1030,900,18]],
  [[-177,-612,16],[-214,-735,17],[-238,-872,21],[-79,-878,15],[112,-868,16],[386,-868,16],[585,-931,20],[846,-826,15],[1110,-984,22],[1406,-862,16],[1460,-453,15]],
  [[-418,895,16],[-632,703,15],[-610,398,16]],
  [[-12,590,21],[-20,723,16],[0,933,20],[27,1115,14]],
  [[615,570,15],[533,724,15],[630,996,20]],
  [[580,-586,16],[657,-746,15],[585,-931,18],[485,-1086,14]],
  [[-238,-872,15],[-363,-1068,16],[-588,-1122,19]],
  [[-849,-926,15],[-930,-652,14],[-726,-471,17]],
  [[1110,-984,15],[995,-733,17],[1080,-269,14]]
]
const stride=(right+W)/4+1
let distances:Float32Array|undefined
function roadField(){
  const data=new Float32Array(stride*(half/2+1)).fill(96)
  // Rasterise the signed distance to the travelling centre line once.
  // Sampling stays inexpensive even for a million terrain texels.
  function span(x:number,y:number,r:number,u:number,v:number,h:number){
    const dx=u-x,dy=v-y,len=dx*dx+dy*dy||1
    const a=max(0,floor((min(x,u)+W-127)/4))
    const b=min(stride-1,floor((max(x,u)+W+127)/4))
    const c=max(0,floor((min(y,v)+half-127)/4))
    const d=min(half/2,floor((max(y,v)+half+127)/4))
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
      const tx=-W+i*4-x,ty=j*4-half-y,t=clamp((tx*dx+ty*dy)/len)
      const px=tx-t*dx,py=ty-t*dy,k=i+j*stride
      data[k]=min(data[k],sqrt(px*px+py*py)-r-t*(h-r))
    }
  }
  for(const trail of [...trails,...outer]){
    let [x,y,r]=trail[0]
    for(let j=1;j<trail.length;j++){
      const a=trail[max(0,j-2)],b=trail[j-1],c=trail[j],d=trail[min(trail.length-1,j+1)]
      for(let step=1;step<=6;step++){
        const at=(i:number)=>curve(a[i],b[i],c[i],d[i],step/6)
        const u=at(0),v=at(1),h=at(2)
        span(x,y,r,u,v,h)
        x=u;y=v;r=h
      }
    }
  }
  return data
}
export function coastRoad(x:number,y:number){
  const a=distances??(distances=roadField())
  const u=max(0,min(stride-1,(x+W)*.25)),v=max(0,min(half/2,(y+half)*.25))
  return sample(a,u,v)
}
function sample(a:Float32Array,u:number,v:number){
  const i=min(stride-2,u|0),j=min(half/2-1,v|0),k=i+j*stride
  const dx=u-i,dy=v-j
  return ((1-dx)*a[k]+dx*a[k+1])*(1-dy)+((1-dx)*a[k+stride]+dx*a[k+stride+1])*dy
}

const farms=[
  [1150,1010,140,68,-.18],[1335,748,121,80,.22],[1144,-784,110,70,-.25],[1421,-1038,140,70,.18],
  [1190,-146,113,88,-.22],[1279,120,115,90,.32],[1062,459,141,100,-.20],
  [1375,495,137,84,.34],[1257,-478,148,72,.25],[1551,185,69,67,-.29]
]
/** Cultivated beds follow long, bowed rows with open lanes between. */
export function lavender(x:number,y:number){
  for(let i=0;i<farms.length;i++){
    const field=farms[i],dx=x-field[0]
    if(abs(dx)>field[2])continue
    const dy=y-field[1]-field[4]*dx+dx*dx*.0011
    const weight=1-(dx/field[2])**2-(dy/field[3])**2
    if(weight>0){
      const row=abs(dy-19*round(dy/19))
      return smooth(weight*4)*smooth((8.5-row)*.23)
    }
  }
  return 0
}

const pigments=(s:string)=>s.split(' ').map(c=>'#'+c)
const sage=pigments('215446 336848 508449 699b46 80ae49 99bf54 b1cf64 cddd78')
const oats=pigments('5b5c35 787535 93903a ada041 c8b149 dbbf59 e7d471 f2e391')
const path=pigments('976441 b47e50 c6965f daab71 e8c181 eecf95 f7dca6 ffedca')
const violet=pigments('233e47 325453 426551 54685a 66698c 8675af aa8aca c9acf0')
const chalk=pigments('425365 656a70 93877e b9a58f d5c2a7 e9dbbc f7eccc fff8de')
const tidal=pigments('ddf6db 9ff2d9 61e9d1 35d8c8 17bebc 0ca7ae 0b92a8 087ca2 0a6993 115587 184673 1c406b')
function pack(c:string){
  const n=parseInt(c.slice(1),16)
  return (0xff000000|((n&255)<<16)|(n&0xff00)|(n>>>16))>>>0
}
function mix(a:number,b:number,t:number){
  return (0xff000000|round((a&255)*(1-t)+(b&255)*t)|
    round(((a>>>8)&255)*(1-t)+((b>>>8)&255)*t)<<8|
    round(((a>>>16)&255)*(1-t)+((b>>>16)&255)*t)<<16)>>>0
}
const [green,gold,dust,flower,rock,ocean]=[sage,oats,path,violet,chalk,tidal].map(colors=>colors.map(pack))
const pasture=Array.from({length:16},(_,i)=>green.map((v,j)=>mix(v,gold[j],i/15)))
const sea=Array.from({length:89},(_,i)=>mix(ocean[i>>3],ocean[min(11,(i>>3)+1)],(i%8)*.125))
const level=(v:number)=>max(0,min(7,v|0))

function base(p:Ctx){
  const width=right-left,r=random(13081)
  const data=p.createImageData(width,half*2),pixels=new Uint32Array(data.data.buffer)
  const values=Float32Array.from({length:256*256},()=>r()-.5)
  const noise=(x:number,y:number)=>values[(x&255)+((y&255)<<8)]
  const slope=new Float32Array(width),light=new Float32Array(width)
  const roads=distances??(distances=roadField())
  for(let i=0;i<width;i++){
    slope[i]=cos(i*.027)*.19+sin(i*.055)*.11
    light[i]=sin(i*.041)*.46+cos(i*.097)*.29
  }
  let pos=0
  for(let y=-half;y<half;y++){
    const edge=shore(y),cliff=coastCliff(y)
    const sun=sin(y/33)*.46+cos(y/17)*.28
    const ridge=sin(y*.021)*.23,breakers=cos(y*.076)*2.5
    const row=(y+half)*.25
    for(let i=0;i<width;i++){
      const x=left+i,u=x+(y>>2),v=y-(x>>3)
      const fine=noise(x>>2,y>>1)*.52+noise(u>>3,v>>2)*.74+noise(u>>5,v>>4)*.84
      const rough=noise(u>>6,v>>5)+noise(u>>5,v>>5)*.51
      const grain=fine*1.35+rough*.52+light[i]+sun+r()*.42
      const inland=edge-x+fine*3
      const rim=24+10*cliff+rough*12
      if(inland<0){
        const dist=-inland
        const wave=noise(i>>3,y>>1)*1.8+noise(i>>5,y>>3)*2.8
        // The narrow ocean strip repeated beyond the atlas must be deep
        // water, even where the lighthouse headland reaches furthest east.
        const depth=dist*(.37+cliff*.22)+wave+rough*9+min(11,dist*.31)+max(0,x-1818)*1.75
        const foam=abs(dist-9-breakers+wave)
        pixels[pos++]=dist<1.6||foam<1.3&&fine>.1?0xfffffff1:sea[max(0,min(88,depth|0))]
      }else if(inland<rim){
        const cut=1-inland/rim
        // Layers of weathered chalk follow each turn of the headland.
        // A stepped fissure crosses the strata on the steeper faces.
        const depth=edge-x
        const band=depth+rough*2+noise(y>>3,0)*2
        const joint=(y+half+(depth>>2))%19
        const stratum=noise((x+y)>>2,y>>3)+noise(0,(y+half+(depth>>2))>>4)
        const seam=(band>12&&band<13.4||band>21&&band<22.2) ? -1.6 :
          (band>=13.4&&band<15||band>=22.2&&band<24) ? 1 : 0
        const face=6.5-cliff*cut*3.7+fine+sun+
          (stratum*1.35+seam+(joint===0?-2:joint<3 ? .8 : 0))*cliff
        pixels[pos++]=rock[level(face)]
      }else{
        const road=sample(roads,(x+W)*.25,row)+fine*4.8+r()*1.8
        if(road<0){
          const k=level(5.1+fine*1.5+r()*.75-max(0,3.8+road*.65))
          pixels[pos++]=dust[k]
        }else{
          const dry=clamp(.36+slope[i]+ridge+rough*.39+smooth((160-inland)/125)*.38)
          const tone=level(4.05+grain-(road<4?1.8:0))
          const density=lavender(x,y)
          const color=pasture[round(15*dry)][tone]
          pixels[pos++]=density>.01?mix(color,flower[level(3.9+fine*1.75+sun)],density*.88):color
        }
      }
    }
  }
  p.putImageData(data,0,0)
}

type Dice=()=>number
/** Fluted limestone with a sun-bleached top, flat bedding and cool clefts. */
function limestone(p:Ctx,r:Dice,x:number,y:number,w:number,h:number){
  const skew=(r()-.5)*.24
  const lip=round(h*(.29+r()*.13))
  const plane=round(w*(.48+r()*.29))
  const step=round(w*(.18+r()*.21))
  const split=round(w*(.21+r()*.25))
  const tier=round(h*(.58+r()*.19))
  const dent=Array.from({length:round(w/4)+3},()=>r()*2)
  for(let i=0;i<w;i++){
    const u=i/w,cut=max(0,.15-u,u-.8)
    const offset=round((i-w/2)*skew+dent[i>>2]+cut*h*1.72)
    const top=round(y-h+offset),bottom=round(y-cut*h-r()*1.5)
    const face=min(bottom,top+lip+round(dent[i>>2]+sin(i*.28)*1.3))
    const z=(i<step?3.5:i<plane?4.7:2.5)+r()*.63
    const px=x+i
    rect(p,chalk[0],px,top,1,bottom-top+1)
    rect(p,chalk[level(z)],px,face,1,max(1,bottom-face-1))
    rect(p,chalk[level(z-1.6)],px,bottom-3,1,2)
    if(i>step&&i<w*.9){
      const seam=round(y-h+tier-i*.07)
      if(seam>face&&seam<bottom-1){
        rect(p,chalk[level(z-1.35)],px,seam)
        rect(p,chalk[level(z+.92)],px,seam+1)
      }
    }
    rect(p,chalk[i<plane?6:5],px,top,1,max(1,face-top))
    if(i>1&&i<w-2)rect(p,chalk[7],px,top,1,1+round(r()))
    if(i<plane)rect(p,chalk[7],px,face-1)
    if(i===plane||i===step)rect(p,chalk[1],px,face,1,max(1,bottom-face-1))
    if(i===split){
      line(p,chalk[3],px,face,px+3,top+2)
      line(p,chalk[1],px,face,px-1,bottom-2)
    }
  }
  for(let i=0;i<w*.28;i++){
    const u=x+w*(.23+r()*.51),v=y-h+lip*.48+r()*2
    rect(p,r()<.5?chalk[7]:chalk[5],u,v,1+r()*3)
  }
}

function surf(p:Ctx){
  const r=random(46137)
  for(let i=0;i<6000;i++){
    const y=round(r()*2*half)-half,u=shore(y)
    const x=round(u+r()*(right-u))
    const d=x-u
    const t=round(r()*4+min(11,d*.061))
    if(d<5)continue
    rect(p,i%4?'#adfff232':'#18578830',x,y,1+r()*11)
    if(i%11===0){
      rect(p,t<8?'#fbffd7ad':'#86e2ec88',x,y,3+r()*6)
      rect(p,'#e2ffff7a',x+5,y-1,2)
    }
  }
  // Pools just offshore have visible submerged skerries and a band of foam.
  for(let j=0;j<104;j++){
    const y=round(r()*2*half)-half,x=round(shore(y)+17+r()*92)
    for(let i=0;i<9;i++){
      const radius=round(1+r()*5),u=x+round(r()*41-20),v=y+round(r()*25-12)
      if(u>1846||u<shore(v)+5)continue
      oval(p,'#02506d61',u+1,v+2,radius,radius*.61)
      oval(p,'#3f948585',u,v,radius,radius*.55)
      rect(p,'#a1f2cf66',u-radius,v-1,radius+2)
    }
  }
  for(let y=-half;y<half;y++){
    const x=round(shore(y))
    const sea=x+19+sin(y*.034)*9+cos(y*.112)*4
    if(r()<.7)rect(p,'#f7ffeccd',x+1,y,1+r()*4)
    if(sin(y*.085)+r()>.32){
      rect(p,'#c4fff2a1',sea,y,1+r()*4)
      if(r()<.4)rect(p,'#e9fff7ae',sea+r()*14,y,1+r()*3)
    }
  }
  for(let j=0;j<420;j++){
    const y=round(r()*2*half)-half,cliff=coastCliff(y)
    const x=round(shore(y)),d=r()
    const size=round((.44+cliff*.72)*(r()*17+6))
    const u=round(x-4-size*.55+d*14)
    if(cliff<.5&&r()<.65)continue
    oval(p,'#0e6479a8',u+size*.6,y+2,size*.68,size*.27)
    rect(p,'#cffff0db',u+size*.27,y+size*.2,size*.8)
    limestone(p,r,u,y,size,round(size*(.48+cliff*.32)))
  }
  outcrops((x,y,w)=>{
    oval(p,'#35292e4a',x+2,y+1,w*.52,w*.16)
    oval(p,'#33284045',x,y,w*.4,w*.11)
    for(let i=0;i<5;i++){
      const u=x+w*(r()-.5),v=y+2+r()*4
      rect(p,chalk[2],u,v,3,2)
      rect(p,chalk[6],u,v-1,2)
    }
  })
}

function trailsAndMeadow(p:Ctx){
  const r=random(5716)
  // Seed the wheel ruts with shell grit, flat stones and grass at the verge.
  for(let i=0;i<21200;i++){
    const x=left+round(r()*940),y=round(r()*2*half)-half
    const inland=shore(y)-x
    if(inland<4)continue
    const dist=coastRoad(x,y)
    if(dist<0||inland<33){
      const colors=dist<0?path:chalk
      const w=round(1+r()*5)
      rect(p,colors[dist<0?3:4],x,y,w,1)
      rect(p,colors[dist<0?6:7],x-1,y-1,w)
      if(dist< -8&&r()<.105){
        oval(p,path[1],x,y+1,w+1,3)
        oval(p,path[5],x,y,w+1,3)
        rect(p,path[7],x-w,y-2,w*1.6)
        rect(p,path[3],x,y+1,w)
      }
    }else if(dist<5||i%4===0){
      const h=2+round(r()*3)
      const leaves=i%3?sage:oats
      rect(p,leaves[2],x-2,y,6,2)
      line(p,leaves[3],x-1,y,x-3,y-h+1,2)
      line(p,leaves[6],x-1,y-1,x-3,y-h)
      line(p,leaves[6],x,y,x+1,y-h-1)
      rect(p,leaves[7],x+1,y-h,2)
      line(p,leaves[4],x+1,y,x+3,y-h+1)
    }
  }
  // The cut flagstones at the doors are aligned to the eastbound approaches.
  for(const [x,y,w] of [[1190,245,65],[1540,-110,62],[1460,-467,35],[1080,-285,35],[1460,350,35]]){
    for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
      const u=x+i*15+(j%2?7:0),v=y+j*7
      if(abs(x-u)+j*5>w-8||r()<.05)continue
      const color=round(r()*2)+3
      rect(p,path[1],u-7,v,14,7)
      rect(p,chalk[color],u-7,v-1,14,6)
      rect(p,chalk[6],u-6,v-1,12)
      rect(p,chalk[color-1],u+4,v+3,3,2)
      rect(p,chalk[5],u-6+r()*5,v+2,5)
    }
  }
}

type FlowerPlot=(x:number,y:number,w:number,kind:number)=>void
function outcrops(plant:FlowerPlot){
  const r=random(6721)
  for(let y=-half;y<half;y+=round(12+r()*31)){
    const c=coastCliff(y)
    if(c<.23&&r()<.65)continue
    const x=round(shore(y)-36-r()*14)
    for(let j=0;j<2;j++){
      const u=round(x-j*13),v=round(y+j*(4+r()*5))
      const w=round((.72+c*.28)*(17+r()*14-j*9))
      if(coastRoad(u,v)>9&&lavender(u,v)<.2)plant(u,v,w,floor(r()*8))
    }
  }
}
type CoastPlant={x:number,y:number,w:number,kind:number,form:number}
let plantings:CoastPlant[]|undefined
function colonies(){
  if(plantings)return plantings
  const list:CoastPlant[]=[],r=random(71635)
  const safe=(x:number,y:number,w:number)=>x<shore(y)-49&&coastRoad(x,y)>w*.45+2&&
    !(abs(x-1540)<74&&y> -232&&y< -98)&&!(abs(x-1190)<79&&y>132&&y<253)
  const plant=(x:number,y:number,w:number,kind:number)=>{
    if(safe(x,y,w))list.push({x,y,w,kind,form:floor(r()*8)})
  }
  // Following the contour keeps the rows cultivated. Small gaps, younger
  // cuttings along the ends and uneven flower colour break up the rhythm.
  for(const [u,v,w,h,slope] of farms){
    for(let j=-floor(h/19);j<=h/19;j++){
      const bend=r()*6.28,flush=r()
      for(let dx=-w+r()*22;dx<w;dx+=12+r()*8){
        const x=round(u+dx),y=round(v+slope*dx-dx*dx*.0011+j*19+3*sin(dx*.06+bend)+r()*4-2)
        const density=lavender(x,y)
        if(density<.24||r()<.032)continue
        const age=.59+density*.33+.08*sin(dx*.065+bend)
        plant(x,y,round((23+r()*12)*age),flush+.3*cos(x*.068)+r()*.4>.91?6:5)
      }
    }
  }
  // Wind-dispersed seeds grow in tapering trails, often mixed with a few
  // daisies or poppies at the margins. Keep the cliff's exposed rock bare.
  function drift(x:number,y:number,kind:number){
    const theta=r()*6.28,curvature=(r()-.5)*.49,n=round(2+r()*7)
    for(let i=0;i<n;i++){
      const t=theta+i*curvature,d=i*(6+r()*5)
      const u=round(x+d*cos(t)+r()*13-7),v=round(y+d*.65*sin(t)+r()*12-6)
      if(lavender(u,v)>.19)continue
      plant(u,v,round((21+r()*11)*(1-.54*i/n)),i>=2&&r()<.23?1:kind)
    }
  }
  for(let i=0;i<94;i++){
    const x=round(932+r()*752),y=round(r()*2*half-half)
    if(!safe(x,y,22)||lavender(x,y)>.2)continue
    drift(x,y,shore(y)-x<131?(r()<.7?1:4):[0,1,2,2,5][floor(r()*5)])
  }
  for(const [x,y,kind] of [[1668,-116,0],[1662,-181,1],[1492,30,1],[1355,72,2],[1580,453,2]]){
    drift(x,y,kind)
  }
  // These ledges are scenery outside the collision map. Thin any plant
  // whose roots cross the projecting shelves on the inland side.
  const ledges:{x:number,y:number,w:number}[]=[]
  outcrops((x,y,w)=>ledges.push({x,y,w}))
  return plantings=list.filter(p=>p.x<shore(p.y)-98||
    !ledges.some(l=>abs(p.y-l.y)<8&&abs(p.x-l.x)<(p.w+l.w)*.46))
}

export function paintCoast(p:Ctx){
  const width=right-left
  const layer=canvas(width,half*2)
  base(layer)
  layer.translate(-left,half)
  surf(layer)
  trailsAndMeadow(layer)
  const sheet=flowerSheet()
  for(const {x,y,w,kind,form} of colonies()){
    oval(layer,'#35413659',x+2,y,w*.43,w*.13)
    layer.globalAlpha=kind>=5 ? .74 : .83
    layer.drawImage(sheet,form*64,kind*48,64,48,x-round(w*.52),y-round(w*.37),round(w*1.04),round(w*.45))
    layer.globalAlpha=1
  }
  // Composite over the existing east meadow. Only the overlap is translucent.
  const w=(coastEnd-left)/4,h=half/2
  const mask=canvas(w,h),pixels=mask.createImageData(w,h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)
    pixels.data[(j*w+i)*4+3]=round(255*coastal(left+i*4+2,j*4-half+2))
  mask.putImageData(pixels,0,0)
  layer.globalCompositeOperation='destination-in'
  layer.beginPath();layer.rect(left,-half,coastEnd-left,half*2);layer.clip()
  layer.imageSmoothingEnabled=true
  layer.drawImage(mask.canvas,left,-half,coastEnd-left,half*2)
  p.drawImage(layer.canvas,left,-half)
}

export function coastPlants(q:Quad,height:(x:number,y:number)=>number,walkable?:(x:number,y:number)=>boolean){
  const atlas=canvas(512,48),r=random(8040),sheet=flowerSheet()
  for(let i=0;i<8;i++){
    const u=i*64
    limestone(atlas,r,u+4,44,56,23+round(r()*12))
    // Hide the cut base with younger rocks and low sea thrift.
    limestone(atlas,r,u+2,46,15+round(r()*15),9+round(r()*5))
    for(let j=0;j<12;j++){
      const x=u+10+r()*39,v=41+r()*5
      const h=3+round(r()*4)
      line(atlas,'#4e6840',x,v,x+2,v-h,2)
      line(atlas,'#bfc451',x,v,x+2,v-h-1)
      rect(atlas,'#fff199',x+2,v-h-1,2)
    }
  }
  for(const {x,y,w,kind,form} of colonies()){
    const x0=x-w*.5,x1=x+w*.5
    if(!roomToGrow(x,y,w,walkable))continue
    const lean=r()*4-2,y0=y-lean,y1=y+lean
    const z0=height(x0,y0)-2,z1=height(x1,y1)-2,h=w*(.65+r()*.24)
    q(sheet,[[x0,y0-3,z0+h],[x1,y1-3,z1+h],[x1,y1,z1],[x0,y0,z0]],[64*form,48*kind,64,48],.93+r()*.15)
  }
  outcrops((x,y,w,kind)=>{
    const h=w*.73
    const x0=x-w*.5,x1=x+w*.5,z=height(x,y)-1
    q(atlas.canvas,[[x0,y-1,z+h],[x1,y-1,z+h],[x1,y,z],[x0,y,z]],[64*kind,0,64,48],.87+r()*.16)
  })
}
