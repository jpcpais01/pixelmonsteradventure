import {cos,sin,glow,rect,round,type Ctx} from './pixels'

export const dropTime=.72,riftLife=1.17
const tau=2*Math.PI
const slant=(id:number)=>(id%2?1:-1)*.16
export const riftHeight=78
// Match the sprite reveal plane to the angle of the tear. Light the
// emerging silhouette at the cut, then peel the light off before landing.
export function breach(p:Ctx,id:number,x:number,foot:number,scale:number,lift:number,front:boolean){
  p.translate(x,foot-riftHeight*scale)
  p.rotate(slant(id))
  p.scale(scale,scale)
  if(front){
    p.scale(1,.31)
    glow(0,0,29,p,'#83ffff',.93*ease((lift-17)/24))
  }else{
    p.beginPath()
    p.rect(-90,0,180,125)
    p.clip()
    p.scale(1/scale,1/scale)
    p.rotate(-slant(id))
    p.translate(-x,riftHeight*scale-foot)
  }
}
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
function ease(t:number){t=clamp(t);return t*t*(3-2*t)}
type Site={x:number,y:number,scale:number}

function star(p:Ctx,x:number,y:number,r:number,c:string){
  rect(p,c,x-r,y,r*2+1);rect(p,c,x,y-r,1,2*r+1)
  if(r>2)rect(p,'#ffffe4',x-1,y-1,3,3)
}
function arc(p:Ctx,r:number,s:number,a:number,length:number,c:string,width:number){
  p.beginPath()
  p.ellipse(0,0,r,r*s,0,a,a+length)
  p.strokeStyle=c;p.lineWidth=width;p.stroke()
}
function splinter(p:Ctx,x:number,y:number,a:number,r:number,c:string){
  const u=cos(a)*r,v=sin(a)*r
  p.fillStyle=c
  p.beginPath();p.moveTo(x-u*.6,y-v*.6)
  p.lineTo(x-v*.35,y+u*.35);p.lineTo(x+u,y+v)
  p.lineTo(x+v*.35,y-u*.35);p.fill()
  p.fillStyle='#fffee5'
  p.beginPath();p.moveTo(x-u*.6,y-v*.6);p.lineTo(x-v*.35,y+u*.35);p.lineTo(x+u,y+v);p.fill()
}

// A single engraved seal opens at the keeper's original footprint.
// It also introduces solo encounters where nobody needs to deploy.
export function overture(p:Ctx,q:Site,t:number,low:boolean){
  const k=t/.86,pulse=ease(k*6)*(1-ease((k-.22)/.78))
  p.save();p.translate(q.x,q.y);p.scale(q.scale,q.scale)
  p.globalAlpha=pulse
  const r=low?28:10+30*(1-(1-k)**4)
  glow(0,-8,r*1.6,p,'#30edf2',.47)
  arc(p,r,.6,0,tau,'#175179',2.4)
  arc(p,r,.6,0,tau,'#9bfff2',1.25)
  if(!low){
    for(let i=0;i<8;i++){
      const a=i*tau/8+k*.75
      arc(p,r+4,.6,a+.08,.62,'#ffecbd',1)
      splinter(p,cos(a)*(r+5),sin(a)*(r+5)*.6,a,i%2?3:6,'#ffb96a')
    }
    const wake=12+148*(1-(1-k)**2)
    p.globalAlpha=pulse*.46
    arc(p,wake,.65,0,tau,'#b3fffd',1.4)
    for(let i=0;i<24;i++){
      const a=i*tau/24
      arc(p,wake-4-i%3,.65,a,.08+i%4*.04,'#fefcca',1)
    }
  }
  p.restore()
}

// Site coordinates are the fixed landing patch, not a homing effect.
// Draw the rift, wake and landing shock beneath the descending body.
export function skyRift(p:Ctx,q:Site,t:number,id:number,color:string,low:boolean){
  if(t<=0||t>=riftLife)return
  const hit=clamp((t-dropTime)/(riftLife-dropTime))
  const open=ease(t/.18)*(1-ease((t-.47)/.24))
  const beam=ease((t-.13)/.16)*(1-ease((t-.41)/.36))
  p.save();p.translate(q.x,q.y);p.scale(q.scale,q.scale)
  const pulse=ease(t/.26)*(1-ease(hit))
  p.globalAlpha=pulse
  glow(0,-4,36,p,color,.33)
  arc(p,17+hit*21,.5,0,tau,'#a4fff7',1)
  if(low){p.restore();return}
  if(hit>0){
    p.globalAlpha=1-hit
    const radius=9+33*(2-hit)*hit
    arc(p,radius,.49,0,tau,'#fff5ce',2-hit)
    glow(0,-7,44,p,color,.83*(1-hit))
    for(let j=0;j<14;j++){
      const a=j*tau/14+id,r=radius*(.68+j%5*.1)
      const h=4*hit*(1-hit)*(7+j%4*4)
      splinter(p,cos(a)*r,sin(a)*r*.45-h,a+hit,3*(1-hit)+1,color)
    }
    p.restore();return
  }
  // Twin curtains of prismatic light fall from the torn edges.
  if(beam){
    const grad=p.createLinearGradient(-24,0,24,0)
    grad.addColorStop(0,'#4efbff00');grad.addColorStop(.21,'#54fffe94')
    grad.addColorStop(.48,color+'55');grad.addColorStop(.77,'#fffbe88e')
    grad.addColorStop(1,'#58edff00')
    p.globalAlpha=.74*beam;p.fillStyle=grad
    p.fillRect(-24,-78,48,75)
    for(let j=0;j<15;j++){
      const a=j*7.7+id,f=(j*.618+t*1.92)%1
      const x=cos(a)*19
      p.globalAlpha=beam*sin(f*Math.PI)
      rect(p,j%2?'#eeffff':color,x,-78+f*62,1,3+j%3*6)
    }
  }
  if(open){
    p.translate(0,-riftHeight);p.rotate(slant(id))
    const w=34*open,h=12*ease((t-.066)/.16)*(1-ease((t-.44)/.21))
    p.globalAlpha=open
    glow(0,0,48,p,'#45eaff',.6)
    // Two broken lips part along the same fault. A starfield is visible
    // inside the split and collapses back to a razor thin line.
    const fault=[0,-.8,1.3,-1.3,.3,-1,1.2,.3,-1,.6,-1,.7,0]
    const profile=[0,.18,.16,.58,.56,.97,1,.75,.81,.39,.45,.12,0]
    p.beginPath()
    for(const sign of [-1,1])for(let i=0;i<=12;i++){
      const j=sign<0?i:12-i
      p.lineTo((j/6-1)*w,sign*h*profile[sign<0?j:12-j]+fault[j])
    }
    p.closePath()
    p.lineJoin='round'
    p.lineWidth=6;p.strokeStyle='#5e34aa';p.stroke()
    p.lineWidth=4;p.strokeStyle='#36eefd';p.stroke()
    p.lineWidth=2;p.strokeStyle='#fffee6';p.stroke()
    const sky=p.createLinearGradient(0,-13,0,13)
    sky.addColorStop(0,'#35fff2');sky.addColorStop(.28,'#2558aa')
    sky.addColorStop(.53,'#14163d');sky.addColorStop(.75,'#5327a4');sky.addColorStop(1,color)
    p.fillStyle=sky;p.fill()
    p.save();p.clip()
    for(let i=0;i<32;i++){
      const u=((i*.618+t*.33)%1-.5)*53
      star(p,u,sin(i*47)*8,i%9?0:1,i%3?'#dafeff':color)
    }
    p.restore()
    for(const sign of [-1,1]){
      const x=sign*w
      star(p,x,0,4,'#fff6b8')
      glow(x,0,10,p,color,.87)
      for(let j=0;j<5;j++){
        const a=t*3+j*2.35+id
        splinter(p,cos(a)*(w+5),sign*(h+6+sin(a)*4),a,1.8+j%3,color)
      }
    }
  }
  p.restore()
}

export function falling(t:number,low:boolean){
  const progress=clamp((t-.22)/(dropTime-.22))
  const fall=progress*progress*(1.55-.55*progress)
  // The head clears the opening last. Recover a few pixels after contact.
  const recoil=clamp((t-dropTime)/.17)
  const lift=low?0:riftHeight*(1-fall)+3.5*sin(Math.PI*recoil)
  return {lift,alpha:ease((t-.22)/.22),contact:low?1:fall*fall}
}
