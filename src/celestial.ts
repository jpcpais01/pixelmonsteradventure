import {canvas,glow,line,oval,random,rect,round,sin,cos,type Ctx} from './pixels'
import {focal} from './depth'

const tau=2*Math.PI
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export function smooth(v:number){v=clamp(v);return v*v*(3-2*v)}
type Pair=[number,number]
function polygon(p:Ctx,c:string,...pts:Pair[]){
  p.beginPath()
  for(const [x,y] of pts)p.lineTo(x,y)
  p.closePath();p.fillStyle=c;p.fill()
}
function glint(p:Ctx,x:number,y:number,r:number){
  rect(p,'#9bdeff',x,y-r,1,2*r+1)
  rect(p,'#befaff',x-r,y,2*r+1)
  rect(p,'#fffde0',x-1,y-1,3,3)
}
function gem(p:Ctx,x:number,y:number,r:number){
  polygon(p,'#3b3068',[x,y-r],[x+r*.62,y],[x,y+r],[x-r*.62,y])
  polygon(p,'#55bcf7',[x,y-r],[x+r*.53,y],[x,y+r*.76],[x-r*.51,y])
  polygon(p,'#e3fffc',[x,y-r],[x,y+r*.4],[x-r*.49,y])
  polygon(p,'#7671ef',[x,y+r],[x+r*.51,y],[x,y+.12*r])
}
let heavens:HTMLCanvasElement|undefined
export function sky(){
  if(heavens)return heavens
  const w=896,h=544,p=canvas(w,h),rand=random(746)
  // Low-frequency turbulence shapes the nebula, fine bands break it
  // into painted terraces. Bake once at the native art resolution.
  const table=Float32Array.from({length:65536},()=>rand())
  function noise(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
    const k=j*256+i
    return (table[k&65535]*(1-u)+table[(k+1)&65535]*u)*(1-v)
      +(table[(k+256)&65535]*(1-u)+table[(k+257)&65535]*u)*v
  }
  const pixels=p.createImageData(w,h),data=pixels.data
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/114,v=y/77
    const a=noise(u,v),b=noise(u*2.7+a,v*3.1)
    const c=noise(u*7+b,v*9+a)
    const ribbons=(a-.5)*95+(b-.5)*42+(c-.5)*19+noise(x*.33,y*.46)*4
    const wave=y-h*.56+sin(x*.009+1)*99+sin(x*.021)*23+ribbons
    const mist=Math.round(16*clamp(1-Math.abs(wave)/143)**2)/16
    const cloud=Math.round(12*clamp(.65+a*.6+b*.42+c*.2-y/h*.35-.63))/12
    const i=(y*w+x)*4
    data[i]=10+cloud*42+mist*(24+74*a)
    data[i+1]=15+cloud*42+mist*(38+84*b)
    data[i+2]=49+cloud*87+mist*102
    data[i+3]=255
  }
  p.putImageData(pixels,0,0)
  for(let i=0;i<2060;i++){
    const x=rand()*w,y=rand()*h
    rect(p,i%4?'#aed9ff80':'#ffffe8',x,y,i%17?1:2,1)
    if(i%53===0){glint(p,x,y,2+round(rand()*2));glow(x,y,10,p,'#78baff',.6)}
  }
  const x=206,y=153
  glow(x,y,120,p,'#7cbeff',.84)
  for(let j=-49;j<=49;j++){
    const dx=Math.sqrt(49*49-j*j)
    for(let i=-Math.floor(dx);i<=dx;i++){
      const glow=Math.sqrt((i-19)**2+(j+12)**2)
      const edge=Math.sqrt(i*i+j*j)
      const dust=noise(i*.13,j*.13)*.6+noise(i*.04,j*.04)*.4
      const lit=glow>48
      const c=lit?['#8ab8ed','#acdafa','#d3eeff','#fffee1']:['#354476','#3d558c','#4965a3','#5269a5']
      rect(p,edge>48?'#c4f6ff':c[Math.floor(4*dust)],x+i,y+j)
    }
  }
  // Orbital dust crosses the day side, disappearing behind the night side.
  for(let a=0;a<tau;a+=.005){
    const u=cos(a)*91,v=sin(a)*14-u*.3
    if(sin(a)<0&&u*u+v*v<2500)continue
    rect(p,'#bdeaff9a',x+u,y+v,1,2)
    if(rand()<.15)rect(p,'#ffe5ae',x+u,y+v+rand()*5)
  }
  for(const [x,y,s] of [[85,241,.63],[772,164,.74],[647,95,.32],[236,385,.33],[723,351,.4]]){
    p.save();p.translate(x,y);p.scale(s,s)
    for(let i=-46;i<=46;i++){
      const n=1-Math.abs(i/47)
      rect(p,'#252654',i,0,1,6+n*(30+sin(i*.28)*14+rand()*6))
      rect(p,'#525c98',i,-1,1,3+n*5)
    }
    for(let i=-3;i<=3;i++){
      const h=12+rand()*37+(3-Math.abs(i))*11,u=i*10
      rect(p,'#313260',u,-h,9,h)
      rect(p,'#758ac4',u,-h,3,h)
      rect(p,'#b6d5f3',u-1,-h,11,2)
      polygon(p,'#55639c',[u-1,-h],[u+4,-h-21],[u+10,-h])
      rect(p,'#ffecaf',u+4,-h+6,2,7)
    }
    for(let i=0;i<5;i++){
      const x=-34+i*17
      rect(p,'#1c2046',x,-17,9,16)
      rect(p,'#859be3',x,-17,1,16)
      rect(p,'#ffdea4',x+3,-13,2,6)
      rect(p,'#a193b5',x-4,-20,17,2)
      rect(p,'#8decff61',x,3,1,24+rand()*53)
    }
    glow(0,-29,75,p,'#9484ff',.37)
    p.restore()
  }
  heavens=p.canvas
  return heavens
}

export function paintVault(node:HTMLCanvasElement){
  const p=node.getContext('2d')!
  p.imageSmoothingEnabled=false
  p.drawImage(sky(),304,62,336,320,0,0,336,320)
  glow(168,142,145,p,'#618bff',.75)
  for(const r of [112,106,82]){
    p.strokeStyle=r===106?'#eed39f90':'#94daff88'
    p.beginPath();p.arc(168,142,r,0,tau);p.stroke()
  }
  for(let i=0;i<32;i++){
    const a=i/32*tau,x=168+cos(a)*109,y=142+sin(a)*109
    if(i%4)rect(p,'#fffabd',x,y,2,2)
    else gem(p,x,y,8)
  }
  oval(p,'#232a50',168,233,107,17)
  oval(p,'#e7cb99',168,230,107,16)
  oval(p,'#607aa5',168,229,103,14)
  oval(p,'#87cfef',168,229,83,10)
  glow(168,226,65,p,'#95b8ff',.57)
}

export const gatePitch=58
const platforms=new Map<boolean,HTMLCanvasElement>()
// Project the carved deck and its vertical skirt in the same camera as
// the actors. A stationary lens lets the masonry be reused frame to frame.
function platform(flat:boolean){
  const old=platforms.get(flat)
  if(old)return old
  const p=canvas(472,438),rand=random(662)
  p.translate(236,202)
  const angle=gatePitch*tau/360
  const site=(a:number,r:number,z=0):Pair=>{
    const d=sin(a)*r,u=cos(a)*r,k=focal/(focal-cos(angle)*d-sin(angle)*z)
    return flat?[u,d-z]:[u*k,(d*sin(angle)-z*cos(angle))*k]
  }
  const loop=(r:number,c:string,width:number,start=0,end=tau,z=0)=>{
    p.strokeStyle=c;p.lineWidth=width;p.beginPath()
    for(let i=0;i<=Math.ceil((end-start)*r);i++)p.lineTo(...site(Math.min(end,start+i/r),r,z))
    p.stroke()
  }
  const N=64
  for(let i=0;i<N/2;i++){
    const a=i*tau/N,b=(i+1)*tau/N
    const d=-26-7*(i%4===0?1:0)
    polygon(p,'#181937',site(a,176),site(b,176),site(b,176,d),site(a,176,d))
    polygon(p,i%2?'#465584':'#384571',site(a,176,-4),site(b,176,-4),site(b,176,d+5),site(a,176,d+5))
    if(i%4===0)gem(p,...site((a+b)/2,176,-20),12)
  }
  loop(176,'#c09861',2,0,Math.PI,-20)
  loop(176,'#85eeff',2,0,Math.PI,-8)
  p.beginPath()
  for(let i=0;i<N;i++)p.lineTo(...site(i*tau/N,177))
  p.fillStyle='#192342';p.fill()
  // Alternating slate tiles with radial inlays, a compass rose and
  // a narrow brass zodiac with luminous sapphire keystones.
  for(const [r,R,n] of [[0,51,12],[51,98,24],[98,138,32],[138,156,48],[156,176,64]]){
    for(let j=0;j<n;j++){
      const a=(j+.5)*tau/n,b=(j+1.5)*tau/n
      const palette=r===156?['#6d88ae','#8ca3c1','#9aafc9']:r===138?['#25355a','#22375b','#273961']:['#415882','#435d89','#48628f']
      polygon(p,palette[Math.floor(rand()*3)],site(a,r),site(a,R),site((a+b)/2,R),site(b,R),site(b,r),site((a+b)/2,r))
      line(p,'#27385999',...site(a,r),...site(a,R))
      if(r===138){
        const m=(a+b)/2
        polygon(p,j%3?'#8facc6':'#ffe6ad',site(m,141),site(m-.027,147),site(m,153),site(m+.027,147))
      }
    }
  }
  for(let i=0;i<1700;i++){
    const [x,y]=site(rand()*tau,Math.sqrt(rand())*174)
    rect(p,i%2?'#b4ceff11':'#20244b26',x,y,1+rand()*3)
  }
  for(const r of [32,51,98,134,138,156,159,171,175]){
    loop(r,'#1b2c52',2.8)
    loop(r,[32,138,156,171].includes(r)?'#f2d89e':'#87afcf',1.25)
  }
  for(let j=0;j<12;j++){
    const a=j*tau/12
    for(const dir of [-1,1]){
      polygon(p,dir===1?'#6e91b4':'#2e406c',site(a,10),site(a+dir*.24,42),site(a,j%3?92:128))
      line(p,'#bcdded77',...site(a+dir*.24,42),...site(a,j%3?92:128))
      for(let i=0;i<5;i++){
        const d=a+dir*(.036+i*.042)
        line(p,'#91bacb',...site(d,129-i%2*4),...site(d,133))
      }
    }
    const [x,y]=site(a,165)
    oval(p,'#1d2b58',x,y,8,6)
    oval(p,'#ebc481',x,y,6,5)
    gem(p,x,y,6)
    glow(x,y,16,p,'#37d3fd',.43)
  }
  for(let j=0;j<12;j++){
    const a=(j+.5)*tau/12
    const color='#9db9df66'
    for(const side of [-1,1]){
      const ray=a+side*.14
      line(p,color,...site(a,117),...site(ray,98))
      line(p,color,...site(ray,98),...site(a,64))
      line(p,color,...site(a,121),...site(ray,103))
      line(p,'#293051',...site(a,120),...site(a+side*.035,115))
    }
    const [x,y]=site(a,108)
    oval(p,'#344269',x,y,4,3)
    rect(p,'#ffecbe',x-1,y,3)
    rect(p,'#ffecbe',x,y-2,1,5)
    glow(x,y,11,p,'#83deff',.5)
  }
  loop(17,'#b3daeb',2)
  loop(14,'#efe3b5',1)
  for(let j=0;j<4;j++)polygon(p,'#f8e6a9',site(j*tau/4,13),site((j+.5)*tau/4,4),site((j+1)*tau/4,13),[0,0])
  for(let i=0;i<6;i++){
    const a=Math.PI+(i+.5)*Math.PI/6
    const [x,y]=site(a,177)
    pedestal(p,x,y,23+(i%2)*6)
  }
  platforms.set(flat,p.canvas)
  return p.canvas
}
function pedestal(p:Ctx,x:number,y:number,h:number){
  for(const [w,z,d] of [[11,0,5],[9,4,4],[6,7,h-8],[8,h-1,4],[10,h+2,3]]){
    rect(p,'#202343',x-w-1,y-z-d,w*2+2,d+1)
    rect(p,'#5b6c99',x-w,y-z-d,w*2,d)
    rect(p,'#bdc9dc',x-w,y-z-d,w+2,d)
    rect(p,'#e3e5e9',x-w+2,y-z-d,2,d)
    if(w!==6){
      oval(p,'#31385d',x,y-z-d,w,3)
      oval(p,'#b38762',x,y-z-d-1,w,3)
      oval(p,'#ffe8ac',x,y-z-d-1,w-1,2)
      oval(p,'#6e7494',x,y-z-d-1,w-3,1)
    }
    else rect(p,'#415780',x-1,y-z-d,3,d)
  }
  gem(p,x,y-h-15,10)
  glow(x,y-h-13,17,p,'#79d9ff',.66)
}
export function firmament(p:Ctx,x:number,y:number,w:number,h:number,t:number,flat:boolean){
  p.save()
  const z=Math.max(w/896,h/544)
  if(flat)p.drawImage(sky(),x+(w-z*896)/2,y+(h-z*544)/2,896*z,544*z)
  for(let i=0;i<42;i++){
    const v=(t*.017+i*.371)%1,u=(i*.618)%1
    p.globalAlpha=.45+.45*sin(i+t*2)
    const a=x+w*u,b=y+h*(1-v)
    if(i%9)rect(p,'#fdf8d3',a,b,1,2)
    else glint(p,a,b,2)
  }
  p.globalAlpha=1
  const u=x+w/2,v=y+h/2+17
  if(flat){glow(u,v,268,p,'#507cec',.75);p.drawImage(platform(true),u-236,v-202)}
  for(let i=0;i<10;i++){
    const a=i*tau/10+t*.085,dx=198*cos(a),dy=154*sin(a)
    if(Math.abs(dx)<165)continue
    gem(p,u+dx,v+dy+sin(i+t*1.6)*6,9)
    glow(u+dx,v+dy,17,p,'#759bff',.73)
  }
  p.restore()
}

export function starlight(p:Ctx,t:number,project:(x:number,y:number,z:number)=>{x:number,y:number,scale:number}){
  const center=project(0,-7,42)
  glow(center.x,center.y,43*center.scale,p,'#527dff',.82)
  for(let j=0;j<4;j++)for(let i=0;i<42;i++){
    const v=i/42,r=22-v*21,a=j*tau/4+t*.81+v*4.4
    const q=project(r*cos(a),-1-6*v,42+r*sin(a))
    rect(p,['#a4eaff','#91a3ff','#61deff','#ad94ff'][j],q.x,q.y,(1+i%3)*q.scale,1.4*q.scale)
  }
  for(let i=0;i<31;i++){
    const f=(t*.24+i*.48)%1
    const q=project(37*cos(i*2.37+t*.4),11*sin(i*1.72),10+f*72)
    p.globalAlpha=sin(f*Math.PI)
    rect(p,'#fffae5',q.x,q.y,1,2)
  }
  p.globalAlpha=1
  glint(p,center.x,center.y,4+round(2*sin(t*3)))
  for(const [x,z] of [[-39,52],[39,52],[0,84]]){
    const q=project(x,1,z)
    glow(q.x,q.y,19*q.scale,p,'#79efff',.58+.18*sin(t*3))
  }
}

export function portal(p:Ctx,x:number,y:number,scale:number,t:number){
  p.save();p.translate(x,y);p.scale(scale,scale)
  for(const [r,v,c] of [[37,2,'#19203566'],[34,0,'#2a2440'],[34,-3,'#9b795a'],[33,-5,'#edd399'],[31,-5,'#4e5781'],[26,-5,'#91dfef'],[24,-5,'#253858']] as const)
    oval(p,c,0,v,r,r*.36)
  glow(0,-29,55,p,'#4d9aff',.65)
  const ring=(r:number,z:number,c:string,w:number)=>{
    p.beginPath();p.ellipse(0,-32+z,r,r*.94,0,0,tau)
    p.lineWidth=w;p.strokeStyle=c;p.stroke()
  }
  for(const [r,z,c,w] of [[28,0,'#211d36',7],[28,-3,'#8e5b3e',4],[28,-4,'#ffe7a7',2],[27,-2,'#c38b54',2],[25,0,'#3b295e',5],[24,0,'#84f4fd',2]] as const)ring(r,z,c,w)
  oval(p,'#1b204e',0,-32,23,22)
  for(let i=0;i<18;i++){
    const a=i*tau/18+t*.16
    gem(p,cos(a)*27,sin(a)*25-34,i%3?1.6:3.2)
  }
  for(let j=0;j<4;j++)for(let i=0;i<44;i++){
    const r=22-i*.48,a=j*tau/4+t*1.1+i*.089
    rect(p,['#7198f1','#58eaff','#435eba','#aa7aff'][j],r*cos(a),-32+r*sin(a)*.95,1+(i%3),2)
  }
  glow(0,-32,24,p,'#7770ff',.94)
  glow(0,-32,11,p,'#9cffff',.95)
  glint(p,0,-32,5+round(sin(t*3)*1.5))
  for(const side of [-1,1]){
    pedestal(p,side*27,-1,18)
    for(let i=0;i<7;i++){
      const a=i*3.4+t,f=(t*.29+i*.34)%1
      p.globalAlpha=sin(f*Math.PI)
      rect(p,'#fffada',side*(10+20*cos(a)),-6-f*61,1,2)
    }
    p.globalAlpha=1
  }
  gem(p,0,-63,9);glow(0,-63,14,p,'#85efff',.78)
  p.restore()
}

// Two phases meet inside a burst of light. Orbits collapse around the
// guardian, then trail upward as its smaller companion form settles.
export function rebirth(p:Ctx,x:number,y:number,t:number,low:boolean){
  const k=smooth((t-.1)/1.04),out=smooth((t-1.14)/1.4)
  const burst=1-smooth(Math.abs(t-1.14)/.47)
  p.save();p.translate(x,y)
  const u=-40+17*k
  glow(0,u,80,p,'#69caff',.72*k*(1-out))
  if(!low){
    for(let i=0;i<34;i++){
      const a=t*3+i*2.39,r=(1-k)*62+out*(33+22*sin(i*7))+3
      const x=cos(a)*r,y=u+sin(a)*r*.58+17*cos(3*i)*(1-k)-out*(i%9)*9
      p.globalAlpha=smooth(t*3)*(1-out)
      if(i%4)rect(p,i%2?'#ffde98':'#9cf8ff',x,y,2,2)
      else glint(p,x,y,3)
    }
    p.globalAlpha=1
  }
  glow(0,u,60,p,'#fff8c5',burst*1.9)
  if(t>1.14){
    p.globalAlpha=1-out
    p.strokeStyle='#ffecae';p.lineWidth=1.5
    p.beginPath();p.ellipse(0,0,14+out*60,6+out*26,0,0,tau);p.stroke()
  }
  p.restore()
}
