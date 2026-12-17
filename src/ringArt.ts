import {canvas,glow,line,rect,type Ctx} from './pixels'
import {ringCenter} from './adventure'
import {icon} from './icons'

// Two crossed blades stitched into a hanging, split-tail pennant.
function pennant(){
  const p=canvas(48,75)
  const ink='#301f32',gold='#ffd572'
  rect(p,ink,21,5,6,69)
  rect(p,'#9b5031',22,6,4,66)
  rect(p,gold,22,6,1,65)
  for(let i=0;i<9;i++){
    const r=4-Math.abs(4-i)
    rect(p,ink,24-r,1+i,2*r+1)
    if(r)rect(p,gold,24-r+1,1+i,2*r-1)
  }
  rect(p,ink,2,10,44,5);rect(p,gold,3,11,42,2)
  for(let i=-16;i<=16;i++){
    const h=35+Math.floor(Math.abs(i)*.45)
    rect(p,ink,24+i,14,1,h)
    if(Math.abs(i)<16)rect(p,gold,24+i,14,1,h-2)
    if(Math.abs(i)<14)rect(p,i<-10||i>10?'#6c2244':'#ac3053',24+i,15,1,h-5)
  }
  p.drawImage(icon('sword'),12,18,24,24)
  rect(p,ink,15,68,18,5);rect(p,'#bb864a',16,68,16,2)
  return p.canvas
}
let flag:HTMLCanvasElement|undefined
export function arenaGate(p:Ctx,x:number,y:number,scale:number){
  p.save();p.translate(x,y);p.scale(scale,scale)
  p.drawImage(flag??=pennant(),-18,-54,36,56)
  p.restore()
}
export function questMark(p:Ctx,x:number,y:number){
  glow(x,y,13,p,'#ffa942',.46)
  rect(p,'#402538',x-4,y-8,8,11)
  rect(p,'#402538',x-3,y+3,6,5)
  rect(p,'#ffec92',x-2,y-7,4,9)
  rect(p,'#ffec92',x-1,y+4,3,3)
}

// Project each point independently so the inlay hugs the sloping meadow.
export function paintRing(p:Ctx,project:(a:{x:number,y:number})=>{x:number,y:number},t:number){
  const at=(i:number,r:number)=>{
    const a=i*Math.PI/96
    return project({x:ringCenter.x+Math.cos(a)*r,y:ringCenter.y+Math.sin(a)*r})
  }
  p.save()
  for(const r of [132,141,148]){
    p.beginPath()
    for(let i=0;i<=192;i++){
      const q=at(i,r)
      p.lineTo(q.x,q.y)
    }
    if(r===132){p.fillStyle='#18273b42';p.fill()}
    p.lineWidth=r===141?3:1;p.strokeStyle=r===141?'#58364aa1':'#fff4cabc';p.stroke()
  }
  for(let i=0;i<192;i+=4){
    const a=at(i,137),b=at(i,i%12===0?153:143)
    line(p,'#ffda82',a.x,a.y,b.x,b.y,2)
    if(i%12===0)glow(b.x,b.y,9,p,'#ffd965',.48+.2*Math.sin(i+t*2))
  }
  p.restore()
}
