import {canvas,random,round,rect,oval,line,cos,sin,type Ctx} from './pixels'
const {abs,max,min}=Math

/** Field stones set in clay, with broken corners, small cracks and worn edges. */
export function paving(p:Ctx,road:(x:number,y:number)=>number,water:(x:number,y:number)=>boolean){
  const rand=random(2289)
  const material=[
    ['#9f6946','#b28a63','#cca779','#e0c596','#f8da9f'],
    ['#b07348','#bc8b5e','#d1a26d','#e1b580','#ffdb93'],
    ['#a06b49','#a07f68','#b99b80','#cfb395','#edd59f']
  ]
  function slab(x:number,y:number,w:number,h:number){
    const pal=material[round(rand()*2)]
    const gap=round(rand()*w*.56),edge=round(rand()*h*.3)
    for(let i=0;i<h;i++){
      const cut=round(max(0,(2-i)*1.5,(i-h+3)*1.4))
      const a=round(rand())+cut,b=round(rand())+cut
      rect(p,pal[0],x+a+1,y+i+2,w-a-b)
      rect(p,pal[1],x+a+1,y+i+1,w-a-b)
      rect(p,pal[i>h-3||i<edge?2:3],x+a,y+i,w-a-b)
      rect(p,pal[4],x+a,y+i,i?1:w-a-b)
      if(i<edge)rect(p,pal[2],x+gap+i+2,y+i)
      if(rand()<.4)rect(p,pal[2],x+3+rand()*(w-6),y+i,2)
    }
  }
  for(let j=0;j<82;j++){
    const y=-177+j*7
    for(let x=-398+rand()*19;x<342;){
      const w=round(8+rand()*10),u=round(x),v=y+round(rand()*3+sin(x/36)*2)
      const d=road(u,v)
      x+=w+2
      if(d> -4||water(u,v)||u>151&&abs(v)<42)continue
      if(rand()<(v< -20?.65:.16)+.16*sin(x/30+v/34)&&abs(u)+abs(v)>30)slab(u,v,w,round(4+rand()*3))
    }
  }
  for(let i=0;i<5800;i++){
    const x=round(rand()*1880-940),y=round(rand()*1340-670)
    if(water(x,y)||abs(road(x,y))>7)continue
    for(let j=0;j<6;j++){
      const u=x+round(rand()*9),v=y+round(rand()*5)
      rect(p,'#99683f',u+1,v+1,2)
      rect(p,'#ebc190',u,v,2)
    }
  }
}
export function thickets(p:Ctx,road:(x:number,y:number)=>number,water:(x:number,y:number)=>boolean){
  const rand=random(637582)
  for(let j=0;j<6700;j++){
    const x=round(rand()*2e3-1e3),y=round(rand()*1440-720)
    if(water(x,y)||road(x,y)<2)continue
    const autumn=x< -420,north=y< -290
    const pal=autumn?['#6c4a29','#b97229','#dd9f35','#f4bd45','#ffe278']:north?['#143b47','#165650','#26806c','#55a781','#96d186']:['#234539','#347239','#589238','#82b63b','#c4dc55']
    for(let i=0;i<9;i++){
      const u=x+round(rand()*11-5),v=y+round(rand()*4-2)
      const h=round(3+rand()*8),s=rand()*2-1
      rect(p,pal[0],u-1,v+1,5)
      for(let k=0;k<h;k++){
        const d=round(k*s*(k/h))
        rect(p,pal[1],u+d,v-k,2)
        rect(p,pal[k/h>.66?4:k/h>.3?3:2],u+d-1,v-k)
      }
    }
  }
  for(let j=0;j<1100;j++){
    const x=round(rand()*2e3-1e3),y=round(rand()*1440-720)
    if(water(x,y)||road(x,y)<9)continue
    const pal=x< -420?['#884227','#f5823c','#ffbe3e']:y< -290?['#563d79','#8a78d5','#bcb7ff']:j%2?['#9c3152','#df6076','#ffb297']:['#d29127','#ffce46','#fff8b6']
    for(let i=0;i<6;i++){
      const u=x+rand()*13-5,v=y+rand()*5,h=rand()*9+3
      line(p,'#336232',u+1,v,u,v-h)
      rect(p,pal[0],u-1,v-h,3,2)
      rect(p,pal[1],u-2,v-h-2,4,2)
      rect(p,pal[2],u-1,v-h-3,2)
    }
  }
}

/** Mossy limestone ruins. Keystones are carved with the same lozenge as the Link. */
export function pillar(seed:number,h:number,crystal=false){
  const p=canvas(44,h+18),s=random(seed),bottom=h+16
  const pal=crystal?['#273048','#374454','#515c72','#67788a','#8097a0','#b6c4bc','#dbdfbf']:['#2c3237','#444742','#625e50','#797463','#928d79','#b2ac8c','#dbd799']
  function course(x:number,y:number,w:number,h:number){
    rect(p,pal[0],x,y,w,h+1)
    rect(p,pal[2],x+1,y+1,w-2,h-2)
    rect(p,pal[4],x+1,y+1,w*.68,h-2)
    rect(p,pal[1],x+w-5,y+1,4,h-1)
    rect(p,pal[5],x+1,y,4,h-2)
    rect(p,pal[6],x+1,y,w-4,2)
    for(let i=0;i<h;i++){
      const u=x+s()*(w-7),v=y+s()*(h-1)
      rect(p,pal[2+round(s()*3)],u,v,round(s()*4),1)
    }
  }
  course(2,bottom-10,40,11);course(5,bottom-16,34,7)
  const top=bottom-h
  course(9,top+6,26,h-22)
  for(let i=0;i<4;i++)rect(p,pal[3],12+i*4,top+11,1,h-32)
  course(7,top+6,30,7);course(3,top,38,7)
  for(let i=0;i<3;i++){
    const x=round(13+s()*17),y=round(top+s()*(h-12))
    line(p,pal[1],x,y,x-5,y+6);line(p,pal[1],x-5,y+6,x-3,y+10)
  }
  if(h>50){
    for(let i=-9;i<=9;i++){
      const w=round((9-abs(i))*.7)
      rect(p,pal[0],18-w,top+26+i,w*2+2)
      if(w>1)rect(p,crystal?'#66fff0':'#ffb25d',19-w,top+26+i,w*2)
      if(w>2)rect(p,pal[1],20-w,top+26+i,w*2-2)
    }
  }
  for(let i=0;i<80;i++){
    const x=round(5+s()*25),y=round(top+s()**3*18)
    rect(p,'#305343',x,y,4,3);rect(p,s()>.5?'#5c9542':'#82b641',x,y,3)
  }
  return p.canvas
}

// Precompute speckled light so the renderer only composites one layer per frame.
export function lightMap(){
  const p=canvas(2000,1440),s=random(72464)
  p.translate(1000,720)
  for(let n=0;n<230;n++){
    const x=s()*2000-1000,y=s()*1440-720
    const r=28+s()*85
    const grad=p.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,'#0e18455e');grad.addColorStop(1,'#0d255100')
    p.fillStyle=grad;p.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let [x,y,r] of [[-247,42,99],[128,-27,64],[245,70,72],[-388,112,86],[-45,-122,40],[91,202,108],[335,-104,110]]){
    for(let i=0;i<95;i++){
      const a=s()*6.28,d=s()*r,u=x+cos(a)*d,v=y+sin(a)*d*.55
      p.globalAlpha=.04+s()*.13
      oval(p,'#192149',u,v,round(6+s()*14),round(3+s()*7))
    }
    for(let i=0;i<160;i++){
      const a=s()*6.28,d=s()*r,u=x+cos(a)*d,v=y+sin(a)*d*.55
      p.globalAlpha=.02+s()*.075
      for(let j=0;j<6;j++)rect(p,'#ffe294',u+s()*8,v+s()*4,2+s()*3,1+s()*2)
    }
  }
  p.globalAlpha=1
  return p.canvas
}
