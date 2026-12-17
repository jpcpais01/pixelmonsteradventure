import {canvas,line,oval,rect} from './pixels'
import {gearIcon} from './gearArt'
import {icon} from './icons'

// Draw skill emblems at the same pixel density as the spellbook.
const cache=new Map<number,HTMLCanvasElement>()
function paint(id:number,job:number){
  const p=canvas(56,56)
  const ink='#0b1021',gold='#fdc959',light='#fff9d6'
  const star=(x:number,y:number,n:number,c:string)=>{
    for(let i=0;i<n;i++){
      const r=Math.floor(n/(i+1)*.52)
      rect(p,c,x-r,y+i,2*r+1);rect(p,c,x-r,y-i,2*r+1)
      rect(p,c,x+i,y-r,1,2*r+1);rect(p,c,x-i,y-r,1,2*r+1)
    }
    rect(p,'#fff',x-1,y-1,3,3)
  }
  if(id===3){
    // Three staggered crescents of swept, glowing steel.
    for(let n=0;n<3;n++){
      for(let i=0;i<42-n*6;i++){
        const t=i/(42-n*6),y=51-i-n*3
        const x=Math.floor(2+n*9+(44-n*6)*t**1.87)
        const r=Math.round(5*Math.sin(Math.PI*t))
        rect(p,ink,x-r-1,y,2*r+3)
        rect(p,'#a13e37',x-r,y,2*r+1)
        rect(p,'#ef6652',x-r,y,r*1.6)
        rect(p,'#ffd267',x-r,y,r)
        rect(p,light,x-r,y,r*.54)
      }
    }
    star(13,20,4,gold);star(29,13,5,light);star(43,31,3,gold)
  }else if(id===7){
    const tones=['#173153','#175e89','#229fca','#56e2eb','#cbfbff']
    for(let i=0;i<=24;i++)for(const d of [1,-1]){
      const x=27+i*d,start=3+Math.floor(i*.38),end=52-Math.round(i*.23+i*i*.034)
      const w=24-i
      rect(p,ink,x,start,1,end-start+1)
      if(!w)continue
      rect(p,'#986035',x,start+1,1,end-start-1)
      rect(p,gold,x,start+1,1,end-start-3)
      rect(p,light,x,start+1,1,2)
      if(w>3){
        rect(p,tones[0],x,start+5,1,end-start-10)
        const n=d>0?1:2
        if(w>5)rect(p,tones[n],x,start+7,1,end-start-14)
        if(w>5)rect(p,tones[n+1],x,start+7,1,9)
      }
    }
    for(const d of [-1,1]){
      line(p,light,27+d,4,27+d*23,13)
      line(p,ink,27,10,27+d*12,24,2)
      line(p,ink,27+d*12,24,27,41,2)
    }
    star(28,25,14,gold);star(28,25,8,light);star(39,8,4,light)
  }else if(id===12){
    for(let i=0;i<35;i++){
      const x=51-i,y=4+i,r=Math.ceil(.45*i)
      for(const d of [-1,1])line(p,'#ea472c',x,y,x+d*r,y,r*.5)
      oval(p,'#ff912a',x,y,r*.89,r*.91)
      oval(p,'#ffeb68',x,y,r*.59,r*.68)
    }
    for(const d of [-1,1]){
      line(p,gold,14+d*10,34+d*9,37+d*9,8+d*8,2)
      line(p,'#ff5328',11+d*12,32+d*9,26+d*12,15+d*9,1)
    }
    oval(p,'#ff752e',17,39,14,14)
    oval(p,'#ffdf40',17,39,12,12)
    oval(p,light,17,39,9,9)
    star(17,39,17,'#ffffb2');star(44,34,4,gold);star(13,9,4,light)
  }else{
    if(id===0||id===1||id===6)return gearIcon(job,id===0?0:id===1?1:3,id===1?2:4)
    const motif=[
      ['','','leaf','','earth','buff','','','heal','fire','sun','air','','sword','link'],
      ['','','water','','bolt','heal','','','leaf','fire','sun','tide','','lightning','celestial'],
      ['','','leaf','','bolt','run','','','buff','sword','moon','air','','lightning','celestial']
    ]
    const source=icon(motif[job][id])
    p.drawImage(source,0,0)
    if(id>=9){star(6,11,4,light);star(46,45,5,'#ffefa9')}
  }
  return p.canvas
}
export function talentArt(id:number,job:number){
  const key=id*3+job
  let source=cache.get(key)
  if(!source){
    source=paint(id,job)
    cache.set(key,source)
  }
  const p=canvas(source.width,source.height)
  p.drawImage(source,0,0)
  p.canvas.style.imageRendering='pixelated'
  return p.canvas
}
