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
// Reuse a single indexed heap across synchronous route requests. Only
// visited cells are initialized, even for short taps on a very large map.
const size=cols*rows
const prev=new Int32Array(size),cost=new Int32Array(size),rank=new Int32Array(size)
const heap=new Int32Array(size),slot=new Int32Array(size),stamp=new Uint32Array(size)
let search=0,length=0
function offer(id:number){
  let i=slot[id]||++length
  while(i>1&&rank[heap[i>>1]]>rank[id]){
    heap[i]=heap[i>>1];slot[heap[i]]=i;i>>=1
  }
  heap[i]=id;slot[id]=i
}
function take(){
  const id=heap[1],tail=heap[length--]
  slot[id]=-1
  if(length){
    let i=1
    while(i*2<=length){
      let j=i*2
      if(j<length&&rank[heap[j+1]]<rank[heap[j]])j++
      if(rank[heap[j]]>=rank[tail])break
      heap[i]=heap[j];slot[heap[i]]=i;i=j
    }
    heap[i]=tail;slot[tail]=i
  }
  return id
}
const steps=[cols,-cols,1,-1,cols-1,cols+1,1-cols,-1-cols]
// Riders can move several pixels in a single frame. Trace every cell
// crossed by a trail segment, including slivers beside a riverbank.
// World.walkable uses nearest-integer cells with half-pixel boundaries.
export function clearTrail(world:World,a:Point,b:Point){
  let x=Math.round(a.x),y=Math.round(a.y)
  const endX=Math.round(b.x),endY=Math.round(b.y)
  const sx=endX>x?1:-1,sy=endY>y?1:-1
  const dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y)
  let nextX=((x-a.x)*sx+.5)*dy,nextY=((y-a.y)*sy+.5)*dx
  while(x!==endX||y!==endY){
    if(y===endY||x!==endX&&nextX<nextY){
      x+=sx;nextX+=dy
    }else if(x===endX||nextY<nextX){
      y+=sy;nextY+=dx
    }else{
      if(sx!==sy&&!world.walkable(x+Math.max(0,sx),y+Math.max(0,sy)))return false
      x+=sx;y+=sy;nextX+=dy;nextY+=dx
    }
    if(!world.walkable(x,y))return false
  }
  return true
}
export function route(world:World,from:Point,to:Point,visible=clear){
  if(visible(world,from,to))return [to]
  const path:Point[]=[]
  // Target a reachable bank for taps on the river or beyond the shore.
  let goal=to
  if(!world.walkable(to.x,to.y)){
    const near=nearby(world,to)
    if(dist(near,to)<250)goal=near
  }
  const start=index(from.x,from.y)
  let best=start,score=dist(from,goal)
  length=0;search++
  stamp[start]=search;slot[start]=0;rank[start]=cost[start]=0;offer(start)
  while(length){
    const a=take(),p=a===start?from:point(a),d=dist(p,goal)
    if(d<score){best=a;score=d}
    if(d<=6&&visible(world,p,goal))break
    for(let i=0;i<8;i++){
      const n=a+steps[i],g=cost[a]+(i<4?10:14)
      if(n<0||n>=size||stamp[n]===search&&(slot[n]<0||cost[n]<=g))continue
      const pt=point(n)
      if(Math.abs(pt.x-p.x)>cell*1.6||!world.walkable(pt.x,pt.y)||!visible(world,p,pt))continue
      // Octile distance stays consistent with the diagonal movement cost.
      const x=Math.abs(pt.x-goal.x),y=Math.abs(pt.y-goal.y)
      rank[n]=g+Math.floor((10*Math.max(x,y)+4*Math.min(x,y))/cell)
      if(stamp[n]!==search){slot[n]=0;stamp[n]=search}
      prev[n]=a;cost[n]=g;offer(n)
    }
  }
  while(best!==start){path.push(point(best));best=prev[best]}
  // Collapse grid runs into unobstructed segments, preserving analog headings.
  const result:Point[]=[]
  let cursor=from
  while(path.length){
    let n=0
    while(n<path.length-1&&!visible(world,cursor,path[n]))n++
    cursor=path[n]
    result.push(cursor)
    path.length=n
  }
  if(score<9&&visible(world,cursor,goal))result.push(goal)
  return result
}
export function nearby(world:World,at:Point){
  return findClearing(world,at,250)??{x:0,y:0}
}
export function findClearing(world:World,at:Point,radius:number){
  if(world.walkable(at.x,at.y))return {x:at.x,y:at.y}
  for(let r=5;r<radius;r+=5)for(let a=0;a<6.28;a+=.4){
    const x=at.x+r*Math.cos(a),y=at.y+r*Math.sin(a)
    if(world.walkable(x,y))return {x,y}
  }
}
