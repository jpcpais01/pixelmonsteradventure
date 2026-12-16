import {canvas} from './pixels'
import type {Quad} from './mesh'

// Tiny props and tree crowns can share a material without touching their
// native texels. Leave a one-pixel transparent gutter on all four sides.
type Stamp=HTMLCanvasElement
type Entry={x:number,y:number,page:number}
export function packScenery(images:Set<Stamp>,limit:number){
  const sheets:{width:number,height:number}[]=[]
  const positions=new Map<Stamp,Entry>()
  let x=0,y=0,line=0
  const side=Math.min(1024,Math.floor(limit/2))
  for(const image of [...images].sort((a,b)=>b.height-a.height)){
    const w=image.width+2,h=image.height+2
    if(w>side||h>side)continue
    if(x+w>side){x=0;y=line}
    if(!sheets.length||y+h>side){
      sheets.push({width:0,height:0})
      x=0;y=0;line=0
    }
    const page=sheets.length-1
    positions.set(image,{x:x+1,y:y+1,page})
    x+=w;line=Math.max(y+h,line)
    sheets[page].width=Math.max(sheets[page].width,x)
    sheets[page].height=line
  }
  const pages=sheets.map(s=>canvas(s.width,s.height))
  for(const [image,{x,y,page}] of positions)pages[page].drawImage(image,x,y)
  return (img:Stamp,[x,y,w,h]:NonNullable<Parameters<Quad>[2]>):[Stamp,[number,number,number,number]]=>{
    const a=positions.get(img)
    return a?[pages[a.page].canvas,[x+a.x,y+a.y,w,h]]:[img,[x,y,w,h]]
  }
}
