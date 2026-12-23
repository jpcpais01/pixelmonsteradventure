import {starGate} from './town'
import {keepers,townGate} from './adventure'
import {cover,blendRamp,coastal,coastEnd} from './biome'
import {circles} from './outlands'
import {needed} from './quests'
import {screenBox} from './display'
import {shore,lavender} from './coast'
import {signals} from './coastStory'
import {drawSails} from './sunspire'
import {spans} from './depth'
import type {Game} from './game'
import {canvas,oval,random,rect,round,type Ctx} from './pixels'
import {H,W,mapWidth,mapHeight,limits} from './bounds'
import {ashMap,heat} from './volcanic'
import {townSquare} from './town'
import {river,road,width,type World} from './world'

// One chart pixel covers four world units. The compass and the travel screen
// share this immutable layer, so moving only costs a blit and a few markers.
const scale=4, cols=mapWidth/scale, rows=mapHeight/scale, size=168
const mx=(x:number)=>round((x+W)/scale)
const my=(y:number)=>round((y+H)/scale)
const {abs,min,max,sin,cos}=Math
function colors(values:number[]){
  return values.map(c=>0xff000000|((c&255)<<16)|(c&0xff00)|c>>16)
}
const meadow=colors([0x6a924f,0x82aa51,0x97b956,0xa9c660,0xb7d270,0xc6d775])
const silver=colors([0x375364,0x446a7a,0x5b8589,0x78a6a0,0x92b7b2,0xabcdc1])
const reed=colors([0x245d53,0x387d62,0x489c68,0x62ae6f,0x89c371,0xb5ce7e])
const rust=colors([0x864432,0xa04d2c,0xae602a,0xc57836,0xd78c3a,0xdbac6b])
const ridge=colors([0x457760,0x548460,0x619c71,0x79aa75,0x88b782,0x9ec68c])
const autumn=colors([0x936633,0xb87c39,0xce953f,0xdda545,0xe8b84d,0xf6c868])
const fen=colors([0x66904a,0x7eaa49,0x92be4d,0xaed15c,0xc0d977,0xd5e486])
const marsh=colors([0x2e704e,0x418955,0x5ca45e,0x74b869,0x90c874,0xb7d578])
const habitats=[meadow,autumn,ridge,fen,marsh,silver,rust,reed]
const water=colors([0xa3ead2,0x5bcfbc,0x39b6b8,0x259ba8,0x20839e,0x166f95])
const coast=colors([0x748747,0x90a349,0xaab357,0xbcc961,0xdcdc80,0xffe6a8])
const trail=colors([0x99713e,0xca9554,0xe2af69,0xf3cb83,0xffdd94])
const wood=['#1b4539','#266442','#338345','#589d42','#8bc443','#c6df60']
const blossom=['#5f3541','#963f68','#c45376','#ed8092','#ffa99b','#ffd9b2']
const maple=['#622d2a','#994227','#c75a26','#eb8922','#f8b92e','#ffe982']
const spruce=['#1b3c38','#215447','#22665b','#38816c','#569b76','#7dc88d']

function tree(p:Ctx,x:number,y:number,r:number,palette:string[]){
  const [ink,shade,deep,base,leaf,sun]=palette
  oval(p,'#2438235e',x+2,y,r+1,3)
  rect(p,ink,x-1,y-4,3,6)
  y-=round(r*.7)
  if(palette===spruce){
    for(let i=0;i<3;i++){
      const n=r-i
      for(let j=0;j<=n;j++){
        rect(p,ink,x-j,y+j-n,2*j+1)
        if(j>0&&j<n)rect(p,j===1?sun:base,x-j+1,y+j-n,j)
        if(j>1&&j<n)rect(p,i===2?base:deep,x,y+j-n,j)
      }
      y-=4
    }
    return
  }
  // Stagger the lit crowns over the shaded silhouette.
  const k=round(r*.56),dx=round(r*.51)
  for(const [u,v] of [[x,y+1],[x+dx,y],[x-dx,y-1],[x,y-k]]){
    oval(p,ink,u,v,k+1,k)
    oval(p,shade,u,v-1,k,k)
    oval(p,deep,u-1,v-1,k-1,k-1)
  }
  for(const [u,v,lit] of [[x+dx,y-1,0],[x-1,y,0],[x-dx,y-2,1],[x,y-k-1,1]]){
    oval(p,lit?base:deep,u,v,k,k-1)
    oval(p,lit?leaf:base,u-1,v-1,k-2,k-2)
    rect(p,lit?sun:leaf,u-2,v-k+2,2)
    rect(p,lit?leaf:base,u+1,v,2)
    rect(p,shade,u+2,v+k-1,2)
  }
}

function house(p:Ctx,x:number,y:number,market:boolean){
  const [dark,mid,bright,edge]=market
    ?['#1b3450','#2b5780','#5398b3','#9dd6e2']
    :['#642f32','#a2472d','#dd6430','#ffb54d']
  const r=market?14:20
  rect(p,'#38472f88',x-r+3,y-17,2*r+2,21)
  rect(p,'#362433',x-r+1,y-20,r*2-1,21)
  rect(p,'#b77746',x-r+2,y-7,r*2-3,6)
  for(const d of [-1,1]){
    rect(p,'#633935',x+d*9-2,y-6,5,5)
    rect(p,'#ffde84',x+d*9-1,y-5,3,3)
  }
  rect(p,'#321f2a',x-3,y-6,7,7)
  rect(p,'#ffe68f',x-2,y-5,5,5)
  rect(p,'#3b2227',x-r-1,y-19,2*r+3,13)
  rect(p,dark,x-r,y-18,2*r+1,11)
  rect(p,mid,x-r+1,y-16,2*r-1,8)
  for(let i=0;i<3;i++)
    for(let j=x-r+1;j<x+r-1;j+=4)
      rect(p,bright,j+(i%2),y-16+i*3,3,2)
  rect(p,edge,x-r,y-18,2*r+1)
  for(let i=0;i<8;i++){
    rect(p,dark,x-i-1,y-21+i,2*i+3)
    rect(p,bright,x-i,y-21+i,i+1)
    rect(p,edge,x-i,y-21+i)
  }
  rect(p,'#412733',x-2,y-17,5,5)
  rect(p,'#ffdf84',x-1,y-16,3,3)
}

function mix(a:number,b:number,t:number){
  return 0xff000000|((((a&0xff00ff)*(256-t)+(b&0xff00ff)*t)>>>8)&0xff00ff)|
    ((((a&0xff00)*(256-t)+(b&0xff00)*t)>>>8)&0xff00)
}

function chart(world:World){
  const p=canvas(cols,rows),map=p.createImageData(cols,rows),data=new Uint32Array(map.data.buffer)
  const rand=random(8472),tints=new Map<number,number[]>()
  for(let j=0;j<rows;j++){
    const y=j*scale-H,mid=river(y),r=width(y)
    for(let i=0;i<cols;i++){
      const x=i*scale-W,bank=r-abs(x-mid)
      const ash=y<1112?0:y>=H?256:round(heat(x,y)*256)
      if(ash===256){data[j*cols+i]=ashMap(x,y);continue}
      const n=sin((i+j)/9)+sin(i/6-j/8)+cos(j/5)+.6*rand()-.3
      const key=x>=coastEnd?0:cover(x,y,mid)
      let palette=tints.get(key)
      if(!palette){
        palette=blendRamp(key,habitats)
        tints.set(key,palette)
      }
      const tone=min(5,max(0,round(2.5+n*.68)))
      const t=round(coastal(x,y)*256)
      const a=palette[tone],b=coast[tone]
      let c=mix(a,b,t)
      if(x>1500&&x>shore(y)-14)c=x<shore(y)?coast[5]:water[min(5,max(0,round((x-shore(y))/23+n*.32)))]
      else if(x>900&&lavender(x,y)>.4&&sin((x+y*2)*.22)>-.3)c=0xffbc8b9b
      else if(bank>=0)c=water[min(5,max(0,round(bank/8+n*.4)))]
      else if(bank> -7)c=ridge[0]
      else{
        const d=road(x,y)+n
        if(d<=3)c=trail[min(4,max(0,round(.6-d/4+rand()*.65)))]
      }
      data[j*cols+i]=ash?mix(c,ashMap(x,y),ash):c
    }
  }
  p.putImageData(map,0,0)
  p.save();p.translate(mx(0),my(0));p.scale(1/scale,1/scale)
  townSquare(p)
  p.restore()
  for(let i=0;i<rows*2;i++){
    const y=round(rand()*rows),v=y*scale-H,x=mx(river(v)+(rand()-.5)*width(v)*1.8)
    if(v>=limits[1])continue
    rect(p,rand()<.3?'#acffdfaa':'#74e6de77',x,y,1+rand()*2)
  }
  for(const bridge of spans){
    const x=mx(bridge.x),y=my(bridge.y)
    rect(p,'#26383181',x-19,y-5,40,16)
    rect(p,'#4c3230',x-21,y-7,43,15)
    for(let i=-20;i<=20;i+=2)rect(p,i%4?'#efb86c':'#d19157',x+i,y-5,2,11)
    for(const dir of [-1,1]){
      rect(p,'#ffeeae',x-21,y+6*dir,43)
      for(let j=-20;j<=20;j+=10)rect(p,'#603729',x+j,y+6*dir-1,2,3)
    }
  }
  for(const a of world.props){
    const x=mx(a.x),y=my(a.y)
    const leaves=a.kind==='cherry'?blossom:a.species===2?spruce:a.species===3?maple:wood
    switch(a.kind){
      case 'fountain':case 'volcano':case 'planter':
        p.drawImage(a.img,x-a.w/8,y-a.h/4,a.w/4,a.h/4);break
      case 'tree':case 'cherry': tree(p,x,y,max(6,round(a.w/16)),leaves);break
      case 'bush':if(a.w<34)break;oval(p,leaves[1],x,y-1,4,3);oval(p,leaves[4],x-1,y-2,3,2);break
      case 'lighthouse':case 'windmill':
        p.save();p.translate(x,y);p.scale(.2,.2)
        p.drawImage(a.img,-a.w/2,-a.h,a.w,a.h)
        if(a.kind==='windmill')drawSails(p,0)
        p.restore()
        break
      case 'stall':
        rect(p,'#562d21',x-6,y-5,13,7)
        for(let i=0;i<5;i++)rect(p,i%2?'#fff1c1':a.shop==='pets'?'#22b081':'#9d53cd',x-5+i*2,y-5,2,5)
        break
      case 'house':
        if(a.shop){p.drawImage(a.img,x-a.w/8,y-a.h/4,a.w/4,a.h/4);break}
        p.save();p.translate(x,y);p.scale(a.w/a.img.width,a.w/a.img.width)
        house(p,0,0,a.x===11);p.restore();break
      case 'fence':
        rect(p,'#67492b',x-a.w/8,y,a.w/4,2)
        rect(p,'#ffe5a7',x-a.w/8,y,a.w/4)
        break
      case 'ruin':
        rect(p,'#58434b',x-4,y-8,9,10);rect(p,'#a39682',x-3,y-6,4,7)
        rect(p,'#fff0c2',x-3,y-8,7,3);rect(p,'#52434a',x-1,y-7,3,1)
        break
      case '':
        oval(p,'#5b635b',x,y,3,2);rect(p,'#d7cba0',x-2,y-1,4)
        break
    }
  }
  for(const side of [-1,1]){
    rect(p,'#1928319c',side<0?0:mx(limits[2]),0,mx(-limits[0]),rows)
    rect(p,'#1928319c',mx(-limits[0]),side<0?0:my(limits[3]),(limits[0]+limits[2])/scale,my(-limits[1]))
  }
  return p.canvas
}

export function hero(p:Ctx,x:number,y:number,angle:number,small:boolean){
  p.save();p.translate(x,y);p.rotate(angle)
  if(small)p.scale(1.33,1.33)
  p.beginPath()
  p.moveTo(9,0);p.lineTo(-6,-6);p.lineTo(-3,0);p.lineTo(-6,6);p.closePath()
  p.lineJoin='round'
  p.lineWidth=5;p.strokeStyle='#102039';p.stroke()
  p.lineWidth=2.5;p.strokeStyle='#fcffeb';p.stroke()
  p.fillStyle='#147aff';p.fill()
  p.restore()
}

export class Minimap{
  private layer?:HTMLCanvasElement
  private mini=canvas(size,size)
  constructor(private g:Game){}
  attach(button:HTMLElement){
    button.prepend(this.mini.canvas)
  }
  terrain(){return this.layer??=chart(this.g.world)}
  update(){
    const g=this.g,h=g.hero,p=this.mini
    const left=min(cols-size+14,max(-14,mx(h.x)-size/2))
    const top=min(rows-size+14,max(-14,my(h.y)-size/2))
    rect(p,'#253445',0,0,size,size)
    p.drawImage(this.terrain(),-left,-top)
    if(g.path.length){
      p.beginPath();p.moveTo(mx(h.x)-left,my(h.y)-top)
      for(const to of g.path)p.lineTo(mx(to.x)-left,my(to.y)-top)
      p.setLineDash([3,3])
      p.lineWidth=2;p.strokeStyle='#2d3351';p.stroke()
      p.lineWidth=1;p.strokeStyle='#fffdba';p.stroke()
    }
    const small=(screenBox.width<=680||screenBox.height<=510)
    for(const w of g.wild){
      if(w.away)continue
      const x=mx(w.x)-left,y=my(w.y)-top
      if(x<0||x>=p.canvas.width||y<0||y>=p.canvas.height)continue
      if(small)oval(p,'#442336',x,y,6,6)
      oval(p,'#4c1730',x,y,4,4)
      oval(p,'#ffd9a1',x,y,small?5:3,small?5:3)
      oval(p,'#f7362e',x,y,small?3:2,small?3:2)
    }
    p.setLineDash([])
    for(const [i,[u,v]] of circles.entries()){
      const x=mx(u)-left,y=my(v)-top
      if(x< -12||x>p.canvas.width+12||y< -12||y>p.canvas.height+12)continue
      const found=g.save.survey&(1<<i)
      const tone=found?'#74ffcf':'#f8e3b2'
      oval(p,'#1a2a3e',x,y,10,10)
      oval(p,tone,x,y,8,8);oval(p,'#233c48',x,y,7,7)
      for(let j=-10;j<=10;j++){
        const w=max(0,round(3-abs(j)*.34))
        rect(p,tone,x-w,y+j,w*2+1)
        rect(p,tone,x+j,y-w,1,w*2+1)
      }
    }
    signals.forEach((s,i)=>{
      const x=mx(s.x)-left,y=my(s.y)-top
      if(x< -10||x>p.canvas.width+10||y< -10||y>p.canvas.height+10)return
      const lit=g.save.lights&(1<<i)
      for(let j=-9;j<=9;j++){
        const w=round((9-abs(j))*.76)
        rect(p,'#1c294a',x-w-1,y+j,w*2+3)
        rect(p,lit?'#fffbd7':'#ffc953',x-w,y+j,w*2+1)
        if(w>=2)rect(p,lit?s.color:'#374158',x-w+2,y+j,w*2-3)
      }
    })
    if(!g.starter&&!g.fight){
      const gx=mx(starGate.x)-left,gy=my(starGate.y)-top
      oval(p,'#1c2041',gx,gy,7,7)
      oval(p,'#b4e7ff',gx,gy,6,6)
      oval(p,'#48368b',gx,gy,5,5)
      rect(p,'#fffada',gx-3,gy,7,1);rect(p,'#fffada',gx,gy-3,1,7)
      for(const [i,obj] of [...keepers,townGate].entries()){
        if(g.save.adventure.clears&1<<i)continue
        const x=mx(obj.x)-left,y=my(obj.y)-top
        oval(p,'#331c32',x,y,7,7)
        oval(p,obj===townGate?'#b2315c':'#075348',x,y,6,6)
        rect(p,'#fff1a7',x-1,y-4,3,5);rect(p,'#fff1a7',x-1,y+2,3,2)
      }
      const seen=new Set<number>()
      for(const a of g.wild){
        if(!needed(g.save.quests,a.group)||seen.has(a.group))continue
        seen.add(a.group)
        const x=mx(a.x)-left,y=my(a.y)-top
        if(x< -12||y< -12||x>size+12||y>size+12)continue
        p.save();p.translate(x,y);p.rotate(Math.PI/4)
        for(const [w,c] of [[11,'#443128'],[9,'#ffde72'],[6,'#48291b']] as const)
          rect(p,c,-w,-w,w*2,w*2)
        rect(p,'#ffffbe',-3,-3,6,6)
        p.restore()
      }
    }
    for(const v of g.visitors.values()){
      oval(p,'#042230',mx(v.tx)-left,my(v.ty)-top,6,6)
      oval(p,'#65ffe2',mx(v.tx)-left,my(v.ty)-top,4,4)
    }
    const end=g.path.at(-1)
    if(end){
      // Pin long walks to the rim of the round compass, including near map edges.
      const dx=mx(end.x)-left-size/2,dy=my(end.y)-top-size/2
      const distance=Math.hypot(dx,dy),factor=min(1,70/max(1,distance))
      p.save();p.translate(round(size/2+dx*factor),round(size/2+dy*factor))
      if(distance>70){
        p.rotate(Math.atan2(dy,dx))
        p.beginPath();p.moveTo(9,0);p.lineTo(-7,-8);p.lineTo(-4,0);p.lineTo(-7,8);p.closePath()
        p.strokeStyle='#321e26';p.lineWidth=5;p.stroke();p.fillStyle='#ffdc70';p.fill()
      }else{
        p.rotate(Math.PI/4)
        rect(p,'#321e26',-8,-8,16,16);rect(p,'#ffdc70',-6,-6,12,12);rect(p,'#fffde1',-3,-3,6,6)
      }
      p.restore()
    }
    hero(p,mx(h.x)-left,my(h.y)-top,h.angle,small)
  }
}
