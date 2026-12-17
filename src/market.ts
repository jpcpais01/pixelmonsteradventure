import {canvas,random,round,rect,oval,line,type Ctx} from './pixels'
import {wood,iron,brass,shade} from './props'
import type {Quad,Vec} from './mesh'

type UV=[number,number,number,number]
const silk=['#432944','#876050','#c49765','#e6bd80','#f8da9f','#ffecbc','#fffada']
const green=['#112634','#184352','#186161','#25827c','#4bb48b','#a5dea4']
const atlases=new Map<string,HTMLCanvasElement>()
function materials(shop:string){
  const stripe=shop==='magic'?['#261843','#421c64','#572389','#7643b0','#9554d2','#bc80f8','#e5b4ff']:
    ['#0f2837','#123f45','#096259','#128273','#23af88','#5fd8a3','#9cf4c4']
  const p=canvas(128,128),s=random(74823)
  // Seven sewn panels with raised seams and gathers where the fabric
  // is pulled over the wooden rail. The valance hangs in scallops.
  for(let i=0;i<7;i++){
    const u=i*9+1,col=i%2?silk:stripe
    for(let x=0;x<9;x++){
      const fold=[-2,-.8,1,.65,.36,0,-.17,-.38,-1.2][x]
      for(let y=0;y<35;y++){
        const light=4.2+fold+Math.cos(y*.25)*.46+(s()-.5)*.62-y*.009
        rect(p,shade(col,light),u+x,1+y)
      }
      const end=44-round((x-4)**2*.18)
      rect(p,col[0],u+x,36,1,end-35)
      rect(p,shade(col,3.8+fold),u+x,37,1,end-37)
      rect(p,brass[4],u+x,end-1)
      if(x===4)rect(p,brass[6],u+x,end-1)
    }
    rect(p,col[6],u+1,2,7)
    rect(p,col[1],u,33,9)
    rect(p,brass[4],u,34,9)
    rect(p,brass[6],u+1,34,4)
    rect(p,col[1],u,35,9)
  }
  // Oak planks and bound corner posts.
  for(let x=0;x<54;x++){
    const j=x%9
    for(let y=0;y<17;y++)
      rect(p,shade(wood,[1,7,5,4,5,4,4,3,2][j]+s()*1.75-1),1+x,50+y)
  }
  for(const y of [50,62]){
    rect(p,wood[1],1,y,54,5);rect(p,wood[5],1,y+1,54,3)
    rect(p,wood[8],1,y,54);rect(p,wood[7],3,y+1,27)
    for(let x=4;x<54;x+=9){rect(p,iron[0],x,y+1,2,3);rect(p,brass[5],x,y+1)}
  }
  for(let x=0;x<5;x++){
    rect(p,wood[[2,7,5,4,1][x]],59+x,50,1,44)
    for(let y=0;y<8;y++)rect(p,'#51153939',59+x,50+s()*39,1,1+s()*3)
  }
  for(let y of [51,54,73,88,91]){
    rect(p,iron[1],59,y,5,3);rect(p,brass[3],59,y,4,2);rect(p,brass[6],60,y,1,2)
  }
  for(let i=0;i<12;i++){
    const x=67+5*i
    rect(p,green[0],x,1,5,45);rect(p,green[2],x+1,1,4,45)
    rect(p,green[1],x+3,1,2,45)
    rect(p,'#1419398a',x,1,5,15)
  }
  // A pair of crates full of orchard fruit and a box of stoppered vials.
  const colors=[['#651d35','#a62143','#f44641','#ff8a45','#ffd099'],
    ['#67402c','#bd5926','#ef8f24','#ffd539','#ffef8a'],
    ['#163140','#105574','#19aab4','#34ecda','#dbffff']]
  for(let j=0;j<3;j++){
    const u=1+19*j
    const c=colors[j]
    for(let i=0;i<3;i++){
      const x=u+3+5*i,y=79-round(1.7*s())
      if(j===2){
        rect(p,c[0],x-1,y-5,3,5);rect(p,brass[3],x-1,y-5,3,2)
        rect(p,brass[6],x-1,y-5,2)
        rect(p,c[4],x-1,y-3,1,3)
      }
      oval(p,c[0],x,y+1,3,3)
      oval(p,c[1],x,y+1,2,2)
      oval(p,c[2],x,y,2,2)
      rect(p,c[3],x-2,y-1,4)
      rect(p,c[4],x-1,y-2,2)
      if(j<2){
        rect(p,'#215337',x,y-3,3,2);rect(p,'#b4df49',x+1,y-3,2)
      }
    }
    rect(p,wood[1],u,82,17,5);rect(p,wood[5],u+1,83,15,3)
    rect(p,wood[8],u+1,82,15);rect(p,wood[3],u+3,85,11)
    rect(p,wood[9],u+2,83);rect(p,wood[9],u+14,83)
  }
  // Gilt travelling merchant's badge. A cut emerald in a lozenge.
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=81+side*7,y=61+i*3,e=81+side*(14-i*2)
      line(p,wood[1],x,y,e,y-2,3)
      line(p,brass[4],x,y,e,y-2,2)
      line(p,brass[6],x,y,e,y-2)
    }
  }
  for(let i=0;i<9;i++){
    const c=[wood[0],brass[2],brass[5],brass[4],brass[1],green[0],green[3],green[4],green[5]][i]
    const r=9-i
    for(let y=-r;y<=r;y++){
      const h=r-Math.abs(y)
      rect(p,c,82-h,63+y,h*2+1)
      if(i===2&&y<=0)rect(p,brass[6],82-h,63+y,h+1)
    }
  }
  rect(p,'#fffada',81,61,2);rect(p,'#fffada',80,62)
  // Hanging lamps and the shop's matching front runner.
  rect(p,iron[0],105,51,2,8)
  for(let i=0;i<5;i++)oval(p,[iron[0],brass[2],brass[4],'#ffda65','#fffde0'][i],106,62,5-i,6-i)
  for(let y of [56,67]){
    rect(p,iron[0],102,y,9,3);rect(p,brass[3],103,y,7,2);rect(p,brass[6],104,y,3)
  }
  for(let i=0;i<15;i++){
    const end=96-round(Math.abs(i-7)*.55),x=70+i
    rect(p,green[0],x,77,1,end-76)
    rect(p,green[i%4===0?2:3],x,78,1,end-79)
    rect(p,brass[4],x,end-1)
    if(i===1||i===13)rect(p,brass[5],x,78,1,end-79)
    if(Math.abs(i-7)<5){
      const h=4-Math.abs(i-7)
      rect(p,brass[5],x,85-h,1,1+2*h)
      if(h>=2)rect(p,green[0],x,87-h,1,2*h-3)
    }
  }
  // Each guild hangs a different enamel crest above its wares.
  if(shop==='magic'){
    for(let i=0;i<3;i++){
      const u=1+19*i
      p.clearRect(u,68,17,14)
      for(const [dx,h] of [[4,7],[12,8],[8,13]]){
        for(let j=0;j<h;j++){
          const w=Math.min(j,3,h-j)
          rect(p,'#331655',u+dx-w,82-h+j,1+2*w)
          if(w>0){
            rect(p,i===1?'#3992db':'#ae59e7',u+dx-w+1,82-h+j,2*w-1)
            rect(p,i===1?'#96f1ff':'#f1bcff',u+dx-w+1,82-h+j,w)
          }
        }
        rect(p,'#fffada',u+dx,83-h,1,3)
      }
    }
    for(let j=-5;j<=5;j++){
      const w=round((5-Math.abs(j))*.76)
      rect(p,'#7640b8',82-w,63+j,w*2+1)
      rect(p,'#d99aff',82-w,63+j,w+1)
    }
    rect(p,'#fffad4',81,60,1,4)
  }else{
    oval(p,'#154040',82,63,5,5)
    oval(p,'#ffe9a1',82,65,3,2)
    for(const [x,y] of [[79,62],[82,60],[85,62]])oval(p,'#fff4c2',x,y,1,1)
  }
  atlases.set(shop,p.canvas)
  return p.canvas
}

export function stall(q:Quad,shop='pets'){
  const img=atlases.get(shop)??materials(shop)
  const front=(x:number,y:number,z:number,w:number,h:number,uv:UV,light=1)=>
    q(img,[[x,y,z+h],[x+w,y,z+h],[x+w,y,z],[x,y,z]],uv,light)
  const side=(x:number,y:number,z:number,d:number,h:number,uv:UV,light:number)=>
    q(img,[[x,y,z+h],[x,y-d,z+h],[x,y-d,z],[x,y,z]],uv,light)
  const post:UV=[59,50,5,44],oak:UV=[1,50,54,17]
  front(-24,-25,0,48,48,[67,1,60,45],.77)
  for(const x of [-25,21]){
    front(x,-23,0,4,54,post,.78)
    side(x+4,-23,0,4,54,post,.58)
  }
  front(-25,-17,12,50,9,oak,.65)
  side(25,0,0,17,17,[1,50,18,17],.71)
  front(-25,0,0,50,17,oak)
  front(-7,1,-1,14,18,[70,77,15,20])
  q(img,[[-26,-18,17],[26,-18,17],[26,1,17],[-26,1,17]],oak,.81)
  for(let i=0;i<3;i++){
    const x=-22.5+15*i
    for(let j=0;j<2;j++)
      front(x,j*6-8,17,15,15,[1+i*19,71,17,16],j?1.06:.86)
  }
  for(const x of [-26,22]){
    front(x,-1,0,4,46,post)
    side(x+4,-1,0,4,46,post,.74)
    front(x-3,-.25,28,10,17,[101,51,11,19],1.1)
  }
  // The sewn roof forms a shallow arch with an overhanging front lip.
  const profile=[[0,-30,49],[7,-24,54],[16,-17,55],[26,-8,52],[35,1,46]]
  for(let k=1;k<profile.length;k++){
    const [u,y,z]=profile[k-1],[v,b,h]=profile[k]
    q(img,[[-30,y,z],[30,y,z],[30,b,h],[-30,b,h]],[1,1+u,63,v-u],[0,.88,1.05,1,.95][k])
  }
  front(-30,1,38,60,8,[1,36,63,9])
  q(img,[[-15,-1,55],[15,-1,55],[15,6,39],[-15,6,39]],[67,54,31,19])
}

export function marketShadow(p:Ctx,x:number,y:number){
  p.save()
  p.globalAlpha=.29
  for(let i=0;i<34;i++)rect(p,'#1c173e',x-24+i*.52,y-22+i,61)
  p.globalAlpha=.22
  rect(p,'#351737',x-25,y-19,54,21)
  p.restore()
}

/** Flat fallback uses the same atlas and a front-facing affine projection. */
export function market(shop:string){
  const p=canvas(64,72)
  const project=([x,y,z]:Vec)=>[32+x,71+y*.72-z*.89]
  stall((img,[a,b,,c],uv)=>{
    if(!uv||a[0]===b[0])return
    const [x,y]=project(a),[u,v]=project(b),[w,h]=project(c)
    p.setTransform(u-x,v-y,w-x,h-y,x,y)
    p.drawImage(img,...uv,0,0,1,1)
  },shop)
  return p.canvas
}
