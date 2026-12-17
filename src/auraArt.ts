import type {Aura} from './auras'
import {canvas,glow,line,oval,rect,type Ctx} from './pixels.ts'

const tau=Math.PI*2
const sin=Math.sin,cos=Math.cos,round=Math.round
function star(p:Ctx,x:number,y:number,n:number,tint:string,core:string){
  rect(p,tint,x-n,y,2*n+1)
  rect(p,tint,x,y-n-1,1,2*n+3)
  if(n>1)rect(p,tint,x-1,y-1,3,3)
  rect(p,core,x,y-1,1,3)
  rect(p,core,x-1,y,3)
}

function diamond(p:Ctx,x:number,y:number,r:number,c:string){
  for(let i=-r;i<=r;i++){
    const w=r-Math.abs(i)
    rect(p,c,x-w,y+i,2*w+1)
  }
}

// Pixel silhouettes for the ten crest inlays. Each is drawn at 2× and
// shaded once on creation. No resampling of item icons in the field.
const motifs=[
  ['....#....','....#....','...###...','..##.##..','###...###','..##.##..','...###...','....#....','....#....'],
  ['...###...','...###...','.##.#.##.','#########','#########','.##.#.##.','....#....','...##....','..##.....'],
  ['....###..','..######.','.###..##.','.##....#.','##..##...','##.####.#','####.####','.##...##.','.........'],
  ['....###..','..###....','.###.....','.###.....','###...##.','.###..##.','.####....','..######.','....###..'],
  ['.....#...','....##...','.#..###..','.##.###..','.#######.','###.####.','.##..###.','.##..##..','...###...'],
  ['....#....','.#..#..#.','..#####..','..##.##..','###...###','..##.##..','..#####..','.#..#..#.','....#....'],
  ['....#....','...###...','..#####..','.###.###.','###...###','##..#..##','...###...','....#....','....#....'],
  ['....#....','...###...','#..###..#','#########','.#.###.#.','.#######.','..#####..','.........','..#####..'],
  ['....#....','.##.#.##.','.#######.','..#####..','###...###','..#####..','.#######.','.##.#.##.','....#....'],
  ['....#....','.#..#..#.','..#.#.#..','...###...','####.####','...###...','..#.#.#..','.#..#..#.','....#....']
]
function crestArt(a:Aura,id:number){
  const p=canvas(48,48),{color,accent,tier}=a
  glow(24,24,24,p,color,.44)
  oval(p,'#080d23',24,24,17,17)
  oval(p,color,24,24,16,16)
  oval(p,'#10233a',24,24,15,15)
  glow(24,26,17,p,color,.62)
  for(let i=0;i<32;i++){
    const angle=i*tau/32,x=round(24+19*cos(angle)),y=round(24+19*sin(angle))
    if(i%8===0){
      diamond(p,x,y,4,'#132234')
      diamond(p,x,y,3,color)
      diamond(p,x,y,1,accent)
      rect(p,'#ffffff',x,y-1)
    }else if(i%4===0){
      diamond(p,x,y,tier<3?1:2,accent)
      rect(p,'#ffffff',x,y)
    }else if(tier>=3||!(i%2))rect(p,color,x,y)
  }
  for(const z of [1,0])motifs[id].forEach((row,v)=>{
    for(let u=0;u<row.length;u++)if(row[u]==='#'){
      const x=15+2*u,y=15+2*v+z*2
      if(z)rect(p,'#060e26',x-1,y-1,4,4)
      else{
        rect(p,u+v<7?'#fffde6':u+v<10?accent:color,x,y,2,2)
        if(u+v>5)rect(p,u+v<9?'#fffde6':accent,x,y)
      }
    }
  })
  if(tier>3){star(p,10,12,2,color,'#fff');star(p,39,34,2,accent,'#fff')}
  return p.canvas
}

// Each design has one static ground plate, one glint and one miniature.
// 2 texture samples per basic aura. Higher tiers add small moving accents.
function create(a:Aura,id:number){
  const {color,accent,tier}=a
  const p=canvas(104,54)
  p.save()
  p.translate(52,27)
  p.scale(1,.48)
  const glow=p.createRadialGradient(0,0,9,0,0,50)
  glow.addColorStop(0,color+'00')
  glow.addColorStop(.57,color+'37')
  glow.addColorStop(.75,color+'94')
  glow.addColorStop(.85,color+'4b')
  glow.addColorStop(1,color+'00')
  p.fillStyle=glow;p.fillRect(-51,-51,102,102)
  p.restore()
  function arc(radius:number,start:number,end:number,c:string){
    const steps=Math.ceil((end-start)*radius*1.5)
    let prev=-1
    for(let i=0;i<=steps;i++){
      const angle=start+(end-start)*i/steps
      const x=round(52+radius*cos(angle)),y=round(27+radius*.48*sin(angle))
      const code=128*y+x
      if(code!==prev)rect(p,c,x,y)
      prev=code
    }
  }
  const scallops=tier>=4?8:tier>=2?6:4,angle=tau/scallops
  arc(36,0,tau,'#1023359c')
  arc(37,0,tau,color)
  arc(38,0,tau,color+'cf')
  for(let i=0;i<scallops;i++){
    const t=i*angle,x=round(52+38*cos(t)),y=round(27+18*sin(t))
    arc(37,t+.055,t+angle*.62,accent)
    if(tier>0)arc(32,t+.11,t+angle-.11,color+'dc')
    if(tier>1){
      arc(42,t+.1,t+angle-.1,color)
      arc(43,t+.13,t+angle*.4,accent+'df')
      diamond(p,x,y,tier>3?3:2,'#192945')
      diamond(p,x,y,tier>3?2:1,accent)
    }
    if(tier>=3){
      const u=round(52+48*cos(t)),v=round(27+23*sin(t))
      line(p,color,x,y,u,v)
      diamond(p,x,y,2,color)
      rect(p,accent,x-1,y,3)
      rect(p,'#fff',x,y)
      rect(p,accent,u,v)
    }
    if(tier>=4){
      const u=t+angle/2
      for(const side of [-1,1]){
        const v=u+side*.18
        line(p,accent,52+28*cos(u),27+13*sin(u),52+32*cos(v),27+15*sin(v))
      }
      if(tier===5){
        diamond(p,52+31*cos(u),27+15*sin(u),1,accent)
        arc(26,t+.1,t+angle-.1,accent+'c0')
      }
    }
  }
  const spark=canvas(18,18)
  const bloom=spark.createRadialGradient(9,9,0,9,9,9)
  bloom.addColorStop(0,color+'ef');bloom.addColorStop(1,color+'00')
  spark.fillStyle=bloom;spark.fillRect(0,0,18,18)
  star(spark,9,9,3,accent,'#ffffff')
  return {plate:p.canvas,spark:spark.canvas,crest:crestArt(a,id)}
}
const atlas:ReturnType<typeof create>[]=[]
function textures(a:Aura,id:number){
  return atlas[id]??=create(a,id)
}
export function auraCrest(a:Aura,id:number){
  return textures(a,id).crest
}

export function paintAura(p:Ctx,x:number,y:number,scale:number,time:number,id:number,a:Aura,low:boolean,battle:boolean){
  if(!(scale>0)||p.globalAlpha<.02)return
  const {plate,spark}=textures(a,id)
  const tier=a.tier,s=scale*(battle?.84:1),r=19*s
  const opacity=p.globalAlpha
  const phase=time*(.86+tier*.08)+id*2.39
  const gain=opacity*(battle?.65:1)
  p.globalAlpha=gain*(.48+tier*.075+(low?0:sin(phase*1.8)*.055))
  p.drawImage(plate,x-s*26,y-s*13.5,s*52,s*27)
  if(!low){
    const lights=battle?1:tier>=3?3:1
    for(let i=0;i<lights;i++){
      const angle=phase+i*tau/lights
      const u=x+r*cos(angle),v=y+r*.48*sin(angle)
      const w=s*(5+tier*.93)
      p.globalAlpha=gain*(.56+.21*sin(phase+i))
      p.drawImage(spark,u-w/2,v-w/2,w,w)
    }
    // Deterministic phase offsets keep the sparks attached during camera
    // motion. No per-actor timers, random streams or particle lists.
    const count=battle?Math.floor(tier*.8):tier*2
    for(let i=0;i<count;i++){
      const t=(time*(.54+(i%3)*.07)+i*.618+id*.43)%1
      const angle=i*2.4+id+t*.37
      const u=x+r*(1-.18*t)*cos(angle),v=y+r*(.45*sin(angle)-t*(battle?.42:1.04))
      const w=s*(i%3===0?7:4)
      p.globalAlpha=gain*sin(Math.PI*t)*.92
      p.drawImage(spark,u-w/2,v-w/2,w,w)
    }
  }
  p.globalAlpha=opacity
}
