import {canvas,rect,line,round,sin,cos,type Ctx} from './pixels'
import {stepAngle,heading} from './direction'
import type {Effect} from './game'

import {paintAttack,inks,type Move} from './attackArt'

const frames=new Map<number,HTMLCanvasElement>()
const spellColors=[
  ['#471d94','#7e45dd','#b189ff','#ffe879','#fffee1'],
  ['#10457a','#0d88bb','#11dacf','#a1fff1','#fffdf1']
]

/** Legacy callers select a basic or their first technique using special. */
export function attackFrame(id:number,turn:number,frame:number,special:boolean,move:Move=special?1:0){
  const key=((id*3+move)*16+turn)*8+frame
  const cached=frames.get(key)
  if(cached)return cached
  const img=id<inks.length?paintAttack(id,turn,frame,move):spellFrame(id,turn,frame,special)
  if(frames.size>=320)frames.delete(frames.keys().next().value!)
  frames.set(key,img)
  return img
}

function spellFrame(id:number,turn:number,frame:number,special:boolean){
  const p=canvas(72,72),pal=spellColors[id-inks.length],theta=turn*stepAngle
  const dx=cos(theta),dy=sin(theta),a=frame/7
  const X=(x:number,y:number)=>round(36+x*dx-y*dy)
  const Y=(x:number,y:number)=>round(36+x*dy+y*dx)
  const ray=(k:number,x:number,y:number,u:number,v:number,w=1)=>line(p,pal[k],X(x,y),Y(x,y),X(u,v),Y(u,v),w)
  const arc=(offset:number,bend:number,length:number,color:number,w:number)=>{
    for(let i=-length;i<length;i++){
      const u=offset-i*i*bend
      const v=offset-(i+1)*(i+1)*bend
      ray(color,u,i,v,i+1,Math.abs(i)>.68*length?1:w)
    }
  }
  for(let j=-1;j<=1;j++){
    const z=sin(frame*2+j)*6
    if(id===inks.length+1){
      ray(2,1,0,-12,z+j*6,2);ray(3,-12,z+j*6,-28,0)
    }else{
      ray(1,-26,j*6,-10,z-j*4,4);ray(3,-24,j*6,-10,z-j*4,2)
      ray(4,-10,z-j*4,5,j*2,2)
    }
  }
  for(let n=0;n<3;n++)arc(6-7*n,.1,8,4-n,2)
  if(special)for(let j=0;j<18;j++){
    const u=cos(j*61.5)*22,v=sin(j*3.7+a*2)*22
    ray(3,u,v,u-3,v)
  }
  return p.canvas
}

const {min,max,PI,hypot,atan2,abs,sqrt}=Math
const TAU=2*PI
const clip=(n:number)=>min(1,max(0,n))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const lit=new Map<string,HTMLCanvasElement>()
const shadow='#1a112b'

// Shared falloff maps save a gradient allocation per mote. Stretch the light
// along the terrain plane, with a much tighter pool beneath solid objects.
function light(p:Ctx,x:number,y:number,w:number,h:number,color:string,strength:number){
  if(strength<.015||w<=0||h<=0)return
  let src=lit.get(color)
  if(!src){
    const c=canvas(64,64),g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,color)
    g.addColorStop(.52,color+'65')
    g.addColorStop(1,color+'00')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
    src=c.canvas
    lit.set(color,src)
  }
  p.save()
  p.globalAlpha*=min(1,strength)
  if(color!==shadow)p.globalCompositeOperation='lighter'
  p.drawImage(src,round(x-w),round(y-h),2*round(w),2*round(h))
  p.restore()
}

// Pixel brush with a tapered tip. A connected stroke can span the whole
// arena without rescaling a sprite or changing the thickness of its outline.
function streak(p:Ctx,c:string,x:number,y:number,u:number,v:number,w=1,end=w){
  const n=max(1,Math.ceil(max(abs(u-x),abs(v-y))))
  p.fillStyle=c
  for(let i=0;i<=n;i++){
    const f=i/n,size=max(1,round(blend(w,end,f))),off=size>>1
    p.fillRect(round(blend(x,u,f))-off,round(blend(y,v,f))-off,size,size)
  }
}
function glint(p:Ctx,x:number,y:number,n:number,c:string){
  rect(p,c,x-n,y,n*2+1)
  rect(p,c,x,y-n-1,1,n*2+3)
  rect(p,'#fffff0',x-1,y-1,2,2)
}
function arc(p:Ctx,x:number,y:number,r:number,a:number,length:number,c:string,w=1){
  const n=Math.ceil(r*length)
  p.fillStyle=c
  for(let i=0;i<=n;i++){
    const t=a+length*i/n
    p.fillRect(round(x+r*cos(t)),round(y+.42*r*sin(t)),w,1)
  }
}

// Distinct fractured edges, cast shadows and crystalline facets. These are
// vertical in world space even when a fissure points north or south.
function crystal(p:Ctx,x:number,y:number,h:number,lean:number,pal:string[]){
  if(h<2)return
  const w=h*.25
  light(p,x+2,y,2*w,4,shadow,.65)
  for(let j=0;j<h;j++){
    const t=j/h,half=Math.min(1,(1-t)*2.6,.65+t)*w
    const spine=x+lean*t
    rect(p,pal[0],spine-half-1,y-j,2*half+2)
    rect(p,pal[t>.63?4:3],spine-half,y-j,half+1)
    rect(p,pal[t>.63?3:2],spine,y-j,half)
    rect(p,pal[t>.56?6:5],spine-.6,y-j)
  }
}

// Bolt is released from the keeper's raised hand. Link travels the opposite
// way, winding the creature's light back into the device.
function spell(p:Ctx,e:Effect){
  const link=e.kind==='link',t=clip(e.age/e.life)
  const c=e.caster??e.source
  const x0=link?e.source.x:c.x,y0=link?e.source.y:c.y
  const x1=e.target.x,y1=e.target.y
  const a=atan2(y1-y0,x1-x0)
  const x=x0+(link?0:cos(a)*17),y=y0-(link?18:27)*(e.scale??1)+(link?0:sin(a)*8)
  const u=x1-(link?cos(a)*17:0),v=y1-(link?27:17)*(e.targetScale??1)
  const span=hypot(u-x,v-y)
  const nx=-sin(a),ny=cos(a)
  const alpha=p.globalAlpha
  p.save()
  if(link){
    const k=t*t*(3-2*t)
    const X=(s:number)=>blend(x,u,s)+nx*11*sin(PI*s)
    const Y=(s:number)=>blend(y,v,s)-27*sin(PI*s)+ny*11*sin(PI*s)
    light(p,X(k),blend(y0,y1,k),25,10,'#16dfff',.34)
    for(let i=0;i<3;i++){
      let bx=u,by=v
      for(let j=1;j<=28;j++){
        const f=j/28,s=1-f*(1-k)
        const d=sin(PI*f)*(i===0?0:6*sin(s*12-t*11+i*PI))
        const px=X(s)+nx*d,py=Y(s)+ny*d
        p.globalAlpha=alpha*((i===0?.85:.55)*clip(t*12))
        streak(p,i===0?'#64fdff':'#219acf',bx,by,px,py,i===0?2:1)
        if((j+round(t*40)+i)%8===0)glint(p,px,py,1,'#a8feff')
        bx=px;by=py
      }
    }
    p.globalAlpha=alpha
    for(let i=0;i<15;i++){
      const s=clip(k-(i%6)*.024)
      const r=(1-t)*13*sin(i*31.7),d=i*2.39+t*10
      rect(p,i%2?'#11d7fb':'#bafff9',X(s)+r*cos(d),Y(s)+r*sin(d),2,2)
    }
    light(p,X(k),Y(k),24,24,'#1dbff6',.72)
    glint(p,X(k),Y(k),4,'#cafffc')
  }else{
    // A leader channel branches out first, then a short white return stroke.
    const head=clip(t*1.14),n=max(8,round(span/9)),phase=Math.floor(e.age*23)
    for(let layer=0;layer<3;layer++){
      let bx=x,by=y
      for(let i=1;i<=n*head+1;i++){
        const f=min(head,i/n)
        const jitter=sin(PI*f)*(8*sin(phase*6.8+i*14.1)+5*cos(i*3.4-phase))
        const px=blend(x,u,f)+nx*jitter,py=blend(y,v,f)+ny*jitter-15*sin(f*PI)
        p.globalAlpha=alpha*(layer===0?.52:1)
        streak(p,layer===0?'#5123ad':layer===1?'#bc7cff':'#fffeee',bx,by,px,py,layer===0?7:layer===1?4:2)
        if(layer===1&&i%3===0&&f<.9){
          const d=sin(i*4.5-phase)*17
          streak(p,'#dcc1ff',px,py,px+nx*d-5,py+ny*d,2,1)
          streak(p,'#b481ff',px+nx*d-5,py+ny*d,px+nx*d*1.4+3,py+ny*d*1.4-5)
        }
        if(layer===2&&i%2===0){
          light(p,px,py,22,22,'#8953fa',.38)
          light(p,px,blend(y0,y1,f),27,11,'#8854ef',.27)
        }
        bx=px;by=py
        if(f===head)break
      }
      if(layer===2){
        light(p,bx,by,26,26,'#d7adff',.74)
        glint(p,bx,by,5,'#fff78b')
      }
    }
  }
  p.restore()
}

const lift=[3,9,5,7,5,0,24,0,0,10,7,12,10,6,16,6,0,15,5,9,16,6,3,7,10,23,54,4,0,6,9,16,24, 4,2,0, 9,17,28, 8,5,15, 5,0,13, 5,3,12, 4,8,2, 9,17,11, 6,1,13, 14,6,24, 6,3,12, 5,4,17]
const release=[15,15,16,21,21,2,15,13,9,26,27,25,24,24,24,15,0,19,12,16,24,14,14,8,24,26,29,25,24,3,23,21,24, 19,14,2, 27,29,30, 18,16,22, 16,0,14, 12,7,17, 18,18,28, 22,26,21, 17,2,18, 22,24,30, 17,12,19, 16,13,24]

/** Projected feet, not the sprite center, define the path on the terrain.
 * A separate height function drives the airborne material above its shadow. */
export function projectile(p:Ctx,e:Effect){
  if(e.kind==='bolt'||e.kind==='link')return spell(p,e)
  const id=e.id,pal=inks[id],move=e.move??(e.special?1:0)
  const key=id*3+move,t=clip(e.age/e.life)
  const hop=(key===7||key===20||key===49||key===58)&&e.life<.35
  const charge=hop?.01:key===1?.32:key===11?.43:key===19?.46:move===0?.16:move===1?.24:.28
  const wind=clip(t/charge),fly=clip((t-charge)/(1-charge)),end=clip((t-.8)/.2)
  const source=e.caster??e.source,scale=e.scale??1,receiver=e.targetScale??1
  const tx=e.target.x,ty=e.target.y,air=key!==5&&key!==16&&key!==35&&key!==43&&key!==55
  const facing=atan2(ty-source.y,tx-source.x)
  const base=key===1||key===11||key===19||key===34||key===38||key===46||key===61?e.source:source
  const angle=atan2(ty-base.y,tx-base.x)
  const ux=cos(angle),uy=sin(angle),nx=-uy,ny=ux
  const muzzle=hop?0:scale*min(13,hypot(tx-base.x,ty-base.y)*.25)
  const sx=base.x+ux*muzzle,sy=base.y+uy*muzzle
  const z0=release[key]*scale,z1=air?16*receiver:1
  const distance=hypot(tx-sx,ty-sy)
  const X=(u:number)=>blend(sx,tx,u)
  const G=(u:number)=>blend(sy,ty,u)
  const height=(u:number)=>hop&&key===20?blend(z0,z1,u):key===7?blend(z0,z1,u)*abs(cos(u*PI))+sin(2*PI*u)**2*10:
    blend(z0,z1,u)+lift[key]*sin(u*PI)
  const Y=(u:number)=>G(u)-height(u)
  const flame=id===0,ink=pal[3]
  const opacity=p.globalAlpha
  const alpha=(k:number)=>{p.globalAlpha=opacity*clip(k)}
  p.save()
  p.imageSmoothingEnabled=false

  // The tell accumulates at the mouth, wingtip or casting hand. Sparks
  // follow the limb while the reflected light stays on the terrain.
  if(t<charge+.13&&!hop){
    const x=source.x+cos(facing)*muzzle,y=source.y+sin(facing)*muzzle-z0
    const n=move?9:5
    alpha(clip((charge+.13-t)/.13))
    light(p,x,source.y,25+8*wind,11,ink,.45*wind)
    light(p,x,y,9+14*wind,9+14*wind,ink,.65*wind)
    for(let i=0;i<n;i++){
      const a=i*TAU/n+wind*1.2,r=3+(1-wind)*(13+5*move+4*sin(i*19))
      const q=cos(a)*r,b=sin(a)*r*(air?1:.4)
      streak(p,pal[2+i%3],x+q*1.6,y+b*1.6,x+q,y+b,1,2)
      rect(p,pal[6],x+q,y+b)
    }
    glint(p,x,y,round(4*wind),pal[5])
    if(key===17)for(let i=0;i<5;i++){
      const a=TAU*i/5+wind*1.5
      crystal(p,source.x+cos(a)*22,source.y+sin(a)*9,5+wind*15,cos(a)*7,pal)
    }
  }
  if(!fly){p.restore();return}

  // Ground strikes race along the path and flower upwards only on arrival.
  const burst=clip((fly-.48)/.52)
  const progress=key===5||key===16||key===8||key===4?clip(fly*1.58):
    key===13?clip(fly*2.45):key===1||key===11||key===19||key===26?fly:fly*(.66+.34*fly)
  const x=X(progress),y=Y(progress),g=G(progress)
  const tangent=atan2(y-Y(progress-.07),x-X(progress-.07))
  const width=blend(scale,receiver,progress)
  const radius=(17+8*move)*width
  alpha(1)
  // Match the projected shadow direction used for the combatants.
  const altitude=height(progress)
  light(p,x+altitude*.52,g+altitude*.32,radius*.81,radius*.28,shadow,.31+min(id,8)*.025)
  light(p,x,g,radius*1.2,radius*.55,ink,air?.39:.49)
  light(p,x,y,radius,radius,ink,.4)
  if(move)for(let i=1;i<=4;i++){
    const u=progress-i*.13
    if(u<0)break
    light(p,X(u),G(u),24,9,ink,.27-.044*i)
  }

  // The stored directional art supplies material details inside the wake.
  const stamp=(size:number,opacity:number,px=x,py=y,dir=tangent,aspect=1)=>{
    if(size<2)return
    alpha(opacity)
    const art=attackFrame(id,heading(dir),min(7,Math.floor(fly*8)),move!==0,move)
    const r=round(size*width),h=round(r*aspect)
    p.drawImage(art,round(px)-r,round(py)-h,2*r,2*h)
    alpha(1)
  }
  // Sweep a tapered stream through earlier positions of the same arc.
  const wake=(from:number,to:number,spread:number,sway:number,w:number,tint:number,phase=0)=>{
    let bx=0,by=0
    const n=max(7,round(distance*abs(to-from)/5))
    for(let j=0;j<=n;j++){
      const f=j/n,u=blend(from,to,f)
      const offset=spread*(1-f)+sin(PI*f)*sway*sin(phase+u*7-fly*7)
      const a=X(u)+nx*offset,b=Y(u)+ny*offset
      if(j){
        const d=1+w*f
        streak(p,pal[tint],bx,by,a,b,d)
        if(w>=3)streak(p,pal[tint+2],bx,by,a,b,d*.45)
      }
      bx=a;by=b
    }
  }

  if(flame){
    // Fang closes from two sides, Pounce leaves three long claw traces and
    // Wildfire sends five widening, uneven tongues out from the same point.
    const count=move===2?5:move+2
    const open=sin(PI*progress)
    const reach=key===1&&e.caster?min(1,max(progress,
      ((source.x-sx)*ux+(source.y-sy)*uy+12)/max(1,distance))):progress
    for(let i=0;i<count;i++){
      const side=i-(count-1)/2
      const u=reach*(key===2?1-.081*abs(side):1)
      const start=max(0,u-(move===2?.64:move===0?.36:.48))
      const half=side*(move===2?14*progress:move===0?13*open:8)
      for(let layer=0;layer<3;layer++){
        let ax=0,ay=0
        for(let j=0;j<=12;j++){
          const f=j/12,d=blend(start,u,f)
          const swing=sin(f*PI)
          const v=half*f+(move===2?5:2.4)*sin(i*2.4+f*9-fly*15)*swing
            +side*(key===0?11:move===1?10:4)*swing
          const px=X(d)+nx*v,py=Y(d)+ny*v-(1-f)*open*5
          if(j){
            const plume=.84+.26*sin(i*3+j*.98-fly*21)
            const r=(move===2?10:move===0?4:6)*(1-layer*.42)*sqrt(swing)*plume
            alpha((.67+layer*.14)*(key===1?f*f:.6+.4*f))
            streak(p,pal[1+layer*2],ax,ay,px,py,1+r,j===12?1:1+r)
            if(j%2===0&&layer===1&&move!==1){
              const h=(8+6*cos(i+j*7.1-fly*12))*sqrt(swing)
              const ex=px-ux*h*.67+sin(j*3-fly*12)*3,ey=py-h-uy*.55*h
              streak(p,pal[2],px,py,ex,ey,5,1)
              streak(p,pal[4],px,py,blend(px,ex,.77)-1,blend(py,ey,.61),3,1)
            }
          }
          ax=px;ay=py
        }
      }
      light(p,X(u)+nx*half,Y(u)+ny*half,18,18,'#ff6320',.46)
    }
    alpha(1)
    if(key===0)stamp(12+9*fly,.89)
    if(key===1)stamp(17+6*end,.9,X(reach),Y(reach))
    if(key===2)stamp(16+14*fly,.64)
    for(let i=0;i<16+move*3;i++){
      const age=(i*.618+fly*1.1)%1,u=progress-age*.63
      if(u<0)continue
      const v=cos(i*17)*(7+age*7+move*4)
      const px=X(u)+nx*v,py=Y(u)+ny*v-age*age*28
      alpha(1-age)
      streak(p,pal[i%3+3],px,py,px-ux*3,py-uy*3-age*5,2,1)
    }
  }else if(id===1||key===16){
    const lash=key===3,bloom=key===4,quake=key===16
    const n=max(10,round(distance/5))
    const stems=lash?1:2
    for(let root=0;root<stems;root++){
      const side=root?1:-1
      let bx=sx,by=lash?sy-z0:sy
      const segments:number[]=[]
      for(let j=1;j<=Math.ceil(n*progress);j++){
        const d=min(progress,j/n)
        const wave=sin(d*PI)*(lash?15*sin(d*7-fly*9):side*8*sin(d*9+1.4*root))
        const v=quake?sin(j*41.51+root)*4+wave:wave
        const a=X(d)+nx*v,b=(lash?Y(d):G(d))+ny*v
        if(!lash)streak(p,'#1c17394a',bx+3,by+2,a+3,b+2,5)
        segments.push(a,b)
        streak(p,pal[0],bx,by,a,b,root?3:5)
        if((j+root)%3===0){
          const age=clip((fly-d*.60)*3),angleJ=j*1.41
          const m=cos(angleJ)*9,h=sin(angleJ)*7
          if(quake){
            streak(p,pal[0],a,b,a+m*1.4,b+h,2,1)
            streak(p,pal[4],a,b,a+m*.9,b+h*.65)
            if(!root)crystal(p,a,b,age*(10+6*cos(j*3)),m*.5,pal)
          }else{
            const lift=lash?1:age
            const px=a+m*lift,py=b+(h-9)*lift
            streak(p,pal[0],a,b,px,py,3,1)
            streak(p,pal[2],a,b-1,px,py-1,2,1)
            streak(p,pal[3],px,py,px+m*.6,py-5*lift,4,1)
            streak(p,pal[5],px-1,py,px+m*.6,py-5*lift,1)
          }
        }
        bx=a;by=b
      }
      bx=sx;by=lash?sy-z0:sy
      for(let j=0;j<segments.length;j+=2){
        const a=segments[j],b=segments[j+1]
        streak(p,pal[quake||lash||bloom?2:11],bx,by-1,a,b-1,root?1:3)
        if(!root)streak(p,pal[quake?5:lash||bloom?4:12],bx,by-2,a,b-2)
        if(!root&&j%10===4)light(p,a,b,11,8,pal[3],.28)
        bx=a;by=b
      }
      if(lash)stamp(22,.94,bx,by,angle)
    }
    if(!lash&&burst){
      light(p,tx,ty,33,12,shadow,.5)
      light(p,tx,ty,30,17,ink,.5)
      if(!quake)stamp(12+burst*23,.78,tx,ty-1,angle,.48)
      for(let i=0;i<7;i++){
        const a=i*TAU/7+angle
        const amount=clip(burst*1.8-(i%3)*.33)
        const r=(23-amount*5)*receiver
        const px=tx+cos(a)*r,py=ty+sin(a)*r*.44
        const h=amount*(12+10*sin(a*7.4)+9)
        if(quake){
          crystal(p,px,py,h,cos(a)*10,pal)
          continue
        }
        const bx=px+cos(a+1.3)*9,by=py-h*.55
        const cx=px-cos(a)*9,cy=py-h
        if(!amount)continue
        for(let j=0;j<3;j++){
          const tint=bloom?[0,2,4][j]:[0,11,12][j]
          streak(p,pal[tint],px,py-j,bx,by-j,6-j*2,4-j)
          streak(p,pal[tint],bx,by-j,cx,cy,4-j,1)
        }
        if(bloom){
          for(let petal=0;petal<5;petal++){
            const angle=petal*TAU/5+fly*.67+i
            const len=amount*(4+2*sin(i))
            const ex=cx+cos(angle)*len,ey=cy+sin(angle)*len
            streak(p,pal[7],cx,cy,ex,ey,2,4)
            streak(p,pal[8],cx,cy-1,ex,ey-1,2,3)
            rect(p,pal[9],ex,ey-2,2)
          }
          rect(p,pal[5],cx-1,cy-1,3,3)
        }else{
          streak(p,pal[1],bx,by,bx+6*cos(i)*amount,by-8*amount,5,1)
          streak(p,pal[4],bx-1,by,bx+6*cos(i)*amount,by-8*amount,2,1)
        }
      }
    }
  }else if(id===2){
    if(key===6){
      // A bead of water, transparent center, catching moving highlights.
      alpha(.78)
      wake(max(0,progress-.46),progress,0,3,4,1)
      stamp(27,.92)
      arc(p,x+2,y,13,t*8,2,pal[6])
    }else if(key===7){
      for(const side of [-1,1]){
        for(let j=0;j<3;j++){
          alpha(.48+j*.18)
          wake(max(0,progress-.51),progress,side*(15+6*j),7,3-j,2+j,side*1.8+j*.8)
        }
      }
      stamp(20+14*clip(fly*3),.92,x,y,tangent)
      if(progress>.40){
        const age=clip((progress-.4)*1.8)
        alpha(1-age)
        for(let i=0;i<4;i++)arc(p,X(.5),G(.5),7+26*age,i*PI*.5+age,.97,pal[i%2?4:6],2)
      }
    }else{
      // The leading wave flattens into an undertow, with bits of foam
      // tightening around the target's feet rather than covering its face.
      alpha(1-burst)
      wake(0,progress,0,7,5,1)
      const r=12+27*burst
      light(p,x,g,r*1.32,r*.59,pal[1],.6)
      stamp(r,1,x,g,angle,.48)
      for(let i=0;i<9;i++){
        const a=fly*8+i*2.39
        const rad=r*(.45+(i%4)*.21)
        const px=x+rad*cos(a),py=g+rad*.42*sin(a)
        const lift=sin(PI*((i*.39+fly)%1))*13
        arc(p,x,g,rad,a-.82,.92,pal[4+i%3],2)
        streak(p,pal[3],px,py,px-6*sin(a),py-lift,4,1)
        rect(p,pal[6],px-6*sin(a),py-lift,2)
      }
    }
    for(let i=0;i<16;i++){
      const age=(i*.382+fly*1.6)%1,d=progress-.44*age
      if(d<0)continue
      const shift=sin(i*13.9)*age*25
      const px=X(d)+nx*shift,py=blend(Y(d),G(d),age*age)+ny*shift-sin(age*PI)*(9+i%9)
      alpha(1-age*.77)
      rect(p,pal[2],px-1,py-1,3,4)
      rect(p,pal[5],px,py-1,2)
    }
  }else if(id===3){
    const dive=key===11,dart=key===9
    for(let k=0;k<(dart?2:5);k++){
      const side=k%2?-1:1
      const v=side*(dart?4:dive?17+k*2:23+k*2)
      alpha(.4+.12*(k%3))
      wake(max(0,progress-.71),progress,v,dart?3:11,2,7+k%3,k*1.8)
      if(!dart){
        const r=progress*(13+k*4)
        const a=tangent+side*(.4+fly*.84)
        arc(p,x,y+5,r,a,1.35,pal[4+k%3],1)
      }
    }
    if(dart)stamp(25,.96)
    else if(!dive)stamp(26+9*fly,.83)
    else{
      // Slipstreams originate at the real owl and meet ahead of its beak.
      const ax=blend(source.x,tx,fly**3),ay=blend(source.y-z0,ty-z1,fly**3)
      alpha(.84)
      for(let i=-1;i<=1;i+=2){
        const bx=source.x+nx*19*i*scale,by=source.y-z0+ny*19*i*scale
        streak(p,pal[7],bx,by,ax,ay,1,4)
        streak(p,pal[6],bx,by,ax,ay,1,2)
        light(p,bx,by,15,12,pal[7],.46)
      }
      stamp(25,.4+.3*fly,ax,ay,angle)
    }
    // Loose leaves swept from the path.
    for(let i=0;i<10;i++){
      const f=fly-i*.083
      if(f<=0||f>.53)continue
      const d=(i%2?1:-1)*(8+34*f)
      const px=X(i*.083)+d*nx,py=G(i*.083)+d*ny*.45
      const z=sin(f*5.9)*(7+i%4*3)
      light(p,px,py,6,2,shadow,.47)
      streak(p,i%2?'#9ac947':'#edb746',px,py-z,px+cos(i+f*10)*6,py-z+sin(i+f*10)*6,3,1)
      rect(p,'#fff6b8',px,py-z-1,2)
    }
  }else if(id===4){
    const drain=key===13,mist=key===14
    for(let k=-1;k<=1;k++){
      alpha(k===0?.85:.58)
      wake(drain?0:max(0,progress-.62),progress,k*5,k*(mist?15:9),k===0?3:1,k===0?2:4,k*.9)
    }
    if(drain){
      // Bright knots flow back toward the caster along the siphon.
      for(let i=0;i<5;i++){
        const d=(i*.20+2-fly*1.9)%1
        if(d>progress)continue
        const v=9*sin(PI*d)*sin(.9+d*7-fly*7)
        const a=X(d)+nx*v,b=Y(d)+ny*v
        light(p,a,b,13,13,pal[3],.65)
        glint(p,a,b,2,pal[5])
      }
      light(p,sx,sy-z0,22,22,pal[3],.58*progress)
    }else{
      stamp(mist?18+fly*12:22,.85)
    }
    for(let i=0;i<(mist?32:14);i++){
      const age=(i*.618+fly*.9)%1,u=progress-age*.35
      if(u<0)continue
      const a=i*2.39+fly*2.9,r=(mist?33:15)*age
      const px=X(u)+cos(a)*r,py=Y(u)+sin(a)*r*.59-age*age*14
      alpha((1-age)*.86)
      if(mist&&i%3===1)light(p,px,py,16,12,pal[3],.53)
      if(i%4===0)glint(p,px,py,1,pal[5])
      else rect(p,pal[i%2?8:4],px,py,2,2)
    }
  }else if(id===6){
    // A forked return stroke. Noise changes in distinct beats, preserving
    // the same pair of endpoints and a continuous luminous white core.
    const spark=(ax:number,ay:number,bx:number,by:number,seed:number,hot:boolean)=>{
      const d=hypot(bx-ax,by-ay),n=max(3,round(d/8))
      const qx=(ay-by)/max(1,d),qy=(bx-ax)/max(1,d)
      const phase=seed+Math.floor(t*9)*7.2
      let px=ax,py=ay
      for(let j=1;j<=n;j++){
        const f=j/n,swing=sin(PI*f)*(sin(j*3.85+phase)*7+cos(j*7.1-phase)*4)
        const ex=blend(ax,bx,f)+qx*swing,ey=blend(ay,by,f)+qy*swing
        streak(p,pal[hot?3:7],px,py,ex,ey,hot?4:2)
        streak(p,pal[hot?6:9],px,py,ex,ey,hot?2:1)
        if(hot&&j%3===2){
          const branch=13*sin(phase+j*4.87)
          streak(p,pal[8],ex,ey,ex+branch*qx,ey+branch*qy,2,1)
          streak(p,pal[9],ex+branch*qx,ey+branch*qy,ex+branch*1.6*qx+3,ey+branch*1.6*qy-5)
        }
        px=ex;py=ey
      }
    }
    const dash=move===1,storm=move===2&&!hop
    if(storm){
      alpha(.63)
      wake(max(0,progress-.46),progress,0,8,3,7)
      // An upward leader from the antlers forms the crown before its
      // return stroke descends. Both tracks stay attached to moving units.
      const rise=clip(fly/.42),bolt=clip((fly-.42)/.55)
      const ax=tx-ux*14,ay=ty-85*receiver
      const peakX=blend(sx,ax,rise),peakY=blend(sy-z0,ay,rise)-12*sin(rise*PI)
      alpha(.72-.61*bolt)
      spark(sx,sy-z0,peakX,peakY,1,false)
      alpha(1-end*.83)
      light(p,peakX,peakY,22,18,pal[8],.68)
      glint(p,peakX,peakY,3,pal[5])
      for(const side of [-1,1]){
        const endX=peakX+side*15*rise
        streak(p,pal[8],peakX,peakY,endX,peakY-4,2,1)
        streak(p,pal[5],endX,peakY-4,endX+side*4,peakY-11)
      }
      if(bolt>0){
        alpha(clip(bolt*4))
        spark(ax,ay,blend(ax,tx,bolt),blend(ay,ty-z1,bolt),4,true)
        light(p,tx,ty,43,16,pal[8],bolt*.87)
        light(p,tx,ty-z1,33,33,pal[4],bolt*.65)
      }
      stamp(12+burst*23,.93,x,y,tangent)
    }else{
      const k=dash&&e.caster?max(progress,clip(((source.x-sx)*ux+(source.y-sy)*uy+12)/max(1,distance))):progress
      const ax=X(k),ay=Y(k)
      if(dash||hop){
        for(const side of [-1,1]){
          const lateral=side*12*scale
          spark(sx+nx*lateral,sy-z0+ny*lateral,ax,ay,side,false)
        }
      }
      spark(sx,sy-z0,ax,ay,3,true)
      if(!hop)stamp(dash?25:20+7*progress,.92,ax,ay,angle)
      light(p,ax,ay,19,19,pal[8],.34)
    }
    for(let i=0;i<14;i++){
      const a=i*2.4,r=(9+i%4*4)*fly
      const u=x+r*cos(a),v=y+r*sin(a)
      streak(p,pal[i%3===0?8:5],u-ux*5,v-uy*5,u,v,1,2)
    }
  }else if(id===7){
    const clamp=move===1,bastion=move===2
    const open=sin(PI*progress)
    // The wake spreads away from the caster for Chop. The double claw
    // flares out along the sides of the target and pulls spray back inward.
    for(const side of [-1,1]){
      const spread=side*((clamp?19:8)*open+4)
      alpha(.77)
      wake(clamp?0:max(0,progress-.48),progress,spread,side*11,5,2,side+fly)
      wake(clamp?0:max(0,progress-.59),progress,spread*1.36,side*15,1,5,side+fly)
      if(clamp){
        const edge=spread*(1-end)
        const d=max(0,progress-.34)
        const bx=X(d)+nx*edge,by=Y(d)+ny*edge
        streak(p,pal[7],bx,by,x+nx*edge,y+ny*edge,2,6)
        streak(p,pal[9],bx,by-1,x+nx*edge,y+ny*edge-2,1,3)
      }
    }
    stamp((bastion?24:19)+8*progress,.95)
    if(bastion){
      // Fans grow along a moving elliptical reef rooted at the shell.
      const r=scale*(18+22*fly)
      light(p,source.x,source.y,r*1.3,r*.61,pal[4],.52)
      for(let j=0;j<10;j++){
        const a=angle+j*TAU/10
        const reach=r*(1+.07*sin(j*9)),age=clip(1.7*fly-j%3*.22)
        const ax=source.x+cos(a)*reach,ay=source.y+.43*sin(a)*reach
        const h=age*(11+7*cos(j*4.8))*scale
        alpha(.76)
        arc(p,source.x,source.y,r,a,.51,pal[j%2?4:6],2)
        if(h<1)continue
        const lean=h*cos(a)*.56,stem=ax+lean*.42
        alpha(.96)
        for(let l=0;l<=2;l++){
          const tint=pal[7+l]
          streak(p,tint,ax,ay-l,stem,ay-h*.62-l,6-l*2,4-l)
          for(const s of [-1,1]){
            const ex=ax+lean+s*h*.24,ey=ay-h*(s<0?.91:1.19)
            streak(p,tint,stem,ay-h*.62-l,ex,ey-l,5-l*2,3-l)
            if(l===2)rect(p,pal[10],ex,ey-2,2,2)
          }
        }
      }
    }
    for(let j=0;j<15;j++){
      const age=(j*.618+fly*1.59)%1,d=progress-age*.46
      if(d<0)continue
      const shift=sin(j*12.89)*(9+age*18)
      const px=X(d)+nx*shift,py=blend(Y(d),G(d),age)+ny*shift-sin(PI*age)*(12+j%9)
      alpha(1-age*.74)
      streak(p,pal[3],px,py,px-ux*3,py-uy*3-3,3,1)
      rect(p,pal[6],px,py-1,2)
    }
  }else if(id===8){
    const choir=move===2,comet=move===1
    // Indigo, turquoise and gold feather strands uncurl in counterphase.
    const span=choir?.28:comet?.73:.45
    for(let j=-move-1;j<=move+1;j++){
      alpha(j===0?.81:.6)
      const start=max(0,progress-span+.04*abs(j))
      const tint=j===0?2:j%2===0?8:9
      wake(start,progress,j*(comet?9:5),j*(choir?6:8),j===0?5:1,tint,j*1.7)
      if(j&&comet){
        const px=X(start)+nx*j*9,py=Y(start)+ny*j*9
        glint(p,px,py,2,pal[j<0?8:10])
      }
    }
    if(choir){
      const rad=receiver*(27-11*progress)
      for(let j=0;j<6;j++){
        const a=t*3+j*TAU/6
        const px=tx+rad*cos(a),py=ty+.42*rad*sin(a)
        alpha(.28+.55*progress)
        arc(p,tx,ty,rad,a,.82,pal[j%2?10:8],2)
        glint(p,px,py,j%2?1:2,pal[8])
      }
      light(p,tx,ty,36,16,pal[3],.48*progress)
    }
    stamp(choir?22+12*end:comet?30:23,.97)
    for(let i=0;i<(move?18:8);i++){
      const age=(i*.382+fly*1.5)%1,d=progress-span*age
      if(d<0)continue
      const a=i*2.4+age*1.5,r=age*(14+move*7)
      const px=X(d)+r*cos(a),py=Y(d)+r*sin(a)
      alpha((1-age)*.92)
      if(i%3===0)glint(p,px,py,2,pal[i%2?10:8])
      else rect(p,pal[i%2?5:8],px,py,2,2)
    }
  }else if(id===9){
    for(const s of [-1,1]){
      wake(max(0,progress-.55),progress,s*12,s*4,3,move===2?7:3)
      if(move===2)arc(p,tx,ty,33*fly,s*PI+fly,2.4,pal[8],2)
    }
    stamp((move===2?32:22)+9*burst,.96,x,y,tangent,move===2?.52:1)
  }else if(id===10){
    for(let i=-1-move;i<=1+move;i++){
      const offset=sin(i*1.1+fly*7)*9
      wake(max(0,progress-.72),progress,i*6,offset,2,i%2?7:3,i*.72)
    }
    stamp(18+7*move,.98)
    if(move===1)arc(p,tx,ty,19*burst,fly*5,4,pal[8],2)
  }else if(id===11){
    // Leave a low, tapering streak of molten rock under the hooves.
    for(const s of [-1,1]){
      wake(max(0,progress-.52),progress,s*(move===1?13:7),s*3,3,2)
      if(move===2)for(let j=0;j<4;j++){
        const f=clip(progress*1.6-j*.22),u=clip(.2+j*.25)
        const r=s*(9+6*sin(8*u))
        crystal(p,X(u)+nx*r,G(u)+ny*r,18*sin(PI*f*.85),s*4,pal)
      }
    }
    stamp(25+move*4+8*burst,.96,x,y,tangent,move===2?.57:1)
  }else if(id===12){
    for(const s of [-1,1]){
      wake(max(0,progress-.71),progress,s*(move===1?28:10),s*9,4,move===2?7:3,s*1.57)
      if(move===2)arc(p,tx,ty,33*burst,s*PI+fly*3,2.7,pal[4],2)
    }
    stamp(19+move*5+10*burst,.98)
  }else if(id===13){
    // Opposing helical filaments converge at the head of the dart.
    for(const s of [-1,1]){
      wake(max(0,progress-.65),progress,s*3,s*(move?13:7),3,s===1?7:2,fly*15)
      if(move===1)arc(p,tx,ty-6,21*burst,s*PI+fly*5,2.9,pal[4],2)
      if(move===2)crystal(p,tx+s*14,ty,23*burst,s*8,pal)
    }
    stamp(22+move*6+5*burst,.96,x,y,tangent,move===1?.55:1)
  }else if(id===14){
    for(const s of [-1,1]){
      wake(max(0,progress-.52),progress,s*9,s*7,4,3)
      if(move)arc(p,tx,ty,(24+9*move)*burst,s*PI+fly*3,2.8,pal[4],2)
    }
    stamp(23+move*6,.96)
    if(move===1)for(let i=0;i<11;i++){
      const f=(i*.39+fly)%1,u=progress-f*.5
      if(u<0)continue
      const r=2+5*f
      alpha(.6*(1-f))
      rect(p,pal[5],X(u)+sin(i*7)*11-r,G(u)-r-f*29,2*r,2*r)
    }
  }else if(id===15){
    for(let i=-1;i<=1;i++){
      const arc=move===2?16:9
      wake(max(0,progress-.45),progress,arc*i,5*i,3,i===0?7:3,i*.7)
    }
    stamp(25+move*4,.97)
    if(move===1)for(let j=0;j<7;j++){
      const f=progress-j*.09
      if(f<=0)continue
      const u=X(f)+sin(4*j)*6,v=G(f)-sin(j*.51)*6
      rect(p,pal[7],u,v,3,3);rect(p,pal[4],u,v,2,1)
    }
  }else if(id===16){
    for(const s of [-1,1]){
      const r=move===2?11:move===1?8:4
      wake(move===2?0:max(0,progress-.55),progress,s*r,s*2,4,move===2?2:7)
      if(move===2)wake(0,progress,s*r*.55,s*4,2,5,fly*8)
    }
    stamp(hop?24:21+move*6,.99)
  }else if(id===17){
    for(const s of [-1,1]){
      wake(max(0,progress-.78),progress,s*12,s*(9+move*6),3,s===1?7:2,t*9)
      if(move)arc(p,tx,ty-11,23*burst,t*7+s*1.57,2.4,pal[4])
    }
    stamp(21+move*7,.98)
  }else if(id===18){
    wake(max(0,progress-.52),progress,6,-6,5,7)
    for(const s of [-1,1]){
      wake(max(0,progress-.6),progress,s*12,s*7,3,3)
      if(move===1)for(let i=0;i<5;i++){
        const d=.16+i*.18,r=sin(PI*clip((progress-d)*3))
        if(r>0)crystal(p,X(d)+s*8,G(d),14*r,s*5,pal)
      }
    }
    stamp(23+move*4,.97,x,y,tangent,move===1?.59:1)
  }else if(id===19){
    for(let i=0;i<3;i++){
      const d=progress-i*.19
      if(d<0)continue
      const r=6+i*4+4*sin(PI*d)
      arc(p,X(d),Y(d),r,t*5,TAU-.1,pal[i%2?8:5])
      glint(p,X(d)+cos(t*6)*r,Y(d)+sin(t*6)*r*.45,3,pal[6])
    }
    stamp(move===2?33:24,.99)
  }else if(id===20){
    for(const s of [-1,1]){
      let ax=x,ay=y
      for(let j=1;j<=7;j++){
        const d=max(0,progress-j*.087),z=s*(6+move*3+5*sin(j*9+fly*22))
        const b=X(d)+nx*z,c=Y(d)+ny*z
        streak(p,pal[7],ax,ay,b,c,3);streak(p,pal[5],ax,ay,b,c,1)
        ax=b;ay=c
      }
      if(move===2)arc(p,tx,ty,33*(1-burst),s*1.57+t*5,2.7,pal[8],2)
    }
    stamp(19+move*5,.99)
  }else if(id===21){
    for(const s of [-1,1]){
      wake(max(0,progress-.6),progress,s*(8+move*4),s*4,4,2)
      if(move)crystal(p,tx+s*14,ty+3,18*burst,s*6,pal)
    }
    stamp(21+move*6,.98)
  }else{
    const guard=key===17
    if(guard){
      for(let i=-2;i<=2;i++){
        alpha(.64)
        wake(max(0,progress-.47),progress,10*i,i*6,2,3)
      }
      stamp(27+7*fly,.98)
    }else{
      alpha(.65)
      wake(0,progress,0,3,5,7)
      stamp(31,.96)
    }
    for(let i=0;i<11;i++){
      const age=(i*.47+fly*1.31)%1,d=progress-.61*age
      if(d<0)continue
      const v=sin(i*5)*13*age
      const px=X(d)+nx*v,py=G(d)+ny*v*.5
      const h=height(d)*(1-age*age)+sin(age*PI)*7
      light(p,px,py,5,2,shadow,.53)
      alpha(1-age*.6)
      rect(p,pal[0],px-2,py-h,4,4)
      rect(p,pal[guard?2:8],px-2,py-h,3,3)
      rect(p,pal[guard?4:9],px-1,py-h,2)
    }
  }
  alpha(1)
  if(air&&key!==8){
    light(p,x,y,12+end*11,12+end*11,pal[4],id===6?.21+end*.22:.49+end*.36)
    if(end>.15)glint(p,x,y,round(4*end),pal[6])
  }
  p.restore()
}
