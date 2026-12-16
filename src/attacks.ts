import {canvas,rect,line,glow,round,sin,cos,type Ctx} from './pixels'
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
  const img=id<6?paintAttack(id,turn,frame,move):spellFrame(id,turn,frame,special)
  if(frames.size>=320)frames.delete(frames.keys().next().value!)
  frames.set(key,img)
  return img
}

function spellFrame(id:number,turn:number,frame:number,special:boolean){
  const p=canvas(72,72),pal=spellColors[id-6],theta=turn*stepAngle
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
    if(id===7){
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

function spell(p:Ctx,e:Effect){
  const a=e.age/e.life,u=e.target.x-e.source.x,v=e.target.y-e.source.y
  const id=e.kind==='link'?7:e.kind==='bolt'?6:e.id
  const turn=heading(Math.atan2(v,u)),pal=spellColors[id-6]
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

const {min,max,PI,hypot,atan2}=Math
const TAU=2*PI
const clip=(n:number)=>min(1,max(0,n))
const lift=[5,18,4,0,15,0,21,10,0,5,0,53,8,7,17,5,0,9]
const ground=[false,false,false,false,false,true,false,false,true,false,false,false,false,false,false,false,true,false]
function glint(p:Ctx,x:number,y:number,n:number,pal:string[]){
  rect(p,pal[4],x-n,y,2*n+1)
  rect(p,pal[4],x,y-n,1,2*n+1)
  rect(p,pal[6],x,y)
}

/** Three short rotating strokes describe a circle on the ground, leaving
 * most of the terrain, target and damage labels free to read. */
function circle(p:Ctx,x:number,y:number,r:number,a:number,pal:string[]){
  for(let k=0;k<3;k++){
    const u=a+k*TAU/3
    for(let i=0;i<18;i++){
      const angle=u+i*.076
      const px=x+r*cos(angle),py=y+r*sin(angle)*.42
      rect(p,pal[1],px,py,2,2)
      rect(p,pal[i>13?6:4],px,py-1,2)
      if(i===17)glint(p,px,py-1,2,pal)
    }
  }
}

function tether(p:Ctx,x:number,y:number,u:number,v:number,t:number,pal:string[],drain:boolean){
  const n=24
  // The flow on Dream Drain is reversed, back from the target.
  for(let side=0;side<=(drain?1:0);side++){
    let bx=x,by=y
    const angle=atan2(v-y,u-x)
    for(let i=1;i<=n;i++){
      const k=i/n,d=sin(k*PI)*(drain?8:13)*sin(k*7+(drain?10:-7)*t+side*PI)
      const px=x+(u-x)*k-sin(angle)*d,py=y+(v-y)*k+cos(angle)*d
      line(p,pal[drain?2:0],bx-1,by-1,px-1,py-1,drain?3:4)
      line(p,pal[drain?4:3],bx,by,px,py,drain?1:2)
      if(drain){
        if((i+round(t*46))%8===0)glint(p,px,py,2,pal)
      }else if(i%4===0){
        const s=i%8===0?1:-1
        line(p,pal[1],px,py,px-4,py+s*6,2)
        line(p,pal[4],px,py,px-4,py+s*6)
      }
      bx=px;by=py
    }
  }
}

export function projectile(p:Ctx,e:Effect){
  if(e.kind==='bolt'||e.kind==='link')return spell(p,e)
  const id=e.id,pal=inks[id],move=e.move??(e.special?1:0)
  const key=id*3+move,area=ground[key],t=clip(e.age/e.life)
  const sx=e.source.x,sy=e.source.y,tx=e.target.x,ty=e.target.y
  const dx=tx-sx,dy=ty-sy,angle=atan2(dy,dx)
  // A ricochet released by Skip Tide has no second caster wind-up.
  // Pounce and Dive follow the corresponding fighter's launch cue.
  const rebound=key===7&&e.life<.35
  const charge=rebound?.01:key===1?.32:key===11?.43:move===0?.19:move===1?.26:.3
  const c=clip(t/charge),fly=clip((t-charge)/(1-charge)),end=clip((t-.8)/.2)
  const ox=sx+cos(angle)*10,oy=sy-19+sin(angle)*10
  p.save()
  const opacity=p.globalAlpha

  // Collapse a circle of motes onto the caster's point of release.
  if(t<charge+.15&&!rebound){
    p.globalAlpha=opacity*clip((charge+.15-t)/.15)
    const n=4+3*move
    for(let i=0;i<n;i++){
      const turn=TAU*i/n+c*1.35,r=3+(1-c)*(16+3*sin(i*7)+move*4)
      const x=ox+cos(turn)*r,y=oy+sin(turn)*r
      line(p,pal[3],x,y,x+cos(turn)*3,y+sin(turn)*3,2)
      rect(p,pal[6],x,y,1,2)
    }
    glow(ox,oy,10+c*12,p,pal[3],.3+.3*c)
    glint(p,ox,oy,round(1+c*4),pal)
  }
  if(move>0&&!rebound){
    p.globalAlpha=opacity*clip(t*10)*.75
    if(area||key===14)circle(p,tx,ty,36-11*c+end*11,t*4,pal)
    else if(fly<.6){
      p.globalAlpha*=clip((.6-fly)*4)
      circle(p,sx,sy,19+7*c,t*3,pal)
      if(key===17){
        // Guard crest. A hexagon facets into slivers as the gems fire.
        const rad=10+12*c
        for(let i=0;i<6;i++){
          const a=i*PI/3+PI*.5,b=a+PI/3
          const x=sx+rad*cos(a),y=sy-17+rad*sin(a)
          line(p,pal[3],x,y,sx+rad*cos(b),sy-17+rad*sin(b),2)
          glint(p,x,y,2,pal)
        }
      }
      if(key===2){
        for(const s of [-1,1]){
          const a=angle+s*.46
          for(let i=0;i<4;i++){
            const r=(i+1)*9+c*7
            rect(p,pal[4],ox+r*cos(a),oy+r*sin(a),2,2)
          }
        }
      }
    }
  }
  p.globalAlpha=opacity
  if(!fly){p.restore();return}

  const progress=area||key===13?clip(fly*1.45):key===11?fly**1.13:fly
  const z=area?5:18
  const x0=area?sx:ox,y0=area?sy-3:oy
  const wave=(a:number)=>key===7?sin(a*TAU)*11:0
  const X=(a:number)=>x0+(tx-x0)*a
  const Y=(a:number)=>y0+(ty-z-y0)*a-sin(a*PI)*lift[key]+wave(a)
  const x=round(X(progress)),y=round(Y(progress))
  const tangent=atan2(y-Y(progress-.08),x-X(progress-.08))
  const turn=heading(!area&&key!==13&&key!==3?tangent:angle)
  const power=clip(fly*5)
  if(key===3||key===13){
    tether(p,ox,oy,x,y,fly,pal,key===13)
  }else if(key===16||key===5){
    // Cracking ground, or twisting roots creeping to the snare site.
    const n=round(hypot(dx,dy)/9)
    let bx=x0,by=y0
    for(let i=1;i<=n*progress;i++){
      const px=X(i/n)+cos(i*13.4)*4,py=Y(i/n)+sin(i*17.9)*4
      line(p,pal[0],bx-2,by-2,px-2,py-2,4)
      line(p,pal[key===16?4:11],bx,by,px,py,2)
      line(p,pal[key===16?6:4],px,py,px+5,py-5)
      bx=px;by=py
    }
  }else{
    // Each particle samples an earlier point of the same trajectory, so
    // the trail bends with bouncing waves and Gale's airborne dive.
    const n=move===0?7:13,flame=key===2
    for(let i=n;i>=1;i--){
      const k=i/n,u=progress-k*.35
      if(u<=0)continue
      const spread=flame?progress*40:10
      const h=spread*sin(i*9.1)*(flame?1:k)
      const a=X(u)-sin(angle)*h,b=Y(u)+cos(angle)*h
      p.globalAlpha=opacity*(1-k*.79)
      line(p,pal[i%3===0?5:3],a,b,a+X(u-.06)-X(u),b+Y(u-.06)-Y(u),i%3===0?1:2)
      if(i%4===2)glint(p,a,b,1,pal)
    }
  }
  p.globalAlpha=opacity
  const growth=(key===2||area||key===14)?.56+.65*fly:.75+.25*power
  const radius=round(36*growth)
  const frame=attackFrame(id,turn,min(7,Math.floor(fly*8)),move!==0,move)
  glow(x,y,21+move*7+power*6,p,pal[3],.41+end*.13)
  p.imageSmoothingEnabled=false
  p.globalAlpha=opacity*(.55+power*.45-end*.24)
  p.drawImage(frame,x-radius,y-radius,radius*2,radius*2)
  if(end>0){
    // Flare at contact, leaving the center open for the damage reaction.
    p.globalAlpha=opacity*end
    if(key===8||key===14||key===16)circle(p,x,y,19+21*end,angle+end,pal)
    for(let k=0;k<6+move*3;k++){
      const d=k*2.4+angle,r=8+(9+3*move)*end
      const u=cos(d),v=sin(d)*(area?.54:1)
      const len=(3+end*(4+4*sin(k*7)))
      line(p,pal[3],x+u*r,y+v*r,x+u*(r+len),y+v*(r+len),2)
      line(p,pal[6],x+u*r,y+v*r,x+u*(r+len*.6),y+v*(r+len))
      if(k%3===0)glint(p,x+u*(r+len),y+v*(r+len),2,pal)
    }
  }
  p.restore()
}
