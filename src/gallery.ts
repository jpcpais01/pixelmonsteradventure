import {paintVault} from './celestial'
import {coastPanorama} from './coastPanorama'
import type {Game} from './game'
import {sprite} from './sprites'
import {canvas,oval,random,rect,line,glow,sin,cos} from './pixels'
import {volcanoStamp} from './volcanoArt'
import {landscape} from './questLandscapes'
import {questScene} from './questScenes'

// A treeless stage for field guide portraits from the Crown Isles.
function caldera(){
  const p=canvas(480,200),r=random(23708)
  const dusk=p.createLinearGradient(0,0,0,132)
  dusk.addColorStop(0,'#1b163b');dusk.addColorStop(.4,'#653861')
  dusk.addColorStop(.72,'#e9714c');dusk.addColorStop(1,'#ffec93')
  p.fillStyle=dusk;p.fillRect(0,0,480,200)
  glow(280,70,80,p,'#ff9b37',.44)
  oval(p,'#ffefb0',280,70,22,22)
  for(let i=0;i<70;i++){
    const x=r()*480,y=r()*79
    rect(p,y>43?'#ffcd8250':'#b77ab233',x,y,r()*56,1+r()*3)
  }
  for(const [k,c] of ['#ad5360','#783a53','#3e2846'].entries()){
    for(let x=0;x<480;x++){
      const y=91+13*k+sin(.029*x+k*3.6)*15+cos(.147*x+k*4)*4+3*r()+sin(x*.6)*1.3
      rect(p,c,x,y,1,140-y)
    }
  }
  for(let y=126;y<200;y++)for(let x=0;x<480;x+=2){
    const v=y+sin(x*.08+y*.16)*4+cos(.042*x)*6+r()*3
    rect(p,v<137?'#862842':v<140?'#ffc039':v<143?'#ed4e29':v<150?'#502039':v<179?'#261a33':'#151529',x,y,2)
  }
  p.drawImage(volcanoStamp(0),16,10,205,155)
  glow(116,40,52,p,'#ff6826',.37)
  for(let j=0;j<20;j++){
    const x=306+r()*160,y=137+r()*28,size=28+r()*37
    p.drawImage(volcanoStamp(j%5===0?8:1),x,y-size*.96,size*.86,size)
  }
  for(let i=0;i<410;i++){
    const x=r()*480,y=154+r()*45
    line(p,i%3?'#ac525222':'#d6846133',x,y,x+r()*14,y)
  }
  for(let i=0;i<56;i++){
    const x=60+r()*360,y=15+r()*155
    rect(p,'#ffda82',x,y,1,1+r()*2)
    if(i%4===0)glow(x,y,6,p,'#ff5e19',.54)
  }
  return p.canvas
}

// Only keep the last few scenes. Opening an entry never paints all chapters.
const cache=new Map<number,HTMLCanvasElement>()
function illustration(index:number,story:boolean){
  const key=story?index:-index-1
  let painting=cache.get(key)
  if(!painting){
    painting=index===17?caldera():index===16?coastPanorama(story):story?questScene(index):landscape(index)
    if(cache.size>=4)cache.delete(cache.keys().next().value!)
    cache.set(key,painting)
  }
  return painting
}

export function paintMenu(root:HTMLElement,g:Game){
  const vault=root.querySelector<HTMLCanvasElement>('[data-vault]')
  if(vault)paintVault(vault)
  const chapter=root.querySelector<HTMLElement>('[data-chapter]')
  if(chapter)chapter.append(illustration(Number(chapter.dataset.chapter),true))
  const scene=root.querySelector<HTMLElement>('[data-land]')
  if(scene)scene.prepend(illustration(Number(scene.dataset.land),false))
  const cast=Array.from(root.querySelectorAll<HTMLCanvasElement>('[data-actor]'),node=>{
    const p=node.getContext('2d')!
    p.imageSmoothingEnabled=false
    const id=Number(node.dataset.actor),evo=node.hasAttribute('data-evo')
    const path=node.dataset.path==='Sun'||node.dataset.path==='Moon'?node.dataset.path:undefined
    return (t:number)=>{
      p.clearRect(0,0,240,168)
      oval(p,'#08101b60',120,146,43,9)
      oval(p,'#04121a68',120,144,31,6)
      sprite(p,id,120,145,id===-1?2.45:id===4&&evo?2.12:evo?2.38:2.65,Math.PI*.32,t,'idle',evo,false,0,id===-1?g.save.character:undefined,id===-1?g.save.gear:undefined,undefined,path,Number(node.dataset.skin)||0)
    }
  })
  const paint=()=>cast.forEach((draw,i)=>draw(performance.now()/1000+i*.6))
  if(!cast.length)return
  paint()
  if(!g.save.low&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const timer=setInterval(()=>{
      if(!root.isConnected)clearInterval(timer)
      else if(!document.hidden)paint()
    },1000/24)
  }
}
