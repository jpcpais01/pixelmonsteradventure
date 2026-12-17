import {keeperBolt} from './combat'
import type {Effect} from './game'
import {inks} from './attackArt'
import {cos,glow,line,oval,rect,round,sin,type Ctx} from './pixels'

const palettes=[...inks,['#321350','#6844c9','#a062fb','#dd93ff','#ffdb62','#fff4ba','#ffffff']]
const {min,max,atan2,PI}=Math

/** One trajectory in two passes. The shadow lands at the same pixel as
 * its shard even when a moving camera changes the projection mid-flight. */
export function impact(p:Ctx,e:Effect,ground:boolean,low:boolean,strength=1){
  const t=e.age/e.life,id=e.id,pal=palettes[id]
  const heavy=e.move||e.special||id===keeperBolt
  const size=(heavy?1:.66)*Math.sqrt(strength)
  const angle=atan2(e.target.y-e.source.y,e.target.x-e.source.x)
  const wave=1-(1-t)**4,r=(heavy?37:23)*wave
  p.save()
  const z=e.targetScale??1
  p.translate(e.target.x,e.target.y)
  p.scale(z,z)
  if(ground){
    // Reflected light, then a short-lived mark on the ground plane.
    p.scale(1,.54)
    glow(0,0,26+r,p,pal[3],.65*(1-t)**3)
    p.globalAlpha=strength*.5*(1-t)
    if(id===0||id===5||id===11||id===15||id===16||id===20||id===keeperBolt){
      oval(p,'#32152e',0,0,round(r*.6),round(r*.41))
      for(let j=0;j<(heavy?7:4);j++){
        const a=angle+j*2.4,x=r*cos(a),y=r*sin(a)
        line(p,pal[0],x*.25,y*.25,x*.58-2,y*.58+2,2)
        line(p,pal[0],x*.58-2,y*.58+2,x,y)
        line(p,pal[4],x*.25,y*.25,x*.58-2,y*.58+2)
      }
    }else if(id===6){
      // A branching corona discharges into the ground in two quick pulses.
      p.globalAlpha=strength*(1-t)*(.66+.26*cos(t*16))
      for(let j=0;j<(heavy?9:5);j++){
        const a=angle+j*2.39,x=r*cos(a),y=r*sin(a)
        const bx=x*.54-y*.14,by=y*.54+x*.14
        line(p,pal[7],0,0,bx,by,3)
        line(p,pal[9],0,0,bx,by,1)
        line(p,pal[4],bx,by,x,y,2)
        line(p,pal[6],bx,by,x,y)
        if(j%2)line(p,pal[8],bx,by,x*.82-y*.33,y*.82+x*.33)
      }
    }else if(id===8||id===10||id===13||id===17||id===19){
      // A constellation rotates across the footprint, then comes apart.
      p.globalAlpha=strength*(1-t)**2
      for(let j=0;j<8;j++){
        const a=angle+j*PI/4+t*1.72,b=a+PI/4
        const reach=r*(j%2?1:.76),end=r*(j%2?.76:1)
        const x=reach*cos(a),y=reach*sin(a)
        line(p,pal[3],x,y,end*cos(b),end*sin(b))
        rect(p,pal[j%2?10:8],x-2,y-2,4,4)
        rect(p,pal[6],x-1,y-1,2,2)
      }
    }else{
      // Water rings, eddies and crescents of wind / moonlight.
      const tide=id===2||id===7||id===14||id===21
      for(let j=0;j<(tide?3:2);j++){
        const a=angle+j*PI+t*(id===4?-2:2)
        const rad=tide?r-j*5:r-j*3
        if(rad<=0)continue
        p.strokeStyle=pal[5-j];p.lineWidth=j?1.5:2.5
        p.beginPath()
        p.arc(0,0,rad,a,a+(tide?5.8:2.2))
        p.stroke()
      }
    }
    p.scale(1,1/.54)
  }else if(t<.32){
    const flash=(1-t/.32)**2
    glow(0,-16,34*size,p,pal[4],flash)
    // Tapered contact flash aligned with the incoming strike.
    p.globalAlpha=strength*min(1,flash*3)
    for(let i=0;i<6;i++){
      const a=angle+i*PI/3
      const len=(i===0?32:i%2?14:22)*size*(1-flash*.65)
      const x=cos(a)*len,y=sin(a)*len
      line(p,pal[3],x*.25,y*.25-16,x,y-16,2)
      line(p,pal[6],0,-16,.84*x,.84*y-16)
    }
    oval(p,pal[6],0,-16,round(flash*7*size),round(flash*7*size))
  }
  const count=low||strength<.6?4:(id===8||id===10||id===13||id===17||id===19)&&e.move===2?7:heavy?13:7
  for(let i=0;i<count;i++){
    const u=t*(1+(i%5)*.12)
    if(u>=1)continue
    const a=angle+i*2.4
    const d=size*(1-(1-u)**2)*(22+15*sin(i*8.14))
    const x=round(cos(a)*d+cos(angle)*u*size*16)
    const foot=round(sin(a)*d*.55+sin(angle)*u*size*10)
    const height=16*(1-u)+(13+i%4*6)*size*4*u*(1-u)
    const y=foot-round(height)
    const alpha=min(1,(1-u)*4)
    if(ground){
      if(!low&&i%2===0){
        p.globalAlpha=strength*alpha*.28
        rect(p,'#141028',x-1,foot,3,1)
      }
      continue
    }
    p.globalAlpha=strength*alpha
    const dx=round(3*cos(a+5*u)),dy=round(3*sin(a+5*u))
    if(id===1||id===3||id===12||id===18){
      // Tumbling petals and pale feathers.
      line(p,id===1&&i%3===0?pal[7]:pal[2],x-dx,y-dy,x+dx,y+dy,2)
      line(p,id===1&&i%3===0?pal[9]:pal[5],x,y,x+dx,y+dy)
    }else if(id===5||id===11||id===15||id===16||id===20){
      const h=2+i%4
      line(p,pal[0],x,y,x+dx,y-h,3)
      line(p,pal[2],x,y,x+dx,y-h,2)
      line(p,pal[5],x+dx,y-h,x+dx+1,y-h+1)
    }else if(id===6){
      const vx=round(6*cos(a)),vy=round(6*sin(a))
      line(p,pal[7],x-vx,y-vy,x+dy,y-dx,2)
      line(p,pal[9],x-vx,y-vy,x+dy,y-dx)
      line(p,pal[4],x+dy,y-dx,x+vx,y+vy)
      rect(p,pal[6],x+vx,y+vy,2)
    }else if(id===7||id===14||id===21){
      // Fragments of red coral spin clear of the whitecaps.
      const k=i%3?3:8
      line(p,pal[k-1],x-dx,y-dy,x+dx,y+dy,3)
      line(p,pal[k],x-dx,y-dy,x+dx,y+dy,2)
      rect(p,pal[k+2],x+dx,y+dy,2)
    }else if(id===8||id===10||id===13||id===17||id===19){
      const h=1+round(3*sin(PI*u))
      rect(p,pal[i%2?8:10],x-1,y-h,2,h*2+1)
      rect(p,pal[6],x-h,y,2*h+1)
      if(!low&&i%3===0)glow(x,y,h*3,p,pal[3],.53)
    }else if(id===4){
      const h=max(1,round(3*sin(PI*u)))
      rect(p,pal[3],x-1,y-h,3,2*h+1)
      rect(p,pal[5],x-h,y,2*h+1,1)
    }else{
      const k=id===2?2:4
      line(p,pal[2],x-round(k*cos(a)),y+round(k*(1-2*u)),x,y,2)
      rect(p,pal[4+i%3],x,y,2,2)
      if(id===2)rect(p,pal[6],x,y-1)
    }
  }
  p.restore()
}
