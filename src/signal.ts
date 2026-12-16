import type {Quad,Vec} from './mesh'
import {canvas,rect,oval} from './pixels'

const {round,abs}=Math
// Stepped brass and glazed stone plinths. Each terrace reuses one band
// of the flat painting, including the gilded borders and compass inlay.
const tiers=[[24,7],[20,5],[14,6],[11,22],[14,4],[17,6]]
export function signalStamp(color:string){
  const p=canvas(54,75)
  let y=74
  for(const [w,h] of tiers){
    const dark=w===11||w===17
    rect(p,'#1f3042',27-w,y-h,w*2,h+1)
    rect(p,dark?'#215571':'#b99070',28-w,y-h,w*2-2,h)
    rect(p,dark?'#3e8590':'#fff1c1',28-w,y-h+1,w,h-2)
    rect(p,dark?'#1e3b52':'#856369',27+w-5,y-h+1,4,h-1)
    if(w===11){
      for(const i of [-8,7]){
        rect(p,'#7c5235',26+i,y-h,3,h);rect(p,'#ffd262',26+i,y-h,1,h)
      }
      for(let j=-7;j<=7;j++){
        const d=round((7-abs(j))*.76)
        rect(p,'#faca56',26-d,y-11+j,d*2+3)
        if(d>0)rect(p,'#172a46',27-d,y-11+j,d*2+1)
        if(d>2)rect(p,color,29-d,y-11+j,d*2-3)
      }
    }
    y-=h
    rect(p,'#ffd66c',27-w,y,w*2,2)
    rect(p,'#fff6bb',28-w,y,w)
  }
  oval(p,'#ffec98',27,y,16,3);oval(p,'#233c56',27,y,13,2)
  return p.canvas
}
export function signalTower(q:Quad,img:HTMLCanvasElement){
  let z=-3,v=75
  for(const [w,h] of tiers){
    const corner=(i:number,b:number):Vec=>[i===0||i===3?-w:w,(i<2?w:-w)-18,b]
    v-=h
    for(let i=0;i<4;i++)q(img,[corner(i,z+h),corner((i+1)%4,z+h),corner((i+1)%4,z),corner(i,z)],[27-w,v,w*2,h],[.99,.64,.78,1.08][i])
    z+=h
    q(img,[corner(3,z),corner(2,z),corner(1,z),corner(0,z)],[27-w,v,w*2,2])
  }
}
