import type {Vec,Quad} from './mesh'
import {windows} from './buildings'
import {W,H,mapWidth,south} from './bounds'
import {canvas,random,rect,oval,round,sin,cos,type Ctx} from './pixels'

// Each lava flow starts at the front of a caldera and cools as it reaches the sea.
export const vents=[[-1160,1594],[534,1832],[1420,1870]]
export const ashPacks=[
  [77,-1370,1330,3,15,11],[78,-690,1359,3,12,15],[79,-1555,1590,7,11,17],
  [80,-902,1592,7,13,12],[81,-1355,1778,8,11,12,15],[82,-193,1360,3,13],
  [83,-536,1917,7,14,13],[84,-244,1982,7,15,14],
  [85,318,1880,8,13,14],[86,709,1965,9,12,11,15],[87,1194,1860,9,14,16],
  [88,1597,1978,10,11,13,12],[89,1333,1422,3,14,15],
  [90,-1118,1695,3,16],[91,437,1950,3,17]
]
export const ashLoot=[[-1452,1670],[-1000,1390],[-461,1423],[-452,2016],[459,1960],[750,1796],[1300,1967],[1533,1877]]
export const ashProps=[
  ...vents.map(([x,y])=>[x,y,0]),
  [-1774,1439,1],[-1548,1390,3],[-1510,1470,2],[-1359,1511,1],[-1414,1636,2],[-1666,1553,1],
  [-1204,1322,2],[-1000,1505,1],[-875,1408,3],[-950,1669,2],[-755,1545,1],[-701,1460,2],
  [-520,1325,1],[-342,1391,3],[-92,1326,2],[-318,1295,2],[-1768,1336,2],
  [-585,1870,1],[-485,1857,2],[-371,1914,3],[-236,1897,1],[-398,2024,2],
  [314,1798,1],[336,1945,2],[728,1762,3],[695,1855,2],[781,1928,1],
  [1331,1326,1],[1477,1380,2],[1178,1786,2],[1212,1931,1],[1620,1870,3],[1557,1910,2],
  [1308,2038,2],[-54,1886,1],[1106,1728,1],[892,1843,3],
  // Stone archways mark the crossing from pasture to volcanic highlands.
  [-1285,1244,6],[-753,1580,6],[586,1260,6],[1346,1247,6],
  // Fumaroles and split basalt spires along the volcanic shoulders.
  [-1617,1272,5],[-1474,1305,8],[-1134,1266,8],[-969,1308,5],[-757,1275,8],
  [-606,1354,5],[-396,1255,8],[-109,1401,5],[-1586,1752,8],[-1699,1657,5],
  [-1284,1831,5],[-957,1792,8],[-681,1514,8],[-464,1947,5],[-304,2043,8],
  [452,1291,5],[1208,1324,8],[1546,1315,5],[399,1889,8],[702,2045,5],
  [1223,1749,5],[1576,2040,8],[1656,1812,5],
  // Glassy outcrops and scattered deposits of ruby.
  [-1448,1354,4],[-1601,1514,7],[-1500,1613,4],[-1321,1636,7],[-1522,1764,7],
  [-1029,1653,7],[-922,1514,4],[-843,1759,4],[-768,1395,7],[-602,1296,7],
  [-469,1476,7],[-414,1317,7],[-266,1422,4],[-241,1261,7],[-657,1916,7],
  [-564,2032,4],[-361,1851,4],[-311,1983,7],[336,1831,7],[435,2024,4],
  [776,1847,7],[657,1892,7],[1229,1375,4],[1436,1451,7],[1505,1326,7],
  [1304,1869,7],[1617,2006,4],[1219,2008,7],[1646,1901,7],
  // Beacons along the causeways.
  [-1480,1458,9],[-852,1492,9],[-601,1848,9],[-273,1878,9],[219,1927,9],
  [808,1969,9],[1140,1844,9],[1352,1443,9]
]

const {abs,min,max,sqrt,floor}=Math
export const spansOverSea:number[][]=[]
const base=1112,stride=mapWidth/4+1,count=stride*((south-base)/4+1)
const margin=new Float32Array(count),flow=new Float32Array(count),trail=new Float32Array(count)
const clamp=(t:number)=>min(1,max(0,t))
const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t))
let built=false

// Build the distance fields once at terrain-tile resolution. Both the atlas
// and the navigation mask sample the same coast, roads and lava channels.
function build(){
  if(built)return
  built=true
  trail.fill(999);flow.fill(999)
  for(let y=base,i=0;y<=south;y+=4)for(let x=-W;x<=mapWidth-W;x+=4,i++){
    const u=x+27*sin(y/44+x/76)+8*sin(x/14-y/22)+4*cos(y/7)
    const v=y+21*sin(x/49+y/97)+9*sin(x/16-y/34)+4*cos(x/6)
    const ridge=(a:number,b:number,w:number,h:number)=>h*(1-sqrt(((u-a)/w)**2+((v-b)/h)**2))
    const inlet=1322+46*sin(u/223)+20*cos(u/107)-v
    const shore=max(inlet,ridge(-1147,1410,709,504),ridge(-419,1250,525,245),ridge(1358,1263,315,260))
    const sea=min(shore,1645-u,abs(x-250+26*sin(y/70))-61-(y-1260)*.46)
    margin[i]=max(sea,ridge(-419,1938,285,204),ridge(542,1850,345,249),ridge(1398,1870,318,272))
    for(const [a,b] of vents){
      const dy=y-b
      if(dy< -12||dy>240)continue
      const center=a+5+dy*.35+sin(dy*.039)*28+sin(dy*.113)*6
      flow[i]=min(flow[i],max(-dy-10,dy-232+abs(x-center)*.73+5*sin(x/9),abs(x-center)-14-5*sin(dy/25)-4*sin(dy/13)),
        max(30-dy,dy-149+abs(x-a+53)*.7,abs(x-a+dy*.59-35-9*sin(dy/13))-6))
    }
  }
  function path(points:number[][]){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i],dx=u-x,dy=v-y
      const len=Math.hypot(dx,dy)
      for(let d=43;d<len-25;d+=82){
        const a=x+d*dx/len,b=y+d*dy/len
        if(sample(margin,a,b)<-18)spansOverSea.push([a,b,-dy/len,dx/len])
      }
      for(let b=max(base,floor((min(y,v)-66)/4)*4);b<=min(south,max(y,v)+66);b+=4)
        for(let a=max(-W,floor((min(x,u)-66)/4)*4);a<=min(mapWidth-W,max(x,u)+66);a+=4){
          const t=clamp(((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy))
          const j=((b-base)*stride+a+W)/4
          trail[j]=min(trail[j],Math.hypot(a-x-dx*t,b-y-dy*t))
        }
    }
  }
  path([[-1320,1090],[-1280,1270],[-1428,1447],[-1400,1660],[-1140,1723],[-910,1672],[-769,1490],[-574,1420],[-270,1345],[-95,1185]])
  path([[-772,1490],[-735,1663],[-596,1801],[-468,1994],[-216,1908],[38,1940],[287,1872],[415,1933],[615,1993],[818,1920],[1050,1944],[1241,1888],[1396,1996],[1570,1960]])
  path([[1241,1888],[1112,1658],[1247,1448],[1370,1365],[1337,1126]])
  path([[580,1190],[610,1365],[354,1605],[287,1872]])
}
function sample(a:Float32Array,x:number,y:number){
  const u=min(stride-1.001,max(0,(x+W)/4)),v=min((south-base)/4-.001,max(0,(y-base)/4))
  const i=floor(u)+floor(v)*stride,s=u%1,t=v%1
  return (a[i]*(1-s)+a[i+1]*s)*(1-t)+(a[i+stride]*(1-s)+a[i+stride+1]*s)*t
}
export function southernWater(x:number,y:number){
  return sample(margin,x,y)<4&&sample(trail,x,y)>20
}
export function molten(x:number,y:number){
  return sample(flow,x,y)<1&&sample(margin,x,y)>0&&sample(trail,x,y)>22
}
export function heat(x:number,y:number){
  return smooth((y-1118+34*sin(x/77)+18*cos(x/28+y/32)+13*sin(y/11+x/18))/159)
}
export function basaltHeight(x:number,y:number){
  build()
  const coast=sample(margin,x,y),road=sample(trail,x,y)
  const wave=sin(x/62+y/88)*10+cos(y/24+x/55)*4+sin(x/19+y/17)*2
  const raised=13+wave+24*smooth((coast-46)/28)+14*smooth((coast-118)/26)
  const stone=sample(flow,x,y)
  const land=-17+smooth((coast+18)/44)*(raised+17)
  const deck=1-smooth((road-19)/12)
  // The basalt spans have level decks over water and inclines at landings.
  return land+(1-land)*deck*(1-smooth((coast-3)/47))-smooth((10-stone)/17)*7*(1-deck)
}
function palette(s:string){
  return s.split(' ').map(v=>{
    const a=parseInt(v,16)
    return (0xff000000|((a&255)<<16)|(a&65280)|(a>>16))>>>0
  })
}
const sea=palette('163556 1b486c 1a6582 198697 22a5a9 48c7c0 a4f1d8 fff8d8')
const rock=palette('19192b 232038 332b43 453849 514656 635668 806677 9a817e')
const slate=palette('161829 252538 30314a 3c415a 515670 696d83 8b8b9b a7a0a4')
const clinker=palette('241a2e 3d2634 59303a 68393b 82453f 9a5643 b37450 d09961')
const soil=palette('573241 723c42 864446 9f5443 b36a45 bd7946 d2985a dcb874')
const magma=palette('26182c 412137 622132 912331 be271c e72f0e fa510e ff7215 ff9721 ffbd32 ffda57 fff389 ffffc6')
const paving=palette('392f40 594c5a 695b69 796a72 928081 b79d89 cfb08b fbe5ab')
export function ashMap(x:number,y:number){
  build()
  const d=sample(margin,x,y),r=sample(trail,x,y)
  if(r<17)return d<7?paving[6]:soil[6]
  if(d<0)return sea[d> -7?6:d> -19?4:d> -54?2:1]
  if(sample(flow,x,y)<6)return magma[8]
  return d<10?rock[1]:d>82?rock[3]:soil[3]
}
export function paintSouth(p:Ctx,solid:Uint8Array){
  build()
  const start=base+H
  const surface=p.getImageData(0,start,mapWidth,south-base)
  const pixels=new Uint32Array(surface.data.buffer)
  const r=random(8056),noise=Float32Array.from({length:65536},()=>r()-.5)
  function n(x:number,y:number){return noise[(x&255)+((y&255)<<8)]}
  // A tile of fractured basalt. Distance to the bisector gives a seam,
  // and a shifted copy supplies the lit lip facing the afternoon sun.
  const plates=new Float32Array(65536)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    let first=2000,second=2000
    for(let i=(x>>4)-1;i<=(x>>4)+1;i++)for(let j=(y>>4)-1;j<=(y>>4)+1;j++){
      const dx=x-i*16-8-n(i&15,j&15)*13,dy=y-j*16-8-n((j&15)+32,i&15)*13
      const d=dx*dx+dy*dy
      if(d<first){second=first;first=d}else if(d<second)second=d
    }
    plates[x+y*256]=Math.sqrt(second)-Math.sqrt(first)
  }
  const seam=(x:number,y:number)=>plates[(x&255)+((y&255)<<8)]
  let idx=0
  for(let y=base;y<south;y++)for(let x=-W;x<mapWidth-W;x++,idx++){
    const k=idx+start*mapWidth
    const a=y>=H?1:heat(x,y)
    if(a<=0)continue
    const u=x+(y>>2),v=y-(x>>3)
    const grit=n(u>>2,v>>1)+n(u>>4,v>>3)*1.3+n(x>>5,y>>4)
    const d=sample(margin,x,y)+grit*2,road=sample(trail,x,y)
    const fissure=sample(flow,x,y)+grit*2.7
    const causeway=road<19&&d<13
    const ax=u+round(4*sin(v/25)+2*sin(x/9+y/8)+n(x>>1,y>>1))
    const ay=v+round(4*sin(x/18)+2*cos(x/6+y/23))
    const crack=seam(ax,ay)
    const bevel=(crack<1.12?-1.35:seam(ax-1,ay-1)<1.32?1.09:0)
    let color:number
    if(causeway||road<17+grit*2){
      if(causeway||fissure<35){
        const edge=abs(road-17)
        const row=(y>>3)
        color=edge<1?paving[0]:edge<2?paving[6]:edge<4?paving[y%7===0?2:5]:edge<5?paving[1]:y%8===0||(x+6*(row&1))%13===0?paving[2]:paving[3+round(r()*.75+grit*.45)]
      }else{
        const dust=grit*.84+sin(x/23+y/11)*.4+sin(u/9)*.3+n(x,y)*.67
        const rubble=clamp((road-6+grit*4)/9)
        color=soil[min(7,max(1,round(5.4+dust+bevel*(.27+rubble*.6)-1.4*rubble)))]
      }
    }else if(d<0){
      const shoal=sin(ax*.055+y*.026)+cos(ay*.061+x*.028)
      const wave=grit*.33+n(x>>3,y)*1.38+shoal*.48+sin(x/63+y/29)*.52
      const depth=d+wave*3+sin(y/6+x/16)*1.4
      color=sea[d> -4?wave>.1?7:6:depth> -9?5:depth> -17?4:depth> -32?3:depth> -57?2:wave>.8?2:wave< -.55?0:1]
    }else if(fissure<13){
      // Cooling plates split over the current. The space between each
      // pair of irregular cells is the hottest part of the exposed rock.
      const ax=x+round(2.4*sin(y*.19)+1.4*sin(y*.36+x*.18))
      const ay=y+round(sin(x*.35)+sin(x*.14-y*.19)*1.8)
      let a=999,b=999
      for(let i=(ax>>3)-1;i<=(ax>>3)+1;i++)for(let j=(ay>>3)-1;j<=(ay>>3)+1;j++){
        const dx=ax-i*8-4-n(i,j)*7,dy=ay-j*8-4-n(j,i+80)*7
        const dist=dx*dx+dy*dy
        if(dist<a){b=a;a=dist}else if(dist<b)b=dist
      }
      const core=clamp((8-fissure)/18),crack=clamp(1-(b-a)/19)
      const band=.95*sin(ax*.33+ay*.19)+.68*sin(ay*.12+ax*.62)
      const plate=clamp((b-a-8)/31)*clamp(.65+n(ax>>3,ay>>4))
      const c=1.2+core*8.6+crack*3.1-plate*4+grit*.71+band+n(x,y)*.72
      color=magma[min(12,max(0,round(c)))]
    }else{
      const stain=sin(u/55)+cos(y/39)+sin(x/23+y/37)+grit*.43
      const height=sin(ax/38)+cos(ay/29)+grit*.42
      const c=d<6?1:d<18?2:3.55+height*.56
      const seamLight=bevel*clamp(.65+n(ax>>4,ay>>4))
      const strata=cos(v*.92+height)*.34+sin(ay*.29)*.29
      const ridge=abs(sin(v*.14+sin(x/28)+sin(y/33)+grit*.19))
      const crust=stain>1.84&&d>21?soil:stain>.67||fissure<29?clinker:stain<-.53?slate:rock
      const edge=abs(d-62)<16||abs(d-125)<13
      const face=edge?(ridge<.16?-1.1:ridge<.35?.65:-.6):0
      color=crust[min(7,max(0,round(c+face+seamLight+strata+grit*.97+n(x,y)*.94)))]
      if(crack<1.25&&fissure<42+grit*8&&grit>-.35)color=magma[3+round((.5+n(x>>2,y>>2))*4)]
      if(d<12&&grit>1.17)color=paving[5]
    }
    if(y>=H||a>.5)solid[k]=+(road>=18&&(d<5||fissure<.7))
    if(a===1)pixels[idx]=color
    else{
      const b=clamp(a+grit*a*(1-a)*.96),old=pixels[idx]
      pixels[idx]=0xff000000|((old&255)*(1-b)+(color&255)*b)|
        (((old>>8&255)*(1-b)+(color>>8&255)*b)<<8)|(((old>>16&255)*(1-b)+(color>>16&255)*b)<<16)
    }
  }
  p.putImageData(surface,0,start)
  // Low black basalt shelves, mineral seams and shards of floating pumice.
  for(let i=0;i<14800;i++){
    const x=round(r()*mapWidth)-W,y=round(1242+r()*(south-1242))
    const d=sample(margin,x,y),road=sample(trail,x,y)
    if(road<22||sample(flow,x,y)<12)continue
    if(d< -2){
      if(r()<.4)rect(p,d> -39?'#adf7db88':'#64cdd24f',x,y,2+r()*13)
      continue
    }
    const scale=1+r()**3*7
    const ochre=r()<.17
    for(let k=0;k<5;k++){
      const radius=round(scale*(k===0?1:r()*.55))
      if(!radius)continue
      const u=x+round((r()-.5)*scale*4),v=y+round((r()-.5)*scale*1.7)
      if(sample(trail,u,v)<22||sample(margin,u,v)<4)continue
      const w=round(radius*1.3),h=round(radius*.6)
      const col=ochre?['#4e2833','#844038','#c75a31','#f49536','#ffd864']:['#211f32','#353047','#49445d','#6d677b','#ada0a3']
      oval(p,'#12162e8f',u+2,v+2,w+2,h+1)
      oval(p,col[0],u,v,w,h)
      for(let j=-h;j<=h;j++){
        const span=round(w*(1-.45*abs(j)/(h+.2)))
        const left=u-span+round(j*.5+r()*1.7)
        rect(p,col[j<1?2:1],left,v-h+j,2*span)
        rect(p,col[j===-h?4:3],left,v-h+j,1+round(r()*span*.8))
        rect(p,col[1],left+2*span-2,v-h+j,2)
        if(radius>4)rect(p,col[j<1?3:2],left+round(r()*span*1.25),v-h+j,round(1+r()*span*.35))
      }
    }
  }
}


// Fractured, partially submerged columns grow in small fans on the cliff
// shelves. Draw each visible cell in the same static batch as bank details.
export function basaltRims(q:Quad){
  const c=canvas(128,96),r=random(3842)
  const tones=['#24223f','#514565','#6c6379','#a09491','#452637','#783a3f','#ba5440','#f19857']
  for(let i=0;i<8;i++){
    const u=i*16
    rect(c,tones[i],u,0,16,96)
    for(let j=0;j<90;j++)rect(c,j%2?'#2226374a':'#ffe6c82d',u+round(r()*11),r()*94,1+r()*4,1+r()*5)
    rect(c,'#f8ebd249',u,0,16,3)
    rect(c,'#16153066',u+13,0,3,96)
  }
  for(let i=0;i<3100;i++){
    const x=r()*mapWidth-W,y=1250+r()*965
    const d=sample(margin,x,y),f=sample(flow,x,y)
    if(d< -19||sample(trail,x,y)<39||f<16)continue
    if(d>25&&f>59&&abs(d-58)>9&&abs(d-125)>11&&r()>.1)continue
    const hot=f<43||r()<.13
    const scale=d<8?1.32:.74
    for(let k=0;k<4;k++){
      const u=x+(r()-.5)*27,v=y+(r()-.5)*13,z=basaltHeight(u,v)
      const h=(k===0?10:4)+r()**2*11,w=(3+r()*5)*scale
      const top=z+h*scale,lean=(r()-.5)*5
      const row=hot?64:0,turn=r()*1.04
      const summit:Vec[]=[],base:Vec[]=[]
      for(let j=0;j<6;j++){
        const angle=turn+j*Math.PI/3
        const dx=w*cos(angle),dy=w*sin(angle)
        summit.push([u+lean+dx*.79,v+dy*.79,top-dx*.29+r()*.8])
        base.push([u+dx*1.14,v+dy*1.14,z-13])
      }
      for(let j=0;j<6;j++){
        const n=(j+1)%6
        q(c.canvas,[summit[j],summit[n],base[n],base[j]],[row+(j===2||j===3?16:0),0,16,96],.95-.19*cos(j))
      }
      q(c.canvas,[summit[0],summit[1],summit[2],summit[3]],[row+32,0,16,20])
      q(c.canvas,[summit[3],summit[4],summit[5],summit[0]],[row+(r()<.21?48:32),0,16,20],1.06)
    }
  }
}

// Cut stone piers on either side leave the full travel lane open.
export function causewayLights(q:Quad){
  const c=canvas(16,44),glass=canvas(16,44)
  rect(c,'#211d36',0,0,16,44)
  for(let i=0;i<6;i++){
    rect(c,i===2?'#78515a':'#534762',1,i*7+1,14,6)
    rect(c,'#94787c',1,i*7+1,14)
    rect(c,'#352f4c',10,i*7+2,4,5)
  }
  rect(c,'#ab7547',0,4,16,2)
  rect(c,'#f9d991',0,4,16)
  rect(c,'#8e552b',3,8,10,9)
  rect(c,'#ffb643',5,9,6,7)
  rect(c,'#fffdae',6,10,4,5)
  rect(glass,'#ffac34',4,8,8,8)
  rect(glass,'#fffada',6,9,4,6)
  windows.set(c.canvas,glass.canvas)
  for(const [a,b,nx,ny] of spansOverSea)for(const d of [-1,1]){
    const x=a+nx*d*21,y=b+ny*d*21
    const corner=(i:number,r:number,z:number):Vec=>[x+cos(i*Math.PI/2+.785)*r,y+sin(i*Math.PI/2+.785)*r,z]
    for(let i=0;i<4;i++){
      q(c.canvas,[corner(i,7,17),corner(i+1,7,17),corner(i+1,9,-18),corner(i,9,-18)],undefined,.94-.2*sin(i*1.57))
      q(c.canvas,[corner(i,6,20),corner(i+1,6,20),corner(i+1,9,16),corner(i,9,16)],[0,1,16,6],1.14)
      q(c.canvas,[corner(i,0,23),corner(i+1,0,23),corner(i+1,6,20),corner(i,6,20)],[1,21,14,6],1.5)
    }
  }
}
