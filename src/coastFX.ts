import {H} from './bounds'
import type {Game} from './game'
import type {Prop} from './world'
import {elevation,type Lens} from './depth'
import {drawSails} from './sunspire'
import {shore} from './coast'
import {signals,mill,spire} from './coastStory'
import {canvas,rect,line,oval,glow,random,type Ctx} from './pixels'

const {sin,cos,round,abs,max}=Math
// The fishing fleet returns when the lighthouse is restored. The cutter
// travels parallel to the shore and answers the beacon in pairs of flashes.
function cutter(){
  const p=canvas(72,73)
  line(p,'#1b243c',10,55,33,9)
  line(p,'#1b243c',34,8,66,54)
  for(let j=0;j<21;j++){
    const y=13+j*2
    const l=round(j*1.14+sin(j*.143)*4)
    rect(p,'#d7844e',35,y,l,2)
    rect(p,j%6?'#fff5ce':'#efd396',36,y,l-2,2)
    if(j>2)rect(p,j%5?'#f68c54':'#ffb35a',34-j,y,j-3,2)
  }
  for(const [x,y,w,c] of [[32,4,3,'#211832'],[32,3,1,'#efa651']] as const)rect(p,c,x,y,w,56)
  for(let j=0;j<16;j++)rect(p,'#df443d',35+j,4+sin(.46*j),1,6-j*.27)
  for(let i=-5;i<=5;i++)rect(p,'#278a9d',47-5+abs(i),35+i,11-2*abs(i))
  rect(p,'#ffe086',46,33,3,5)
  for(let j=0;j<12;j++){
    const w=30-j*.94
    rect(p,['#271d37','#ffe69a','#ffbb49','#96403b','#5b3041','#202339'][Math.floor(j/2)],34-w,55+j,w*2)
  }
  for(let i=0;i<5;i++)rect(p,'#ffb554',15+i*9,61,3,2)
  line(p,'#38243a',55,59,68,49,2)
  return p.canvas
}
let ship:HTMLCanvasElement|undefined
const r=random(32008)
const crests=Array.from({length:835},()=>{const y=r()*2*H-H
  return {x:shore(y)+r()*353+6,y,a:r()*6.28,s:.5+r(),width:4+r()*15}})
export function coastalAir(p:Ctx,g:Game,lens:Lens|undefined,left:number,top:number,time:number,night:number,low:boolean,flat?:Prop){
  const project=(x:number,y:number,z:number)=>{
    if(!lens)return {x,y:y-z,scale:1}
    const q=lens.project(x,y,z)
    q.x+=left;q.y+=top
    return q
  }
  const visible=(x:number,y:number,margin:number)=>x>=left-margin&&y>=top-margin&&x<=left+(lens?.w??p.canvas.width)+margin&&y<=top+(lens?.h??p.canvas.height)+margin
  p.save()
  if(!flat&&!low&&left+(lens?.w??p.canvas.width)>1330){
    // Break the swell into short, staggered lines of reflected sunlight.
    for(const c of crests){
      const t=time*c.s+c.a
      const strength=sin(t*1.7)
      if(strength<.36)continue
      const q=project(c.x+cos(t)*5,c.y,lens?-12:0)
      if(!visible(q.x,q.y,27))continue
      p.globalAlpha=(strength-.36)*(.86-night*.34)
      rect(p,'#c7ffff',q.x,q.y,c.width*q.scale*strength)
      if(strength>.93){
        rect(p,'#f6fff4',q.x-3,q.y+2,c.width*.55)
        if(c.width<8)rect(p,'#ffffdf',q.x+2,q.y-2,1,5)
      }
    }
    p.globalAlpha=1
  }
  if(!flat&&g.save.lights===15){
    const y=-200+75*sin(time*.054)
    const q=project(1832+sin(time*.09)*23,y,lens?-12:0)
    if(visible(q.x,q.y,110)){
      p.save();p.translate(q.x,q.y);p.scale(q.scale,q.scale)
      const t=low?0:time
      oval(p,'#07193099',4,3,29,5)
      for(let i=0;i<14;i++){
        const a=t*3+i*8
        rect(p,i%2?'#bbfef1':'#4aa3c1',sin(a)*40-8,cos(a)*5,11)
      }
      p.translate(0,sin(t*2)*1.4);p.rotate(.038*sin(t*1.6))
      p.globalAlpha=1-night*.47
      p.drawImage(ship??=cutter(),-36,-66)
      p.globalAlpha=1
      const beat=t%6
      const flash=beat<1.6?Math.pow(sin(beat*Math.PI/.8),6):0
      glow(-3,-59,17+flash*26,p,'#ffa744',.36+flash*.64)
      rect(p,'#fff6b8',-5,-61,4,4)
      p.restore()
    }
  }
  if(lens&&abs(g.hero.x-mill.x)<720&&abs(g.hero.y-mill.y)<680){
    const z=elevation(mill.x,mill.y)
    p.save()
    if(g.hero.y<mill.y&&abs(g.hero.x-mill.x)<99)p.globalAlpha=.25
    drawSails(p,low?0:time,(u,v,h)=>project(mill.x+u,mill.y+v,z+h),night)
    p.restore()
  }
  if(lens||flat){
    for(let i=0;i<signals.length;i++){
      const n=signals[i]
      if(flat&&(flat.kind!=='signal'||flat.x!==n.x||flat.y!==n.y))continue
      const lit=g.save.lights&(1<<i)
      const q=project(n.x,n.y-18,lens?elevation(n.x,n.y)+64:21)
      if(!visible(q.x,q.y,60))continue
      p.save();p.translate(q.x,q.y+sin(time*2.7)*2);p.scale(q.scale,q.scale)
      const c=lit?n.color:'#678598'
      glow(0,0,lit?44:15,p,n.color,lit?.68:.27)
      for(let j=-13;j<=13;j++){
        const w=round((13-abs(j))*.58)
        rect(p,'#2c3548',-w-1,j,w*2+3)
        rect(p,j>0?'#284465':c,-w,j,w*2+1)
        rect(p,lit?'#fffee6':'#b1dae4',-w,j,j<0?max(1,w):1)
        if(lit&&w>2)rect(p,j>0?c:'#ffffff',0,j,w-1)
      }
      for(const d of [-1,1]){
        for(let j=0;j<13;j++)rect(p,j%3?'#ffc355':'#fff7b2',d*(15-j*j*.046),j-2,2,2)
        if(lit&&!low)for(let k=0;k<6;k++){
          const a=(time*.48+k/6)%1
          p.globalAlpha=sin(Math.PI*a)
          rect(p,n.color,d*(12+sin(a*8+d)*8),13-50*a,2,2)
        }
        p.globalAlpha=1
      }
      p.restore()
    }
    if(g.save.lights===15&&(!flat||flat.kind==='lighthouse')){
      const q=project(spire.x,spire.y-(lens?22:0),lens?elevation(spire.x,spire.y)+244:213)
      const angle=low?.2:time*.72,dx=cos(angle)*570,dy=sin(angle)*198
      if(visible(q.x,q.y,570)){
        p.save();p.translate(q.x,q.y);p.globalCompositeOperation='lighter'
        const beam=p.createLinearGradient(0,0,dx,dy)
        beam.addColorStop(0,'#ffec96');beam.addColorStop(1,'#ffef9d00')
        p.fillStyle=beam;p.globalAlpha=.16+night*.32
        p.beginPath();p.moveTo(0,-6);p.lineTo(dx-dy*.18,dy+dx*.16)
        p.lineTo(dx+dy*.18,dy-dx*.16);p.lineTo(0,6);p.fill()
        p.globalAlpha=1
        glow(0,0,83,p,'#ffab3a',.67);glow(0,0,31,p,'#fffbc8',.97)
        rect(p,'#fffecd',-15,-1,31,2);rect(p,'#fffecd',-1,-9,2,19)
        p.restore()
      }
    }
  }
  if(!flat&&!low&&night<.8)for(let i=0;i<7;i++){
    const t=time*.142+i*.19
    const x=1430+305*sin(t)-i*18,y=43+362*cos(t*.83+i*.2)+i*12
    const q=project(x,y,120+i*6)
    if(!visible(q.x,q.y,23))continue
    p.globalAlpha=1-night
    const flap=sin(time*5+i)*max(0,sin(t*4))
    for(const d of [-1,1])for(let j=0;j<=9;j++){
      const h=flap*j*.43-3*sin(j*.33)
      rect(p,j>6?'#263950':'#6588a4',q.x+d*j,q.y+h,1,2)
      if(j<7)rect(p,'#fffee1',q.x+d*j,q.y+h-1,1,2)
    }
  }
  p.restore()
}
