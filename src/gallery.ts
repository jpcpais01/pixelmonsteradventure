import {coastPanorama} from './coastPanorama'
import type {Game} from './game'
import {sprite} from './sprites'
import {oval} from './pixels'
import {landscape} from './questLandscapes'
import {questScene} from './questScenes'

// Only keep the last few scenes. Opening an entry never paints all chapters.
const cache=new Map<number,HTMLCanvasElement>()
function illustration(index:number,story:boolean){
  const key=story?index:-index-1
  let painting=cache.get(key)
  if(!painting){
    painting=index===16?coastPanorama(story):story?questScene(index):landscape(index)
    if(cache.size>=4)cache.delete(cache.keys().next().value!)
    cache.set(key,painting)
  }
  return painting
}

export function paintMenu(root:HTMLElement,g:Game){
  const chapter=root.querySelector<HTMLElement>('[data-chapter]')
  if(chapter)chapter.append(illustration(Number(chapter.dataset.chapter),true))
  const scene=root.querySelector<HTMLElement>('[data-land]')
  if(scene)scene.prepend(illustration(Number(scene.dataset.land),false))
  const cast=Array.from(root.querySelectorAll<HTMLCanvasElement>('[data-actor]'),node=>{
    const p=node.getContext('2d')!
    p.imageSmoothingEnabled=false
    const id=Number(node.dataset.actor),evo=node.hasAttribute('data-evo')
    return (t:number)=>{
      p.clearRect(0,0,240,168)
      oval(p,'#08101b60',120,146,43,9)
      oval(p,'#04121a68',120,144,31,6)
      sprite(p,id,120,145,id===-1?2.45:id===4&&evo?2.12:evo?2.38:2.65,Math.PI*.32,t,'idle',evo,false,0,id===-1?g.save.character:undefined,id===-1?g.save.gear:undefined)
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
