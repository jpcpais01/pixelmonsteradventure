import {canvas,rect,oval,line,glow,round,sin,cos,type Ctx} from './pixels'
import {stepAngle,heading} from './direction'
import type {Effect} from './game'

const frames=new Map<number,HTMLCanvasElement>()
const colors=[
  ['#a6291c','#ff5221','#ffaf23','#ffef75','#fff8cb'],
  ['#194443','#329036','#98d830','#eff64d','#faffbe'],
  ['#274495','#157ad5','#19c5fa','#74eeff','#e0ffff'],
  ['#5b5172','#aa894a','#ffca5a','#ffe99b','#fffff6'],
  ['#3b165c','#8021b3','#e356ff','#ff9ef9','#fff1ff'],
  ['#202639','#42536c','#488798','#55e7d8','#cefff6'],
  ['#471d94','#7e45dd','#b189ff','#ffe879','#fffee1'],
  ['#10457a','#0d88bb','#11dacf','#a1fff1','#fffdf1']
]
/** Emit native pixel clusters along the tangent and normal of each of the
 * sixteen headings. The final sprite is always blitted without rotation. */
export function attackFrame(id:number,turn:number,frame:number,special:boolean){
  const key=(((id<<1)+Number(special))*16+turn)*8+frame
  const cached=frames.get(key)
  if(cached)return cached
  const p=canvas(72,72),pal=colors[id],theta=turn*stepAngle
  const dx=cos(theta),dy=sin(theta),a=frame/7
  const X=(x:number,y:number)=>round(36+x*dx-y*dy)
  const Y=(x:number,y:number)=>round(36+x*dy+y*dx)
  const dot=(k:number,x:number,y:number,w=1)=>rect(p,pal[k],X(x,y),Y(x,y),w,w)
  const ray=(k:number,x:number,y:number,u:number,v:number,w=1)=>line(p,pal[k],X(x,y),Y(x,y),X(u,v),Y(u,v),w)
  const bead=(k:number,x:number,y:number,r:number)=>oval(p,pal[k],X(x,y),Y(x,y),r,r)
  const arc=(offset:number,bend:number,length:number,color:number,w:number)=>{
    for(let i=-length;i<length;i++){
      const u=offset-i*i*bend
      const v=offset-(i+1)*(i+1)*bend
      ray(color,u,i,v,i+1,Math.abs(i)>.68*length?1:w)
    }
  }
  switch(id){
    case 0:{
      // Ember Pounce — overlapping fire tongues behind a crescent claw.
      const reach=(special?23:16)-Math.abs(4-frame)
      for(let i=0;i<8;i++){
        const s=(i-4)*3
        ray(1,3,s*.65,-9-11*sin(i*7+frame),s,3)
        ray(2,4,s*.5,-7-9*sin(i*7+frame),s,2)
      }
      arc(2,.046,reach,1,6);arc(4,.046,reach-1,2,4)
      arc(5,.046,reach-2,4,2)
      if(special)arc(10,.04,reach-6,3,1)
      break
    }
    case 1:{
      // A thorned lance wound with sprouting vines.
      for(let i=0;i<25;i++){
        const v=sin(i/4+frame)*4
        ray(1,-i-2,v,2-i,v,3)
        dot(3,1-i,v)
        if(i%5===0){
          const s=i%2?1:-1
          ray(2,-i,v,-i-6,v+s*8,3);ray(3,-i,v,-i-6,v+s*8)
        }
      }
      for(let i=-7;i<=7;i++){
        const n=7-Math.abs(i)
        ray(2,i*1.6,-n,i*1.6,n)
        dot(4,i*1.6,-n)
      }
      ray(4,-18,0,11,0,2)
      break
    }
    case 2:{
      // Skip Tide, a curl of water with crest and spray.
      for(let j=0;j<3;j++){
        const v=(j-1)*9
        for(let i=0;i<17;i++){
          const x=-i+4-Math.abs(v)*.6,y=v+sin(i*.28+a*6)*3
          bead(1,x,y,4);bead(2,x,y-1,3);dot(3,x,y-3,2)
        }
      }
      arc(6,.05,16,3,3);arc(8,.05,15,4,1)
      for(let i=0;i<7;i++)bead(4,sin(frame+i)*10,cos(i*3.4+frame)*19,1)
      break
    }
    case 3:{
      // Wind Shear — feathered, staggered arcs.
      for(let j=0;j<3;j++){
        const h=21-j*4+round(2*cos(frame+j))
        arc(7-j*7,.058,h,2,3);arc(9-j*7,.058,h-2,4,1)
      }
      for(let j=-1;j<2;j++)ray(4,-18,j*7,4,j*4)
      break
    }
    case 4:{
      // Dream Drain, two opposing spectral trails and moth wings.
      for(let i=0;i<24;i++){
        const v=sin(i*.23-a*5)*(i*.37+3)
        dot(2,-i,v,3);dot(3,-i,-v,2)
      }
      for(let side of [-1,1]){
        const spread=9+4*sin(frame*1.4)
        for(let i=0;i<11;i++){
          ray(i<5?2:1,3-i,side*(3+i*.4),-i,side*(spread-i*.4),2)
          dot(4,3-i,side*(spread-i*.4))
        }
      }
      bead(3,1,0,6);bead(4,2,0,3)
      break
    }
    case 5:{
      // Fault Line, stone fragments straddling a fissure of crystal.
      for(let i=0;i<5;i++){
        const v=sin(i*11)*11,u=4-i*5
        ray(0,u,v,u-5,sin((i+1)*11)*11,4)
        ray(3,u,v,u-5,sin((i+1)*11)*11,1)
        const x=X(u,v),y=Y(u,v)-round(sin(a*Math.PI)*9)
        for(let j=0;j<10;j++){
          const w=round(j*.5)
          rect(p,pal[1],x-w,y+j-6,w*2+1)
          rect(p,pal[3],x-w,y+j-6,w)
          rect(p,pal[4],x-w,y+j-6)
        }
      }
      break
    }
    case 6:case 7:{
      for(let j=-1;j<=1;j++){
        const z=sin(frame*2+j)*6
        if(id===7){
          ray(2,1,0,-12,z+j*6,2);ray(3,-12,z+j*6,-28,0)
        }else{
          ray(1,-26,j*6,-10,z-j*4,4);ray(3,-24,j*6,-10,z-j*4,2)
          ray(4,-10,z-j*4,5,j*2,2)
        }
      }
      for(let n=0;n<3;n++)arc(6-7*n,.1,8,4-n,2)
    }
  }
  if(special)for(let j=0;j<18;j++){
    const u=cos(j*61.5)*22,v=sin(j*3.7+a*2)*22
    ray(3,u,v,u-3,v)
  }
  if(frames.size>=320)frames.delete(frames.keys().next().value!)
  frames.set(key,p.canvas)
  return p.canvas
}
export function projectile(p:Ctx,e:Effect){
  const a=e.age/e.life,u=e.target.x-e.source.x,v=e.target.y-e.source.y
  const id=e.kind==='link'?7:e.kind==='bolt'?6:e.id
  const turn=heading(Math.atan2(v,u)),pal=colors[id]
  const x=round(e.source.x+u*a),y=round(e.source.y+v*a-18-sin(a*Math.PI)*(id===2?18:id===5?-14:6))
  if(id===6){
    let bx=e.target.x,by=e.target.y-14
    for(let i=1;i<9;i++){
      const nx=e.target.x+sin(e.age*87+i*7)*7
      line(p,pal[1],bx,by,nx,by-12,5);line(p,pal[4],bx+1,by,nx+1,by-12,2)
      bx=nx;by-=12
    }
  }
  if(id===7){
    line(p,pal[2],e.source.x,e.source.y-24,x,y,2)
    line(p,pal[4],e.source.x+1,e.source.y-24,x+1,y)
  }
  glow(x,y,e.special?42:25,p,pal[2],.54)
  p.drawImage(attackFrame(id,turn,Math.min(7,Math.floor(a*8)),!!e.special),x-36,y-36)
}
