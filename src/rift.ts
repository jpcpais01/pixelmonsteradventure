import {cs,sn,floor,type Lens} from './depth'
import type {Point} from './world'
import {cos,sin,glow,rect,type Ctx} from './pixels'

export const dropTime=.72,riftLife=1.17
const tau=2*Math.PI
const height=99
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

// The mouth, the falling actor and the landing all use the same local
// coordinate system. u runs across the opening, v runs towards the camera,
// z is measured above the landing point, independent of the slope below it.
const segments=24
const circle=Array.from({length:segments},(_,i)=>{
  const a=tau*i/segments
  return {u:cos(a),v:sin(a),notch:1+.048*sin(7*a)+.035*cos(11*a)}
})
function face(p:Ctx,color:string|CanvasGradient,a:Point,b:Point,c:Point,d?:Point){
  p.fillStyle=color;p.beginPath();p.moveTo(a.x,a.y)
  p.lineTo(b.x,b.y);p.lineTo(c.x,c.y)
  if(d)p.lineTo(d.x,d.y)
  p.closePath();p.fill()
}
function trace(p:Ctx,path:Point[],color:string,width:number,closed=false){
  p.beginPath()
  for(const a of path)p.lineTo(a.x,a.y)
  if(closed)p.closePath()
  p.strokeStyle=color;p.lineWidth=width;p.stroke()
}
const ice=['#6edefc','#3688ce','#38297c','#9efaf9','#5095d7','#5762c2']
export class Rift{
  private z:number
  private open:number
  private center:Site
  private rim:Site[]=[]
  private width:number
  private depth:number
  private bank:number
  private turn:number
  constructor(private site:Point,readonly t:number,private id:number,private color:string,
    private low:boolean,private lens:Lens|undefined,private ox:number,private oy:number,arena=false){
    this.z=arena?0:floor(site.x,site.y)
    this.open=ease(t/.18)*(1-ease((t-.47)/.21))
    this.width=32*this.open
    this.depth=21*ease((t-.045)/.17)*(1-ease((t-.45)/.18))
    this.bank=(id%2?1:-1)*.19+.07*sin(id+t*7)
    this.turn=id*2.39+t*4
    this.center=this.point(0,0,height)
    if(!low&&this.open>0)this.rim=this.ring(1,0)
  }
  private point(u:number,v:number,z:number){
    if(!this.lens)return {x:this.site.x+u,y:this.site.y+.68*v-z*.72,scale:1}
    const q=this.lens.project(this.site.x+cs*u+sn*v,this.site.y-sn*u+cs*v,this.z+z)
    q.x+=this.ox;q.y+=this.oy
    return q
  }
  private pointOnMouth(u:number,v:number,dz:number){
    return this.point(u,v,height+dz+this.bank*u+.23*v)
  }
  private ring(radius:number,dz:number){
    return circle.map(({u,v,notch})=>this.pointOnMouth(this.width*u*radius*notch,this.depth*v*radius*notch,dz))
  }
  // Draw a faceted throat. The inner loops are successively farther
  // through the opening, and shift against the rim as the camera tilts.
  private throat(p:Ctx){
    const c=this.center,s=c.scale,k=this.open
    p.globalAlpha=k
    glow(c.x,c.y,49*s,p,'#3873ff',.46)
    const outer=this.ring(1.09,2*k),ledge=this.ring(1.03,-5*k)
    const inner=this.ring(.85,-3*k),well=this.ring(.57,-6*k)
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments
      face(p,ice[(i+2)%6],outer[i],outer[j],ledge[j],ledge[i])
    }
    // A continuous dark base avoids hairline gaps between bright facets.
    p.beginPath()
    for(const a of this.rim)p.lineTo(a.x,a.y)
    p.closePath();p.fillStyle='#12153b';p.fill()
    p.save();p.clip()
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments
      const light=sin(i*tau/segments*3+this.turn*2)
      face(p,light>.55?'#58d4f1':light<-.5?'#45449f':'#3274ca',this.rim[i],this.rim[j],inner[j],inner[i])
      face(p,i%4?'#302467':'#423590',inner[i],inner[j],well[j],well[i])
    }
    // Light spilling along the far wall, with a much darker central void.
    const bottom=this.pointOnMouth(0,0,-8*k)
    glow(bottom.x,bottom.y,13*s,p,'#5536bf',.86)
    // Helical bands descend into the core at different depths.
    for(let j=0;j<3;j++){
      const band:Site[]=[]
      for(let i=0;i<=12;i++){
        const a=this.turn*1.65+j*tau/3+i*.315,r=.06+i*.066
        band.push(this.pointOnMouth(cos(a)*r*this.width,sin(a)*r*this.depth,-8*k*(1-r)))
      }
      trace(p,band,j===0?this.color+'40':'#4284ff60',s*3.4)
      trace(p,band,j===0?this.color:'#77aeff',s*(j===0?1.2:.68))
    }
    for(let j=0;j<14;j++){
      const a=j*2.4+this.turn,r=.18+(j*.237)%.63
      const v=this.pointOnMouth(this.width*cos(a)*r,this.depth*sin(a)*r,-2)
      star(p,v.x,v.y,j%6?0:1,'#e5ffff')
    }
    p.restore()
    trace(p,this.rim,'#58eaff',3.3*s,true)
    trace(p,this.rim,'#f1ffff',1.25*s,true)
    for(let j=0;j<2;j++){
      const a=this.pointOnMouth((j?1:-1)*this.width,0,0)
      glow(a.x,a.y,14*s,p,'#66f8ff',.84)
      star(p,a.x,a.y,3*s,'#fffedb')
    }
  }
  private fragments(p:Ctx,front:boolean){
    // Orbiting crystal chips rotate about their own axes. Split the orbit
    // at the creature so the near chips actually pass over its silhouette.
    for(let j=0;j<12;j++){
      const a=this.turn+j*tau/12
      if((sin(a)>0)!==front)continue
      const tilt=a*2.7+j
      const u=cos(a)*(this.width+6+j%3*2),v=sin(a)*(this.depth+6)
      const z=5*sin(tilt)-j%4*3,r=(j%3===0?5:3)*this.open
      const dx=r*cos(tilt),dz=r*sin(tilt)
      const b=this.pointOnMouth(u+dx,v,z+dz)
      const d=this.pointOnMouth(u-dx,v,z-dz)
      const l=this.pointOnMouth(u-dz*.53,v-1,z+dx*.53)
      const h=this.pointOnMouth(u+dz*.46,v+1,z-dx*.46)
      face(p,j%3?'#5475bf':this.color,b,l,d)
      face(p,cos(tilt)>.2?'#fffbd9':'#98fafd',d,h,b)
    }
  }
  ground(p:Ctx){
    if(this.t<=0||this.t>=riftLife)return
    const hit=clamp((this.t-dropTime)/(riftLife-dropTime))
    const q=this.point(0,0,0),s=q.scale
    p.save()
    p.globalAlpha=ease(this.t/.24)*(1-ease(hit))
    glow(q.x,q.y,(hit?44:32)*s,p,this.color,hit?.83:.39)
    const radius=hit?9+33*(2-hit)*hit:9+(6+3*sin(this.t*6))*(1-ease((this.t-.57)/.15))
    const wave=circle.map(({u,v})=>this.point(radius*u,radius*v,0))
    trace(p,wave,hit?'#fff4c6':'#a4fff7',s*(hit?2-hit:1),true)
    if(hit&&!this.low)for(let j=0;j<14;j++){
      const a=j*tau/14+this.id,r=radius*(.68+j%5*.1)
      const v=this.point(cos(a)*r,sin(a)*r,4*hit*(1-hit)*(7+j%4*4))
      splinter(p,v.x,v.y,a+hit,s*(4-3*hit),this.color)
    }
    p.restore()
  }
  get active(){return this.rim.length>0}
  behind(p:Ctx){
    p.save()
    p.globalAlpha=this.open
    this.fragments(p,false)
    const beam=ease((this.t-.1)/.18)*(1-ease((this.t-.38)/.3))
    // Translucent, twisting facets draw the eye from the tilted mouth
    // to the impact point. Each facet narrows as it loses energy.
    if(beam>0){
      p.save()
      p.globalCompositeOperation='lighter'
      for(let j=0;j<12;j++){
        const a=j*tau/12+this.turn
        const u=cos(a)*this.width,v=sin(a)*this.depth
        const h=height*(.35+.19*sin(a*3+this.turn))
        const b=a+.41,c=a+.93
        const top=this.pointOnMouth(u,v,0)
        const tip=this.point(cos(c)*9,sin(c)*9,h)
        const fade=p.createLinearGradient(top.x,top.y,tip.x,tip.y)
        fade.addColorStop(0,j%3?'#3b93ff':this.color)
        fade.addColorStop(1,'transparent')
        p.globalAlpha=beam*(.17+.07*cos(2*a))
        face(p,fade,top,this.pointOnMouth(cos(b)*this.width,sin(b)*this.depth,0),
          this.point(cos(c+.2)*10,sin(c+.2)*10,h),tip)
      }
      p.restore()
    }
    // Curved light filaments taper from the opening down to the ground.
    // They never share a flat, rectangular end or an identical velocity.
    for(let k=0;k<12&&beam>0;k++){
      const phase=(k*.618+this.t*1.75)%1
      const strand:Site[]=[]
      for(let j=0;j<6;j++){
        const f=clamp(phase-j*.068),a=k*2.4+this.turn+f*1.65
        const r=(1-.59*sin(f*Math.PI))*(this.width*.78+3)
        strand.push(this.point(cos(a)*r,sin(a)*r*.64,height*(1-f)))
      }
      p.globalAlpha=beam*sin(phase*Math.PI)
      trace(p,strand,k%3?'#61eaff65':this.color+'62',2.5)
      trace(p,strand,k%3?'#e1ffff':'#8cffff',.75)
    }
    this.throat(p)
    p.restore()
  }
  // The front half of the mouth occludes the emerging actor. Pull back
  // the mask as the portal seals so tall horns and wings clear it too.
  clip(p:Ctx){
    const c=this.center,release=ease((this.t-.53)/.13)*78*c.scale
    p.beginPath()
    p.moveTo(c.x+165,c.y-release)
    for(let i=0;i<=segments/2;i++)p.lineTo(this.rim[i].x,this.rim[i].y-release)
    p.lineTo(c.x-165,c.y-release)
    p.lineTo(c.x-165,c.y+260);p.lineTo(c.x+165,c.y+260)
    p.closePath();p.clip()
  }
  front(p:Ctx){
    p.save()
    p.globalAlpha=this.open*(1-ease((this.t-.52)/.09))
    const c=this.center
    const lip=this.rim.slice(0,segments/2+1)
    trace(p,lip,'#cfffff',1.6*c.scale)
    for(let i=1;i<lip.length-1;i+=3){
      const a=lip[i]
      glow(a.x,a.y,10*c.scale,p,'#4deafa',.54)
    }
    this.fragments(p,true)
    p.restore()
  }
}

export function falling(t:number,low:boolean){
  const progress=clamp((t-.175)/(dropTime-.175))
  const fall=progress*progress*(1.55-.55*progress)
  const recoil=clamp((t-dropTime)/.17)
  const lift=low?0:height*(1-fall)+4*sin(Math.PI*recoil)
  return {lift,alpha:ease((t-.18)/.21),contact:low?1:fall*fall}
}
