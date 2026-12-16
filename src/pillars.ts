import type {Quad,Vec} from './mesh'
import {canvas,random,round,rect as b,line as l} from './pixels'
import {brass,ivy,moss,shade,tufts} from './props'

type UV=[number,number,number,number]
const {min,max,abs}=Math
const marble=['#1b2438','#31394e','#434e67','#536784','#678393','#859dab','#9ab1b9','#b6c8c4','#d2ddce','#f2f1d6']
const limestone=['#1f2832','#393b42','#514f49','#686453','#857e6a','#9f987d','#b5b192','#cac6a2','#dfdfb4','#fff4cc']
const frost=['#193843','#26524a','#3d7162','#528d65','#83b95b','#bede78','#e6fbab']
const ice=['#0f233e','#173f58','#196d8f','#23b2ba','#59e7dc','#95ffef','#efffff']
const sun=['#301f2a','#682d26','#a74221','#f27924','#ffb549','#ffdd75','#ffffd7']
const atlases:HTMLCanvasElement[]=[]

/** Cut stone, carved accents and hanging plants share one atlas per biome. */
function relief(cold:boolean){
  const p=canvas(136,96),s=random(cold?357:235)
  const pal=cold?marble:limestone,leaves=cold?frost:moss,metal=cold?ice:sun
  function rock(x:number,y:number,w:number,h:number,t:number){
    b(p,pal[0],x-1,y-1,w+2,h+2)
    b(p,shade(pal,t),x,y,w,h)
    for(let i=0;i<w*h*.27;i++){
      const u=x+round((w-1)*s()),v=y+round((h-1)*s())
      const n=(s()-.5)*(s()<.09?5:2)
      b(p,shade(pal,t+n),u,v,min(x+w-u,round(s()*3+1)),min(y+h-v,1+round(s())))
    }
    b(p,shade(pal,t+1.6),x,y,w)
    b(p,shade(pal,t+1.2),x,y,1,h)
    b(p,shade(pal,t-2.2),x+w-1,y,1,h)
    b(p,shade(pal,t-2.6),x,y+h-1,w)
    for(let i=0;i<w*.14;i++){
      const u=x+round((w-3)*s()),v=y+round(s())
      b(p,shade(pal,t-1.6),u,y,2,v-y+1)
      b(p,shade(pal,t+1.4),u,v+1,2)
    }
  }
  function split(x:number,y:number,dx:number,dy:number,n:number){
    for(let i=0;i<n;i++){
      const u=round(x+dx+(s()-.5)*3),v=round(y+dy+(s()-.5)*2)
      l(p,pal[7],x+1,y+1,u+1,v+1)
      l(p,pal[1],x,y,u,v)
      if(s()<.27)b(p,pal[2],x-1,y,2,2)
      x=u;y=v
    }
  }
  function colony(x:number,y:number,r:number){
    for(let i=0;i<r*3;i++){
      const u=x+round((s()-.5)*r*1.6),v=y+round((s()-.5)*r)
      const t=round(s()*2+3)
      b(p,leaves[0],u-1,v+1,3,2)
      b(p,leaves[t-2],u-1,v,3,2)
      b(p,leaves[t-1],u-1,v,3)
      b(p,leaves[t],u-1,v-1,2)
      if(s()<.37)b(p,leaves[t+1],u-1,v-1)
    }
  }
  // Sunken compass rose on intact capitals, shattered veins on exposed shafts.
  for(let n=0;n<2;n++){
    const x=2+n*44,c=x+19
    rock(x,2,40,40,6.65)
    if(!n){
      for(let j=-17;j<=17;j++)for(let i=-17;i<=17;i++){
        const d=abs(i)+abs(j),w=max(abs(i),abs(j))
        if(w===16||d===13)b(p,pal[8],c+i,22+j)
        if(w===17||d===14||d===7)b(p,pal[3],c+i,22+j)
        if((min(abs(i),abs(j))<2&&w>7&&w<16)||d===9)b(p,pal[4],c+i,22+j)
        if(d<=5)b(p,metal[i+j<0?4:2],c+i,22+j)
        if(d<=3)b(p,metal[6],c+i,22+j)
      }
    }else{
      split(x+3,4,2,2,10);split(x+21,22,3,-2,4)
      split(x+22,21,-1,2,8)
    }
    split(x+27,2,-1,2,6)
    split(x+39,31,-2,-1,5)
    colony(x+10,9,8);colony(x+8,31,7)
    colony(x+12,35,5);colony(x+32,15,6);colony(x+30,35,4)
  }
  // Cornice, base, and the continuous chamfer along each flute.
  rock(2,46,36,12,5.3);rock(2,62,36,10,5.7)
  b(p,pal[2],2,69,36);b(p,pal[7],2,67,35)
  for(let i=4;i<36;i+=6){
    b(p,pal[2],i,64,3,3);b(p,pal[6],i+1,65,2,2)
    b(p,pal[8],i+2,65)
  }
  rock(2,76,36,13,5.7)
  split(15,46,1,1,4);split(35,47,-2,2,4)
  colony(6,54,4);colony(30,55,3)
  for(let i=0;i<2;i++){
    const x=90+23*i
    rock(x,2,20,68,5.75)
    for(const k of [3,14]){
      b(p,pal[2],x+k,3,3,65)
      b(p,pal[4],x+k+1,4,2,63)
      b(p,pal[7],x+k+3,3,1,65)
    }
    for(let j=0;j<68;j++){
      const z=max(0,1-j/14,(j-54)/15)
      b(p,'rgba(24,22,44,'+(.66*z)+')',x,2+j,20)
    }
    for(let j=0;j<3;j++)split(x+2+round(s()*6),6+21*j,1,2,5)
    if(!i){
      for(let k=0;k<8;k++){
        b(p,pal[1],x+2+k,23-k,16-2*k,2*k+1)
        b(p,pal[7],x+2+k,24+k,16-2*k)
      }
      b(p,pal[2],x+9,31,2,33)
      for(let j=0;j<4;j++)b(p,metal[5-j],x+9,34+j*5,2,3)
    }
    colony(x+5,64,4)
  }
  // Two independent curtains of ivy with little shoots above the lip.
  for(let i=0;i<2;i++){
    const x=43+23*i
    tufts(p,x+8,53,s)
    ivy(p,x+4,54,i?13:26,s);ivy(p,x+11,54,i?23:9,s)
    colony(x+9,53,8);colony(x+4,56,4)
    for(let k=0;k<6;k++)b(p,metal[5],x+round(4+s()*9),50+round(s()*6))
  }
  for(let i=0;i<7;i++){
    b(p,metal[i],90+6*i,74,5,5)
    b(p,brass[i],90+6*i,81,5,5)
    b(p,pal[i],90+6*i,88,5,5)
  }
  colony(48,89,3);colony(52,88,5);colony(57,86,4)
  colony(64,89,5);colony(70,90,3);colony(75,90,2)
  b(p,'#1b21364f',2,53,36,5)
  b(p,'#1b21367f',2,56,36,2)
  return p.canvas
}

const plinth:UV=[2,46,36,12],frieze:UV=[2,62,36,10],bevel:UV=[2,76,36,8]
const sideLight=[.87,.69,.66,.82,.96,1.08,1.01,1.13]

/** Successive octagonal loops describe each course, including sloping bevels.
 * The broken columns end in a skewed fracture instead of a flat capital. */
export function pillar(seed:number,h:number,cold:boolean,quad:Quad){
  const atlas=atlases[+cold]??=relief(cold)
  const s=random(seed)
  const broken=h<50,angle=(s()-.5)*(broken?.36:.16)
  const c=Math.cos(angle),d=Math.sin(angle)
  const point=(x:number,y:number,z:number):Vec=>[x*c-y*d,x*d+y*c-7,z]
  const loop=(w:number,z:number,r=4):Vec[]=>{
    const a=w-r,b=w*.84,e=b-r
    return [[-a,b],[a,b],[w,e],[w,-e],[a,-b],[-a,-b],[-w,-e],[-w,e]].map(([x,y])=>point(x,y,z))
  }
  let lower=loop(20,-26)
  function course(upper:Vec[],uv:UV,light=1,shaft=false){
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      let tile=uv
      if(i%2)tile=shaft?[119,uv[1],7,uv[3]]:[round(4+s()*23),77,7,9]
      else if(shaft&&i!==0)tile=[113,uv[1],20,uv[3]]
      quad(atlas,[upper[i],upper[j],lower[j],lower[i]],tile,light*sideLight[i])
    }
    lower=upper
  }
  course(loop(20,1),plinth,.6)
  course(loop(20,8),plinth)
  course(loop(17,10),bevel,1.22)
  course(loop(16,11),bevel,.42)
  course(loop(16,14),frieze)
  course(loop(13,16,3),bevel,1.13)
  const shoulder=loop(13,broken?h:h-13,3)
  if(broken){
    for(const pt of shoulder)pt[2]-=s()*6+(pt[0]+13)*.18
  }
  course(shoulder,broken?[113,18,20,h-16]:[90,2,20,68],1,true)
  if(!broken){
    course(loop(15,h-11),bevel,.52)
    course(loop(15,h-7),frieze,.91)
    course(loop(19,h-6),bevel,.45)
    course(loop(19,h-1),frieze,1.05)
    course(loop(18,h),bevel,1.23)
    // Cast the shadow into the socket. Each band slopes independently so
    // the metal frame catches light on the side opposite the cut crystal.
    const z=h-13-max(10,(h-29)*.32)
    function socket(w:number,r:number,y:number,x=0,v=0){
      return [point(x,y,z+r+v),point(x+w,y,z+v),point(x,y,z-r+v),point(x-w,y,z+v)]
    }
    let rim=socket(8.7,10.5,10.94,.6,-1.7)
    function setting(inner:Vec[],row:number,tones:number[]){
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        quad(atlas,[rim[i],rim[j],inner[j],inner[i]],[91+tones[i]*6,row,3,3])
      }
      rim=inner
    }
    setting(socket(8,9,11),89,[1,0,1,2])
    setting(socket(6.6,8.4,12.3),82,[3,0,1,5])
    setting(socket(4.7,6.6,12.4),82,[4,2,3,6])
    setting(socket(4.2,6,11.8),89,[1,3,2,0])
    setting(socket(2.6,4.2,13.8,-.4,.1),75,[4,1,3,6])
    setting(socket(0,0,14.7,-.85,.85),75,[5,3,4,6])
  }
  const cap=broken?46:2
  quad(atlas,[lower[5],lower[4],lower[1],lower[0]],[cap+5,2,30,40])
  quad(atlas,[lower[6],lower[5],lower[0],lower[7]],[cap,2,5,40],.98)
  quad(atlas,[lower[4],lower[3],lower[2],lower[1]],[cap+35,2,5,40],.91)
  const w=broken?13:19,z=lower[0][2]
  const curtain=(x:number,y:number,u:number,v:number,h:number,t:number)=>{
    const end=h-(broken?12:21)
    quad(atlas,[point(x,y,h+6),point(u,v,h+6),point(u,v,end),point(x,y,end)],[43+23*t,46,20,broken?19:35])
  }
  curtain(-w+1,w*.84+.35,-w+14,w*.84+.35,z,s()<.5?1:0)
  curtain(-w-.35,-9,-w-.35,6,lower[6][2],1)
  const x=-16+round(s()*16)
  quad(atlas,[point(x,14,15),point(x+16,14,15),point(x+16,17.1,7),point(x,17.1,7)],[43,82,35,13])
  if(!broken&&s()<.5)quad(atlas,[point(w-12,w*.84+.4,h+3),point(w,w*.84+.4,h+3),point(w,w*.84+.4,h-4),point(w-12,w*.84+.4,h-4)],[43,82,35,13])
}
