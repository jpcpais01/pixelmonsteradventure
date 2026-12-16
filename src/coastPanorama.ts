import {canvas,rect,line,oval,glow,random} from './pixels'
import {towerStamp,drawSails} from './sunspire'

export function coastPanorama(story:boolean){
  const p=canvas(480,200),r=random(5617)
  const {sin,cos,floor}=Math
  const band=(y:number,h:number,...colors:string[])=>{
    const g=p.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    p.fillStyle=g;p.fillRect(0,y,480,h)
  }
  band(0,104,'#23538e','#73adc9','#ffe0c0','#ffb482')
  glow(148,78,96,p,'#ffb35a',.67)
  oval(p,'#ffffcd',148,78,20,20)
  for(let i=0;i<31;i++){
    const x=r()*530-30,y=18+r()*64
    for(let j=0;j<12;j++){
      const d=r()*55,h=2+r()*10
      oval(p,'#ffd7af',x+d,y-h*.3,h*1.6,h*.68)
      oval(p,'#d39da1',x+d,y,h*1.4,h*.58)
    }
    rect(p,'#ffecd3',x,y+3,57,2)
  }
  for(let i=0;i<3;i++)for(let x=0;x<480;x++){
    const y=78+i*9+8*sin(x/63)+6*cos(x/23+i)+sin(x/11)*6+r()*3
    rect(p,['#a68196','#696d8a','#344b69'][i],x,y,1,39)
  }
  band(103,97,'#78c7ce','#1687a1','#1c5383','#143961')
  for(let i=0;i<1300;i++){
    const x=r()*480,y=103+r()*80
    rect(p,Math.abs(x-148)<r()*42?'#ffeb9e':r()<.4?'#7ce4df':'#3aa6bd',x,y,2+r()*16)
  }
  for(let k=0;k<6;k++){
    const x=171+r()*96,y=32+r()*53
    for(let j=0;j<9;j++)rect(p,'#372e49',x+j,y+sin(j*.8)*1.6,1,2)
  }
  for(let k=0;k<3;k++){
    const x=37+81*k,y=118+4*k
    oval(p,'#37253e',x,y,10,2)
    for(let j=1;j<16;j++)rect(p,'#ffe7ba',x,y-16+j,1+floor(j*.52))
    line(p,'#602c38',x-1,y,x-1,y-18)
  }
  for(let x=280;x<480;x++){
    const y=125-20*sin((x-280)/68)+sin(x/8)*2
    const base=157+8*sin(x/41)+sin(x/8)*3
    rect(p,'#c4fff3',x,base-3,1,6+r()*3)
    rect(p,['#514461','#876473','#b58078','#f0b37c'][floor(1.94+1.6*sin(x/3)+r()*.45)],x,y,1,base-y+r()*3)
    rect(p,'#ffda82',x,y-4,1,6+r()*6)
    rect(p,'#819644',x,y-6,1,r()*6)
  }
  const tower=towerStamp('lighthouse')
  p.drawImage(tower,315,1,70,118)
  glow(350,38,33,p,'#ffb344',.96)
  rect(p,'#fffada',336,37,29)
  p.save();p.translate(438,112);p.scale(.26,.26)
  p.drawImage(towerStamp('windmill'),-112,-204);drawSails(p,.7);p.restore()
  const verge=(x:number)=>149+12*sin((x-120)/79)+sin(x/38)*4
  for(let x=0;x<480;x++){
    const y=verge(x)
    rect(p,'#27354c',x,y,1,80)
    rect(p,'#44774e',x,y,1,8+r()*4)
    rect(p,'#d2d55e',x,y,1,r()*4)
  }
  for(let i=0;i<2700;i++){
    const x=r()*480,y=verge(x)+r()*60
    const c=sin(.12*x-y*.32)>.25
    line(p,c?'#6956aa':'#427853',x,y,x+1,y-4)
    rect(p,c?(r()>.5?'#9961d2':'#f1a2ed'):r()<.7?'#90b653':'#f7dd74',x+1,y-5,2,c?3:1)
  }
  if(story){
    const g=p.createLinearGradient(0,0,320,0)
    g.addColorStop(0,'#1b16484d');g.addColorStop(1,'#211b4d00')
    p.fillStyle=g;p.fillRect(0,0,320,200)
  }
  return p.canvas
}
