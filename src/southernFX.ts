import type {Point} from './world'
import {ashProps,vents,molten} from './volcanic'
import {floor} from './depth'
import {canvas,cos,glow,oval,random,rect,sin,type Ctx} from './pixels'

type Project=(a:Point,z?:number)=>Point&{scale:number}
const rng=random(2498)
const flecks=Array.from({length:52},()=>({a:rng()*6.28,age:rng(),r:rng(),speed:.14+rng()*.27}))
const plume=Array.from({length:4},(_,i)=>{
  const c=canvas(72,48)
  for(let j=0;j<14;j++){
    const a=6.28*rng(),d=18*rng()
    oval(c,['#58384827','#6c425126','#af6e6025','#deb48118'][i],
      36+cos(a)*d,24+sin(a)*d*.55,9+8*rng(),6+6*rng())
  }
  return c.canvas
})
// All positions follow the terrain. Do not pan a full-screen smoke texture
// over combatants or obscure the cliffs on the far side of the water.
export function volcanicAir(p:Ctx,t:number,dark:number,project:Project,hero:Point,battle:boolean){
  p.save()
  const clear=battle?.45:1
  for(const [x,y,id] of ashProps){
    if(id!==5&&id!==8||Math.abs(x-hero.x)>560||Math.abs(y-hero.y)>510)continue
    const u=id===5?x-4:x+2,v=y-13
    const z=floor(x,y)-floor(u,v)+(id===5?48:32),q=project({x:u,y:v},z)
    p.globalAlpha=clear
    glow(q.x,q.y,(20+3*sin(t*4+x))*q.scale,p,id===5?'#ffb445':'#ff3412',.26+dark*.23)
    if(id===8)continue
    for(let j=0;j<7;j++){
      const age=(j/7+t*.42+x*x)%1
      const a=project({x:u+age*age*21+sin(j+age*4)*4,y:v},z+age*68)
      const size=(16+age*42)*a.scale
      p.globalAlpha=clear*(1-age)*.84
      p.drawImage(plume[3],a.x-size*.5,a.y-size*.33,size,size*.66)
    }
  }
  for(const [x,y] of vents){
    if(Math.abs(x-hero.x)>710||Math.abs(y-hero.y)>720)continue
    const base=floor(x,y)
    const at=(u:number,v:number,z:number)=>project({x:x+u,y:y+v},base-floor(x+u,y+v)+z)
    const mouth=at(0,-105,161)
    const flicker=.14+.025*sin(t*4.5)+.02*sin(t*8)
    p.globalAlpha=clear
    glow(mouth.x,mouth.y,101*mouth.scale,p,'#ff5421',flicker+.15*dark)
    for(const [u,v,z,r] of [[4,-60,118,54],[8,-28,48,42],[5,-4,9,47],[-54,-60,85,32],[75,-69,72,37]]){
      const q=at(u,v,z)
      glow(q.x,q.y,r*q.scale,p,'#ff622a',flicker*.82+dark*.19)
    }
    for(let i=0;i<13;i++){
      const u=(i/13+t*.153)%1
      const q=at(8+u*52+12*sin(i*8+u*3),-105,162+u*175)
      const w=(50+u*105)*q.scale
      p.globalAlpha=.52*sin(u*Math.PI)*clear*(1-dark*.5)
      p.drawImage(plume[i%4],q.x-w*.5,q.y-w*.33,w,w*.66)
    }
    for(const f of flecks){
      const u=(t*f.speed+f.age)%1
      const q=at(cos(f.a)*(13+f.r*20)+u*27+6*sin(8*u+f.a),-105+sin(f.a)*23,158+u*(52+f.r*94))
      p.globalAlpha=sin(u*Math.PI)*clear
      rect(p,f.r>.55?'#ffe38b':'#ff7935',q.x,q.y,1+f.r,1+f.speed*4)
      if(f.r>.82)glow(q.x,q.y,6,p,'#ff6921',.45)
    }
    for(let j=0;j<80;j++){
      const v=j*2.88,u=5+v*.35+sin(v*.039)*28+sin(v*.113)*6+sin(j*179)*8
      const a={x:x+u,y:y+v}
      if(!molten(a.x,a.y))continue
      const age=(j*.785+t*(.39+.13*cos(j)))%1
      const q=project(a)
      p.globalAlpha=clear
      if(j%4===0)glow(q.x,q.y,33*q.scale,p,'#ff3e10',.08+.14*dark+.036*cos(j-t*4))
      const spark=project(a,2+age*(33+18*sin(j)))
      p.globalAlpha=sin(age*Math.PI)*clear
      rect(p,j%2?'#ff8b38':'#ffe991',spark.x+age*7,spark.y,1,1+j%2)
    }
  }
  p.restore()
}
