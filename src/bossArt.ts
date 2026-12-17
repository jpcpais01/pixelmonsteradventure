import {canvas,rect,line,oval,glow,sin,cos,round,type Ctx} from './pixels'

const colors=[
  ['#8c2635','#db452d','#ff8a32','#ffe776','#fffdd8'],
  ['#185041','#1e9d60','#7cdd55','#d4fe68','#fffbbe'],
  ['#133a84','#2868cb','#26c3f5','#7aedff','#eaffff'],
  ['#26667a','#29b4ad','#7cece5','#c1ffff','#fffff8'],
  ['#532373','#973cc9','#df63fc','#ff9cef','#fff5ff'],
  ['#2d3077','#346caf','#55d7e9','#9bffff','#efffff'],
  ['#601834','#bc2136','#ff5361','#ffb46f','#fff5bf']
]
const gold=['#27162a','#863720','#c87325','#ffb737','#ffe473','#fffac3']
const height=[47,54,44,50,51,48,50]
const radius=[24,23,26,26,27,27,26]
const tau=Math.PI*2

function badge(id:number){
  const c=colors[id],p=canvas(25,16)
  // Three-pronged coronet with raised rims and a faceted elemental stone.
  for(let i=-10;i<=10;i++){
    const d=Math.abs(i)
    const top=1+Math.min(round(d*1.7),round(4+(10-d)*.75))
    const end=Math.min(13,5+(10-d)*3)
    const u=12+i
    rect(p,gold[0],u,top,1,end-top+1)
    if(d===10)continue
    rect(p,gold[1],u,top+1,1,end-top-1)
    if(d<9)rect(p,gold[i<1?4:3],u,top+2,1,end-top-3)
    if(d<8){
      rect(p,gold[1],u,11)
      rect(p,gold[4],u,12)
      rect(p,gold[5],u,top+1)
    }
  }
  for(const s of [-1,1]){
    const x=12+s*9
    rect(p,gold[0],x-1,4,3,3);rect(p,gold[5],x,5)
    line(p,gold[2],x-s*2,8,x-s*3,11)
    rect(p,gold[5],x-s*2,9)
    rect(p,gold[2],12+s*5,9,2,2)
    if(id===1){
      line(p,gold[0],x-2*s,7,x-3*s,3,2)
      line(p,c[3],x-2*s,7,x-3*s,4)
    }else if(id===4){
      oval(p,gold[0],x-3*s,5,2,2)
      oval(p,c[2],x-3*s,5,1,1)
      rect(p,c[4],x-3*s,4)
    }else if(id===3||id===6){
      line(p,gold[0],x-2*s,9,x+2*s,6,2)
      line(p,c[3],x-2*s,9,x+2*s,6)
      rect(p,c[4],x+2*s,5)
    }
  }
  rect(p,gold[0],11,0,3,3);rect(p,gold[5],12,1,1,4)
  for(let j=-4;j<=4;j++){
    const n=round((4-Math.abs(j))*.76)
    rect(p,gold[0],12-n,10+j,n*2+1)
    if(n){
      rect(p,c[j<=0?2:1],13-n,10+j,n*2-1)
      rect(p,c[j<0?4:3],13-n,10+j,n)
    }
  }
  return p.canvas
}

function seal(id:number){
  const c=colors[id],r=radius[id],p=canvas(72,34)
  p.translate(36,16)
  p.globalAlpha=.35
  oval(p,c[0],0,1,r+1,round(r*.42))
  p.globalAlpha=1
  // Broken gilt ring. The four diamonds mark its cardinal points.
  for(let j=0;j<4;j++){
    const a=j*tau/4
    for(let i=0;i<60;i++){
      const b=a+.12+(tau/4-.24)*i/59
      const x=r*cos(b),y=.41*r*sin(b)
      rect(p,gold[0],x,y,1,2)
      rect(p,gold[i<10||i>51?5:3],x,y)
      if(i>7&&i<52)rect(p,c[2],x*.89,y*.82)
      if(i%5===0)rect(p,gold[4],x*1.12,y*1.16)
    }
    const x=round(cos(a)*r),y=round(sin(a)*r*.41)
    for(let i=-3;i<=3;i++){
      const h=3-Math.abs(i)
      rect(p,gold[0],x+i,y-h,1,1+2*h)
      if(h>0)rect(p,gold[4],x+i,y-h+1,1,h*2-1)
      if(h>1)rect(p,c[1],x+i,y-h+2,1,h*2-3)
    }
    rect(p,c[4],x,y-1)
  }
  return p.canvas
}

const badges:HTMLCanvasElement[]=[],seals:HTMLCanvasElement[]=[]
function mote(p:Ctx,id:number,x:number,y:number,t:number){
  const c=colors[id]
  if(id===0){ // Flame with a twisting tip
    line(p,c[1],x-1,y,x+sin(t*5)*2,y-5,2)
    oval(p,c[2],x,y,2,2);rect(p,c[3],x-1,y-2,2,4);rect(p,c[4],x,y)
  }else if(id===1){ // Two folded leaf faces
    const n=round(cos(t*4)*2)
    line(p,c[0],x-1,y+1,x+n,y-2,2)
    line(p,c[2],x-1,y,x+n,y-3,2)
    line(p,c[4],x-2,y+2,x+n,y-3)
  }else if(id===2){ // Water bubble
    for(let j=0;j<13;j++)rect(p,c[j>6?3:2],x+cos(j*.5)*2,y+sin(j*.5)*2)
    rect(p,c[4],x-1,y-1,2)
  }else if(id===3||id===6){ // Curling pinion
    if(id===6){
      line(p,c[1],x-3,y+1,x+1,y-2,2)
      line(p,c[2],x-1,y+1,x+3,y-2)
    }
    line(p,c[2],x-3,y+1,x+1,y+1)
    line(p,c[4],x,y,x+4,y-4)
    rect(p,c[3],x,y-1,3)
  }else if(id===4){ // Floating star
    rect(p,c[1],x-1,y-1,3,3)
    rect(p,c[2],x-2,y,5);rect(p,c[3],x,y-3,1,7)
    rect(p,c[4],x,y)
  }else{ // Split crystal
    for(let j=-2;j<=2;j++){
      const h=3-Math.abs(j)
      rect(p,c[j<0?3:1],x+j,y-h,1,2*h)
    }
    rect(p,c[4],x-1,y-2,1,3)
  }
}

/** Draw at the same projected feet and scale as the creature. The seal
 * sits on the floor, particles spiral both behind and in front of the body. */
export function bossAura(p:Ctx,x:number,y:number,scale:number,id:number,t:number,front:boolean,name?:string){
  if(name?.startsWith('Astral '))id=[0,1,2,3,4,5,6,3,4,1,2,0,6,4,2,0,0,5,1,3,4,2][id]
  if(name==='Redwing'&&id===3)id=6
  if(!(scale>0)||!colors[id])return
  const c=colors[id],alpha=p.globalAlpha,r=radius[id]
  p.save()
  p.imageSmoothingEnabled=false
  p.translate(x,y)
  p.scale(scale,scale)
  if(!front){
    glow(0,-18,39,p,c[2],.24+.06*sin(t*3))
    p.globalAlpha=alpha*.92
    p.drawImage(seals[id]??(seals[id]=seal(id)),-36,-16)
    p.globalAlpha=alpha
  }
  for(let i=0;i<13;i++){
    const phase=(t*(.39+i%3*.045)+i*.381966)%1
    const angle=i*2.39+t*.92+phase*.47
    const depth=sin(angle)
    if((depth>0)!==front)continue
    const distance=r*(.81+.22*sin(t*1.46+i*3)+phase*.17)
    const u=cos(angle)*distance,v=depth*distance*.41-phase*(i%2?34:49)
    const strength=Math.min(1,phase*5,(1-phase)*4)
    // Keep eyes, attack poses and status marks readable.
    p.globalAlpha=alpha*strength*(front&&Math.abs(u)<14&&v< -12 ? .3 : .96)
    if(i%3===0)mote(p,id,u,v,t+i)
    else{
      rect(p,c[2],u,v,1,3)
      rect(p,c[4],u,v)
      if(i%2===0)rect(p,c[3],u-1,v+1,3)
    }
  }
  if(front){
    p.globalAlpha=alpha
    const v=-height[id]-12+sin(t*2.4)*1.3
    glow(0,v,14,p,'#ffa42a',.25)
    p.drawImage(badges[id]??(badges[id]=badge(id)),-12,v-8)
    const flash=Math.max(0,cos(t*3.1))**12
    if(flash>.04){
      p.globalAlpha=alpha*flash
      const u=-7+3*sin(t*3.1)
      rect(p,gold[5],u-2,v,5)
      rect(p,gold[5],u,v-3,1,7)
    }
  }
  p.restore()
}
