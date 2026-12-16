import {limits,dist,type Point,type World} from './world'

// Find the nearest reachable point to a tap, even if the tap lands on scenery.
const cell=8,north=Math.floor(limits[1]/cell),west=Math.floor(limits[0]/cell),east=Math.floor(limits[2]/cell),cols=west+east+1,rows=north*2+1
const clamp=(n:number,m:number)=>Math.max(-m,Math.min(m,Math.round(n)))
const index=(x:number,y:number)=>(clamp(y/cell,north)+north)*cols+Math.max(-west,Math.min(east,Math.round(x/cell)))+west
export function clear(world:World,a:Point,b:Point){
  const steps=Math.ceil(dist(a,b)/2)
  for(let i=1;i<=steps;i++){
    if(!world.walkable(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false
  }
  return true
}
const point=(i:number)=>({x:(i%cols-west)*cell,y:(Math.floor(i/cols)-north)*cell})
export function route(world:World,from:Point,to:Point){
  if(clear(world,from,to))return [to]
  const path:Point[]=[]
  const start=index(from.x,from.y),prev=new Int32Array(cols*rows)
  const q=new Int32Array(prev.length)
  let best=start,score=dist(from,to),last=1
  prev.fill(-1);prev[start]=start;q[0]=start
  for(let i=0;i<last;i++){
    const a=q[i],p=point(a),d=dist(p,to)
    if(d<score){best=a;score=d}
    if(d<5)break
    for(const delta of [cols,-cols,1,-1,cols-1,cols+1,1-cols,-1-cols]){
      const next=a+delta
      if(prev[next]!==-1)continue
      const pt=point(next)
      if(Math.abs(pt.x-p.x)>cell||!world.walkable(pt.x,pt.y)||!clear(world,p,pt))continue
      q[last++]=next;prev[next]=a
    }
  }
  while(best!==start){path.push(point(best));best=prev[best]}
  // Collapse grid runs into unobstructed segments, preserving analog headings.
  const result:Point[]=[]
  let cursor=from
  while(path.length){
    let n=0
    while(n<path.length-1&&!clear(world,cursor,path[n]))n++
    cursor=path[n]
    result.push(cursor)
    path.length=n
  }
  if(score<9&&clear(world,cursor,to))result.push(to)
  return result
}
export function nearby(world:World,at:Point){
  if(world.walkable(at.x,at.y))return {...at}
  for(let r=5;r<250;r+=5)for(let a=0;a<6.28;a+=.4){
    const x=at.x+r*Math.cos(a),y=at.y+r*Math.sin(a)
    if(world.walkable(x,y))return {x,y}
  }
  return {x:0,y:0}
}
