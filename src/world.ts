import {ashProps,paintSouth,heat,southernWater} from './volcanic'
import {volcanoStamp} from './volcanoArt'
import {hallStamp} from './civic'
import {plaza,townSquare,flowerBox,storefronts,fountain,starGate} from './town'
import {market} from './market'
import {cover,variation,species,flora,blendRamp,coastal,coastEnd} from './biome'
import {ruinFooting,pillar,paving,thickets,lightMap} from './landscape'
import {canvas,random,round,rect,oval,sin,cos,type Ctx} from './pixels'
import {tree} from './trees'
import {building} from './buildings'
import {deck,fence,lamp,shrub,sign,stone} from './props'
import {lodges,circles,outlyingPacks} from './outlands'
import {W,H,mapWidth,limits,E,mapHeight,south,crossings,atBridge} from './bounds'
import {shore,paintCoast,coastRoad,coastCliff,lavender} from './coast'
import {mill,spire,signals} from './coastStory'
import {towerStamp} from './sunspire'
import {signalStamp} from './signal'
export {W,H,mapWidth,limits,E,mapHeight,south}
export type Point={x:number,y:number}
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)

const {min,max,abs}=Math
export const zones=['Willowbrook','Amberwood','Starfall Ridge','Bloomfen','Mistwater Bend','Sunspire Coast']
export function zone(x:number,y:number){
  if(x>=-565&&x<=185&&y>=-238&&y<294)return 0
  return x>900?5:x < -420?1:y< -290?2:x>320?3:y>245?4:0
}
export function river(y:number){
  // The river curves around the eastern court before the town bridge.
  const bend=y< -18&&y> -242?74*sin(Math.PI*(-y-18)/224)**1.35:0
  return 246+bend+sin(y/104)*40+sin(y/38)*9+sin(y/11)*3
}
export function width(y:number){return 48+sin(y/22)*4+max(0,1-abs(y-519)/115)*79}
export function water(x:number,y:number){return x>1500?x>=shore(y):abs(x-river(y))<width(y)+4}
const pathX=(y:number)=>y>0?sin(y/60)*31: -79*(1-Math.exp(y/36))+min(0,y+170)*.22
const pathY=(x:number)=>sin(x/62)*min(19,abs(x-246)*.13)+8
export function road(x:number,y:number){
  const path=x>=840?coastRoad(x,y):min(oldRoad(x,y),coastRoad(x,y))
  return x> -558&&x<212&&y> -196&&y<305?min(path,plaza(x,y)-6):path
}
function oldRoad(x:number,y:number){
  if(x< -930||x>840||abs(y)>607)return 96
  return min(abs(y-pathY(x))-26,abs(x-pathX(y))-(y>0?21:15),
    max(-y-88,y-12,abs(x+174)-19),max(-y-132,y-27,abs(x-12)-28),
    Math.hypot(x*.69,y*.92)-55,abs(x-600+sin(y/58)*37)-15)
}
const grass=['#225347','#306447','#467d42','#5a9342','#71a646','#89b847','#a3c64f','#bfd866']
const meadow=['#275946','#316745','#418544','#5e9e44','#7eb447','#99c54d','#b0d65e','#d1e56a']
const marsh=['#1b4f48','#235f4e','#307653','#408e59','#529f5b','#68af5c','#81bf62','#a4d36a']
const gold=['#624332','#7c5230','#97692d','#af802c','#c89731','#dcab39','#eec046','#f5d365']
const pine=['#173f43','#215453','#2a6a60','#377e6a','#429772','#5ca97b','#71ba85','#94c88e']
const sand=['#986242','#ae7649','#bb8752','#cc975d','#d5a567','#e3b478','#ebc083','#f7d097']
const waterColors=['#195478','#166781','#107b90','#0d9098','#11a7a5','#20bbab','#4bcbb6','#76e1c4']
function packed(hex:string){let n=parseInt(hex.slice(1),16);return (0xff000000|((n&255)<<16)|(n&0xff00)|n>>16)>>>0}
function terrain(p:Ctx){
  const rand=random(637)
  const inland=W+coastEnd
  const map=p.createImageData(inland,2*H),pixels=new Uint32Array(map.data.buffer)
  const palettes=[grass,gold,pine,sand,waterColors].map(r=>r.map(packed))
  // Cool silver grass on the high moors, rust-coloured bracken in the
  // western valleys and young reeds by the southern water meadows.
  const ranges=[
    ['#313c51','#385369','#496e7a','#5e8891','#77a3a0','#99c3b4','#bedbc6','#e4eee0'],
    ['#673638','#7c3d32','#9c5030','#ba682d','#cc7c34','#de9840','#edba59','#f6d684'],
    ['#164646','#1f5952','#24766a','#358c69','#50a871','#7dbd70','#a4ce71','#c6dc86']
  ]
  const ground=[grass,gold,pine,meadow,marsh,...ranges]
  const ramps=ground.map(r=>r.map(packed))
  const colors:number[]=[],indices=new Map<number,number>()
  const waves=new Float32Array(inland),field=new Float32Array(inland)
  for(let x=-W;x<coastEnd;x++){waves[x+W]=pathY(x);field[x+W]=sin(x/23)*.5+cos(x/8)*.5}
  const jitter=Array.from({length:256*256},()=>rand()-.5)
  function noise(x:number,y:number){return jitter[(x&255)+((y&255)<<8)]}
  // Sample climate once per four-unit tile, then scatter its edges with
  // the same fine grain used by the grass blades. Only the terrain colour
  // changes here. Shorelines, paths and source texture resolution stay put.
  const stride=inland/4,fieldMap=new Uint16Array(stride*H/2)
  let cell=0
  for(let y=2-H;y<H;y+=4){
    const mid=river(y)
    for(let x=2-W;x<coastEnd;x+=4){
      const key=cover(x,y,mid)
      let index=indices.get(key)
      if(index===undefined){
        index=indices.size
        indices.set(key,index)
        colors.push(...blendRamp(key,ramps))
      }
      fieldMap[cell++]=index
    }
  }
  let idx=0
  for(let y=-H;y<H;y++){
    const mid=river(y),r=width(y),px=pathX(y),branch=600-37*sin(y/58),s=cos(y/19)
    for(let x=-W;x<coastEnd;x++){
      const u=x+(y>>2),v=y-(x>>3)
      const n=noise(x>>2,y>>1)*.52+noise(u>>3,v>>2)*.74+noise(u>>5,v>>4)*.84
      let k=4.2+n*1.52+field[x+W]*.67+s*.58+rand()*.51+noise(u>>6,v>>5)*.81
      let biome=-1
      const d=r-abs(x-mid)+n*2
      if(d>0){
        biome=4;k=2.1+n*2+max(0,5-d/5)+noise(x>>4,y)*.8
      }else if(d>-6){
        biome=2;k=d> -2?1:3+n
      }else{
        const q=x< -930||x>840||abs(y)>607?96:min(abs(y-waves[x+W])-26,abs(x-px)-(y>0?21:15),abs(x-branch)-15,
          x> -225&&x<105&&y> -120&&y<80?min(max(-y-88,y-12,abs(x+174)-19),max(-y-132,y-27,abs(x-12)-28),Math.sqrt(x*x*.476+y*y*.846)-55):200)
        const edge=min(q,coastRoad(x,y))+n*6+rand()*2
        if(edge<0){biome=3;k=4.8+n*1.6+rand()*.9-max(0,4+edge*.55)}
        else if(edge<5) k-=2
      }
      const tone=max(0,min(7,k|0))
      if(biome>=0)pixels[idx++]=palettes[biome][tone]
      else{
        const col=max(0,min(stride-1,(x+W+n*6)>>2))
        const row=max(0,min(H/2-1,(y+H-n*6)>>2))
        pixels[idx++]=colors[fieldMap[row*stride+col]*8+tone]
      }
    }
  }
  p.putImageData(map,0,0)
  p.translate(W,H)
  // Clumps of blades rise above the low-frequency grass texture.
  for(let j=0;j<79500;j++){
    const x=round(rand()*inland-W),y=round(rand()*2*H-H)
    if(water(x,y))continue
    let dist=road(x,y)
    if(dist< -1){
      let w=round(rand()*4+1),v=round(rand()*2+1)
      if(rand()<.15&&dist< -8){
        w+=2
        oval(p,'#bc8957',x,y+1,w,v+1);oval(p,'#dcac73',x,y,w,v+1)
        rect(p,'#efca8a',x-w+2,y-v,w+1)
      }else{
        rect(p,sand[round(rand()*3+1)],x,y,w)
        rect(p,'#ebc081',x-1,y+1,w+1)
      }
      continue
    }
    if(rand()<.53)continue
    const a=ground[species(cover(x,y,river(y)),variation(x,y))]
    let h=rand()*2+1
    for(let i=0;i<4;i++){
      const u=x+round(rand()*8-4),v=y+round(rand()*4-2)
      const t=round(rand()*h)
      rect(p,a[2],u,v-t+1,2,t+1)
      rect(p,a[3],u-1,v-t,1,t)
      rect(p,a[rand()<.6?5:6],u-1,v-t,1,1+round(rand()))
      if(i===2)rect(p,a[7],u-2,v-t-1)
    }
  }
  paving(p,road,water)
  thickets(p,road,water)
  for(let y=-H;y<H;y+=3){
    const mid=river(y),r=width(y)
    for(let dir of [-1,1]){
      const x=round(mid+dir*r)
      rect(p,'#6be8ca',x-2,y,5,1)
      rect(p,'#ddffcc',x-1,y+1,2)
      if(rand()<.62)p.drawImage(stone(y*y,round(4+rand()*7)),x-12+dir*6,y+5)
    }
    if(rand()<.3){
      const x=round(mid+(rand()-.5)*r*1.36)
      oval(p,'#0a6a67',x,y,6,3);oval(p,'#7bb938',x,y-1,6,3)
      rect(p,'#c5ec4f',x-4,y-3,6)
      rect(p,'#199694',x+2,y-1,5)
      if(rand()<.4){oval(p,'#ff6fb7',x,y-3,3,2);rect(p,'#ffdeb9',x-2,y-5,3)}
    }
  }
  townSquare(p)
  paintCoast(p)
}
export type Prop=Point&{img:HTMLCanvasElement,w:number,h:number,kind:string,species?:number,shop?:string}
export class World{
  p=canvas(mapWidth,mapHeight)
  props:Prop[]=[]
  blockers:Prop[]=[]
  solid=new Uint8Array(mapWidth*mapHeight)
  walkable=(x:number,y:number)=> x>=-limits[0]&&x<=limits[2]&&y>=-limits[1]&&y<=limits[3]&&!this.solid[(round(y)+H)*mapWidth+round(x)+W]
  constructor(){
    const p=this.p,s=random(781)
    terrain(p)
    const solid=(x:number,y:number,w:number,h:number)=>{
      for(let j=max(-H,round(y));j<min(south,y+h);j++)
        this.solid.fill(1,(j+H)*mapWidth+max(0,W+round(x)),(j+H)*mapWidth+min(mapWidth,W+round(x+w)))
    }
    for(let y=-H;y<H;y++)if(!atBridge(y,19))solid(river(y)-width(y)-7,y,width(y)*2+14,1)
    for(let y=-H;y<H;y++){
      const x=round(shore(y)-11-coastCliff(y)*12)
      solid(x,y,E-x,1)
    }
    paintSouth(p,this.solid)
    const add=(img:HTMLCanvasElement,x:number,y:number,w:number,h:number,kind='',scale=1)=>{
      if(!kind&&y>1180&&southernWater(x,y))return
      const pw=round(img.width*scale),ph=round(img.height*scale)
      this.props.push({img,x,y,w:pw,h:ph,kind})
      if(kind==='fountain'){
        for(let v=-46;v<=46;v++){
          const r=Math.sqrt(47*47-v*v)
          solid(x-r,y-35+v,r*2+1,1)
        }
      }else solid(x-w/2-5,y-h,w+10,h+5)
      p.globalAlpha=.28
      if(kind==='fountain')oval(p,'#302336',x+2,y-32,47,46)
      else oval(p,'#102243',x+2,y-1,round(w*.59),round(min(h/2,10)))
      p.globalAlpha=1
    }
    const house=(id:number,x:number,y:number)=>{
      add(building(id),x,y,id===1?116:168,79,'house')
    }
    house(0,-198,-136);house(1,11,-142);house(2,-662,-48)
    const shop=storefronts[1]
    add(market(shop.panel),shop.x,shop.y-13,52,26,'stall')
    this.props[this.props.length-1].shop=shop.panel
    const gx=starGate.x,gy=starGate.y-30
    solid(gx-48,gy-14,96,28)
    this.props.push({img:canvas(108,105).canvas,x:gx,y:gy,w:108,h:105,kind:'astrarium'})
    oval(p,'#1a1b364c',gx,gy+4,53,28)
    for(const door of storefronts.slice(4)){
      add(hallStamp(door.panel),door.x,door.y-19,door.panel==='arena'?130:106,60,'house')
      this.props[this.props.length-1].shop=door.panel
    }
    for(const [x,y,size] of [[-247,225,.64],[133,225,.58]]){
      add(building(2),x,y,168*size,79*size,'house',size)
    }
    for(const [x,y] of [[-216,114],[-72,126],[71,126],[84,-20],[-144,-99],[-419,-100],[-502,90],[-377,90],[-269,-102]])
      add(flowerBox(x*x),x,y,46,10,'planter')
    add(fountain(),-129,31,76,71,'fountain')
    function rail(x:number,y:number,n:number){
      add(fence(n),x,y,n*27+5,9,'fence')
    }
    rail(-248,132,3);rail(-371,128,2);rail(160,93,3);rail(-238,-102,1)
    rail(476,80,4);rail(-581,360,5);rail(-155,358,5);rail(-739,-22,3)
    add(sign(),-276,73,14,12,'sign');add(sign(),-17,376,13,12,'sign')
    add(lamp(),182,-25,9,9,'lamp');add(lamp(),-106,121,9,9,'lamp');add(lamp(),106,104,9,9,'lamp');add(lamp(),333,40,9,9,'lamp');add(lamp(),-350,90,9,9,'lamp');add(lamp(),-532,-20,9,9,'lamp');add(lamp(),-269,-102,9,9,'lamp')
    for(const y of crossings){
      const x=y===7?161:round(river(y))-85
      this.props.push({x:x+85,y:y+37,w:171,h:26,img:fence(6,true),kind:'rail'})
      for(let j=y-18;j<=y+18;j++)this.solid.fill(0,(j+H)*mapWidth+W+x,(j+H)*mapWidth+W+x+170)
    }
    const trees=[0,1,2,3].map(k=>[1,2,3].map(i=>tree(k,99321*i+123)))
    const bushes=[0,1,2,3].map(k=>Array.from({length:6},(_,i)=>shrub((i+1)*1381+k*12,k)))
    const grow=(x:number,y:number,k:number,scale:number)=>{
      const img=trees[k][Math.floor(s()*3)]
      // Keep old random draws while reopening the eastern boundary.
      if(x>830&&road(x,y)<25||y>1112&&heat(x,y)>.28)return
      add(img,x,y,28*scale,23*scale,k===1?'cherry':'tree',scale)
      this.props[this.props.length-1].species=k
    }
    const habitat=(x:number,y:number)=>flora(cover(x,y,river(y)),variation(x,y))
    const canopy=(x:number,y:number,blossom=false)=>{
      const family=habitat(x,y)
      if(family===1)return 3
      if(family===2)return 2
      return blossom?1:0
    }
    grow(111,-231,1,.92);grow(-563,182,0,.79);grow(-363,196,1,.56);grow(361,-68,0,1.27)
    grow(342,182,0,1);grow(207,315,1,.92);grow(-278,393,0,.97)
    for(let x=-394;x<192;x+=66){
      if(abs(x+89)<33)continue
      const y=-263-round(s()*31)
      grow(x,y,canopy(x,y),1+s()*.38)
    }
    const bush=(x:number,y:number)=>{
      const family=habitat(x,y)
      const tint=coastal(x,y)>variation(y,x)?3:family===1?1:family===2||family===4?2:0
      const form=Math.floor(s()*6)
      const size=.72+s()*.46
      if(y<=1112||heat(x,y)<.32)add(bushes[tint][form],x,y,28,13,'bush',size)
    }
    for(let [x,y] of [[-272,137],[-236,-109],[-287,137],[171,-191],[186,-178],[-350,135],[-362,173],[-358,128],[205,155]])bush(x,y)
    for(let i=0;i<520;i++){
      const x=round(s()*2000-1000),y=round(s()*1440-720)
      if(x> -567&&x<386&&y> -271&&y<336||road(x,y)<34||abs(x-river(y))<width(y)+15)continue
      if(this.props.some(a=>abs(a.x-x)<(a.kind==='house'?136:52)&&abs(a.y-y)<50))continue
      if(i<265){
        // Keep the original blossom roll, including which sites consume it.
        // Later trunk positions and hitboxes depend on the layout seed.
        const blossom=x>=-420&&y>=-290&&s()<.23
        grow(x,y,canopy(x,y,blossom),.74+s()*.48)
      }
      else if(i<420)bush(x,y)
      else add(stone(i,round(10+s()*16),habitat(x,y)===2),x,y,23,14)
    }
    for(let [x,y] of [[190,115],[211,111],[204,125],[-533,196],[-178,156],[321,-35],[183,-46],[-539,165]]){
      const r=round(7+s()*13);add(stone(y*y,r),x,y,r*1.4,r*.61)
    }
    for(let i=0;i<120;i++){
      const x=round(s()*2000-1000),y=round(s()*1440-720)
      if(x> -555&&x<385&&abs(y)<222)continue
      if(!water(x,y)&&(abs(x)>870||abs(y)>599))grow(x,y,canopy(x,y),1.25)
    }
    for(let [x,y,h] of [[-361,-422,78],[-212,-409,42],[-231,-483,75],[-344,-514,29],[568,-416,90],[660,-414,55],[667,-512,92],[576,-511,38],[-659,397,66],[-597,430,45],[-559,352,28],[451,339,51],[509,329,75],[415,272,32],[770,-271,66]]){
      ruinFooting(p,x,y)
      add(pillar(x*x+y*y,h,y<0),x,y,36,19,'ruin')
    }
    add(towerStamp('windmill'),mill.x,mill.y,130,130,'windmill')
    add(towerStamp('lighthouse'),spire.x,spire.y,96,96,'lighthouse')
    for(const node of signals)add(signalStamp(node.color),node.x,node.y,45,33,'signal')
    for(const [x,y] of [[936,-22],[1134,272],[1264,229],[1474,-87],[1606,-110]])add(lamp(),x,y,9,9,'lamp')
    for(const [x,y,n] of [[1014,38,3],[1199,307,4],[1314,212,3],[1568,-220,3],[1294,-297,3]])rail(x,y,n)
    for(let i=0;i<320;i++){
      const x=round(944+s()*751),y=round(s()*1412-706)
      if(x>shore(y)-74||road(x,y)<35||lavender(x,y)>.26)continue
      if(this.props.some(a=>abs(a.x-x)<(a.kind==='windmill'||a.kind==='lighthouse'?138:56)&&abs(a.y-y)<(a.kind==='windmill'||a.kind==='lighthouse'?185:60)))continue
      if(i<123)grow(x,y,canopy(x,y,s()<.18),.68+s()*.38)
      else if(i<238)bush(x,y)
      else add(stone(i,round(10+s()*13)),x,y,19,13)
    }
    for(const a of lodges){
      house(2,a.x,a.y)
      rail(a.x-112,a.y+29,2);rail(a.x+105,a.y+28,2)
      add(lamp(),a.x+57,a.y+26,9,9,'lamp')
      grow(a.x-120,a.y-18,a.y<0?2:1,1.15)
    }
    // Post-road observatories. The open ends of the paired colonnades
    // leave a clear route to the compass rose and the guardian beyond.
    for(const [x,y,height] of circles){
      const cool=y< -650,color=cool?'#a6f5f3':y>650?'#fff1c1':'#ffd38a'
      p.save();p.translate(x,y)
      for(let j=0;j<40;j++){
        const a=j*Math.PI/20,u=round(cos(a)*48),v=round(sin(a)*48)
        oval(p,'#49384389',u,v,5,5)
        oval(p,cool?'#91a7a5':'#c49265',u,v-1,4,4)
        rect(p,color,u-2,v-4,4,1)
      }
      for(let j=0;j<8;j++){
        p.rotate(Math.PI/4)
        p.beginPath();p.moveTo(-7,-8);p.lineTo(0,j%2?-26:-41);p.lineTo(7,-8);p.lineTo(0,0)
        p.fillStyle='#59424c';p.fill()
        p.beginPath();p.moveTo(-6,-8);p.lineTo(0,j%2?-24:-38);p.lineTo(0,-3);p.fillStyle=color;p.fill()
      }
      oval(p,'#43354c',0,0,9,9);oval(p,color,0,0,6,6)
      p.restore()
      for(const sign of [-1,1])for(const side of [-1,1]){
        const u=x+sign*64,v=y+side*42,h=side<0?height:round(height*.43)
        ruinFooting(p,u,v)
        add(pillar(u*u+v*v,h,v<0),u,v,36,19,'ruin')
      }
    }
    for(const y of crossings.slice(2))for(const d of [-1,1])add(lamp(),round(river(y))+d*94,y-29,9,9,'lamp')
    const open=(x:number,y:number)=>!this.props.some(a=>abs(a.x-x)<(a.kind==='house'?139:49)&&abs(a.y-y)<(a.kind==='house'?122:47))
    for(let i=0;i<1740;i++){
      const x=round(s()*(W+1680)-W),y=round(s()*H*2-H)
      if(x> -960&&abs(y)<680||x>shore(y)-74||abs(x-river(y))<width(y)+19||
         road(x,y)<27||x>900&&lavender(x,y)>.2||circles.some(([u,v])=>abs(u-x)<105&&abs(v-y)<100)||
         outlyingPacks.some(([,u,v])=>abs(u-x)<58&&abs(v-y)<55)||!open(x,y))continue
      const family=canopy(x,y,variation(y,x)<(habitat(x,y)===4?.42:.14))
      if(i<800)grow(x,y,family,.72+s()*.5)
      else if(i<1360)bush(x,y)
      else add(stone(i,round(10+s()*18),family===2),x,y,21,12)
    }
    // Small shoots form broken drifts in tree shade and beside boulders.
    // These are soft, knee-high branches that players can walk through.
    const fringe:Prop[]=[]
    for(const a of this.props){
      if(a.kind!=='tree'&&a.kind!=='cherry'&&a.kind!=='bush'&&a.kind!=='')continue
      const r=random(Math.imul(a.x,9377)^Math.imul(a.y,1429))
      if(r()>(a.kind==='bush'?.65:.28))continue
      const d=r()<.5?1:-1
      const count=1+Math.floor(r()*3)
      for(let j=0;j<count;j++){
        const x=round(a.x+d*(18+j*13+r()*10)),y=round(a.y+r()*19-4)
        if(y>1112&&heat(x,y)>.32||!this.walkable(x,y)||road(x,y)<16||abs(x-river(y))<width(y)+22||
          x>900&&(x>shore(y)-49||lavender(x,y)>.18))continue
        const family=habitat(x,y)
        const tint=coastal(x,y)>variation(y,x)?3:family===1?1:family===2||family===4?2:0
        const img=bushes[tint][Math.floor(r()*6)],size=(.34+r()*.26)*(1-j*.16)
        fringe.push({x,y,w:round(img.width*size),h:round(img.height*size),img,kind:'bush'})
      }
    }
    for(const [x,y,kind] of ashProps){
      const [w,h]=[[255,186],[55,38],[38,22],[68,42],[44,23],[34,18],[0,0],[20,12],[34,18],[18,21]][kind]
      const img=volcanoStamp(kind)
      if(kind===6){
        // The arch spans the trail. Only its two feet block travel.
        for(const offset of [-41,41])solid(x+offset-12,y-24,24,24)
        this.props.push({img,x,y,w:img.width,h:img.height,kind:'volcano'})
      }else add(img,x,y,w,h,'volcano')
      this.props[this.props.length-1].species=kind
    }
    // Bake static light into the same canvas used for WebGL and fallback.
    lightMap(p)
    this.props.push(...fringe)
    this.props.sort((a,b)=>a.y-b.y)
    this.blockers=this.props.filter(a=>['tree','cherry','house','ruin','astrarium','stall','volcano','signal','lighthouse','windmill'].includes(a.kind))
  }
}
