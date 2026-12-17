import type {Game} from './game'
import type {Flight,FlightPose} from './flight'
import {wingJoints} from './flightArt'
import {sprite} from './sprites'
import {actorCast} from './actors/cast'
import {ridingRank} from './mounts'
import {floor,cs,sn,tilt,type Lens} from './depth'
import {sun} from './lighting'
import {glow,rect,type Ctx} from './pixels'

const {cos,sin,PI}=Math
const tau=2*PI
export function flightAltitude(f:Flight,a:FlightPose){
  // Coast over valleys instead of tracing every dip in the ground.
  const src=floor(f.start.x,f.start.y),end=floor(f.end.x,f.end.y)
  const ground=floor(a.x,a.y)
  return ground+(src+(end-src)*a.progress+155-ground)*a.height
}

function gust(p:Ctx,t:number,scale:number,blue:boolean){
  if(t<=0||t>=1)return
  const r=(10+45*(1-(1-t)**2))*scale
  const c=blue?'#8debff':'#ffdf84'
  p.save()
  p.globalAlpha*=sin(t*PI)
  glow(0,-14,44,p,c,.48)
  for(let i=0;i<24;i++){
    const a=2.4*i+t*1.52,n=r*(.45+(i%6)*.11)
    const x=cos(a)*n,y=sin(a)*n*.44-t*(i%4)*12
    rect(p,i%2?c:'#fff8cf',x,y,i%3===0?2:1,1)
    if(i%4===0)rect(p,'#ffffe8',x+1,y-1,.8,3)
    if(i%3===0)for(let k=0;k<8;k++){
      const b=a-k*.032
      rect(p,'#fffae9ad',cos(b)*r,sin(b)*r*.39)
    }
  }
  p.restore()
}

export function paintFlight(p:Ctx,g:Game,f:Flight,a:FlightPose,lens:Lens|undefined,
  x:number,y:number,dark:number,amber:number,low:boolean){
  const evo=ridingRank(g.save.adventure,f.mount)>=4,alt=flightAltitude(f,a)
  const dx=cos(a.angle),dy=sin(a.angle)
  const bearing=lens?Math.atan2(tilt*(sn*dx+cs*dy),cs*dx-sn*dy):a.angle
  const model=actorCast()
  const forward=model?bearing:Math.round(bearing*8/PI)*PI/8
  const rider=model&&a.mount>0?g.save.character:undefined
  const kit=rider?g.save.gear:undefined
  const scale=evo?1.64:1.55
  const tone={night:dark*.61,shade:0,warmth:amber*.55}
  const ground=floor(a.x,a.y)
  const project=(u:number,v:number,z:number)=>{
    if(!lens)return {x:u,y:v-(z-floor(u,v))*.58,scale:1}
    const q=lens.project(u,v,z)
    return {x:x+q.x,y:y+q.y,scale:q.scale}
  }
  const pos=project(a.x,a.y,alt)
  if(!lens)pos.y=Math.max(y+86,a.y-94*a.height)
  const foot=project(a.x,a.y,ground)
  const beat=a.cycle*tau
  const bob=low?0:(1-a.extension)*(1.9*sin(beat-.87)+a.speed*2*sin(a.time*3))
  // Stay extended for a longer glide through the middle of each stroke.
  const cycle=a.cycle-a.speed*.75*sin(beat)/tau
  const size=scale*(.76+.24*a.spread)
  const side=model?a.offset*size*sin(bearing):(a.time<a.remaining?-1:1)*(1-a.mount)*24
  const offset=side*a.spread
  const sideY=model?-a.offset*size*cos(bearing)*.454*a.spread:0
  const bank=low?0:a.speed*(.075*sin(a.progress*tau)+Math.sign(f.bend)*.065)
  const launch=a.time<0
  const phase=launch?f.age:f.duration-f.age
  const hue=evo?'#72edff':'#ffdf8a'
  p.save()
  if(a.spread>0){
    // Project the whole wing fan on the land below the rider. The river
    // surface is higher than its submerged bed.
    const cast=(alt-ground+(model?0:19))*.76
    const sx=a.x+sun.x*cast,sy=a.y+sun.y*cast
    const shade=project(sx,sy,Math.max(-12,floor(sx,sy)))
    p.save()
    p.translate(shade.x+offset*shade.scale,shade.y+sideY*shade.scale)
    p.scale(shade.scale,shade.scale*(model?1:.67))
    p.globalAlpha=a.spread*(.4-.17*a.height)*(1-.45*dark)
    if(model){
      const bird=model.instance({id:3,evo,skill:0,angle:bearing,time:cycle,state:'wings',tint:tone,travel:a},rider,kit)
      model.studio.render([bird])
      model.studio.draw(p,0,0,0,size,true)
    }else sprite(p,3,0,19*size,size,bearing,cycle,'wings',evo,true)
    p.restore()
  }
  if(!low){
    p.save()
    p.translate(foot.x,foot.y)
    gust(p,(a.time+.09)/.55,foot.scale,evo)
    gust(p,(.09-a.remaining)/.54,foot.scale,evo)
    p.restore()
  }
  p.translate(pos.x,pos.y)
  p.scale(pos.scale,pos.scale)
  if(!low&&a.speed>.02){
    // Slipstream. The ribbons curl away from the wing tips, growing
    // fainter and more widely spaced as they fall behind.
    p.save()
    p.translate(0,-19*size+bob)
    // Sample the projected tips over the last fifth of a second. Each
    // stroke leaves a pair of tapered traces which follow the actual turn.
    const facingX=cos(forward),facingY=sin(forward)
    const foreshorten=1/Math.sqrt(1+facingY*facingY)
    let leftX=0,leftY=0,rightX=0,rightY=0
    for(let j=0;j<=12;j++){
      const prev=f.sample(f.age-j*.019)
      const q=project(prev.x,prev.y,flightAltitude(f,prev))
      const phase=prev.cycle*tau-prev.speed*.75*sin(prev.cycle*tau)
      const {reach,flex,recover}=wingJoints(phase)
      const along=3-7*recover,lift=-1-18*flex+4*cos(phase-.3)
      p.globalAlpha=a.speed*.62*(1-j/13)
      p.strokeStyle=j<3?'#fffbd9':hue
      p.lineWidth=1.6-j*.096
      p.beginPath()
      for(let s=-1;s<=1;s+=2){
        const out=s*48*reach
        const u=(facingY*Math.SQRT2*out+facingX*along)*foreshorten
        const v=(facingY*along-facingX*tilt*out)*foreshorten-lift
        const px=(q.x-pos.x)/pos.scale+u*size
        const py=(lens?(q.y-pos.y)/pos.scale:prev.y-a.y)+v*size
        if(j){
          p.moveTo(s<0?leftX:rightX,s<0?leftY:rightY)
          p.lineTo(px,py)
          if(j%3===0)rect(p,hue,px,py+sin(f.age*8+j)*3,1.4,1.4)
        }
        if(s<0){leftX=px;leftY=py}
        else{rightX=px;rightY=py}
      }
      p.stroke()
    }
    p.rotate(bearing)
    for(const s of [-1,1])for(let i=0;i<12;i++){
      const k=(i*.618+f.age*2.6)%1,d=41+(i%6)*5
      const u=22-k*(87+i%4*22)
      const v=s*(d+k*k*23+sin(k*4+i)*3)
      p.globalAlpha=sin(PI*k)*a.speed*.62
      rect(p,i%2?'#fffaeb':hue,u,v,3+i%4*3,.74)
      if(i%3===0)rect(p,'#fffada',u-4,v,1.5,1.5)
    }
    p.restore()
  }
  p.translate(offset,bob*a.mount+sideY)
  p.rotate(bank)
  const fx=cos(forward),fy=sin(forward)
  const hx=fx*size*16,hy=(-10+fy*10)*size
  function crown(){
    sprite(p,3,hx,hy,size*1.1,bearing,0,'crest',evo,false,0,undefined,undefined,tone)
  }
  if(a.spread){
    p.globalAlpha=a.spread
    if(!low)glow(0,-20*size,52,p,hue,.16*(1+dark))
    if(model)model.studio.draw(p,0,0,0,size)
    else sprite(p,3,0,0,size,bearing,cycle,'wings',evo,false,0,undefined,undefined,tone)
    if(!model&&fy<-.25)crown()
    p.globalAlpha=1
  }
  if(a.mount>0&&!rider){
    const hop=sin(PI*a.mount)
    const u=-offset*(1-a.mount)-fx*4*a.mount
    const v=a.mount*(-25*size+17-fy*4)-hop*13
    sprite(p,-1,u,v,1.15,bearing,f.age,a.mount>.42?'ride':'idle',false,false,0,g.save.character,g.save.gear,tone)
  }
  if(!model&&a.spread&&fy>=-.25){
    p.globalAlpha=a.spread
    crown()
    p.globalAlpha=1
  }
  if(!low&&phase<.72){
    gust(p,phase/.72,.84,evo)
    const pulse=sin(phase/.72*PI)
    glow(0,-18*size,34,p,hue,pulse*.8)
  }
  p.restore()
}
