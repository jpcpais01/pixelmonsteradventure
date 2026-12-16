export type Ctx = CanvasRenderingContext2D
export function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const p=c.getContext('2d')!
  p.imageSmoothingEnabled=false
  return p
}
export function random(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const round=Math.round, sin=Math.sin, cos=Math.cos
export function rect(p:Ctx,c:string,x:number,y:number,w=1,h=1){
  p.fillStyle=c;p.fillRect(round(x),round(y),round(w),round(h))
}
export function oval(p:Ctx,c:string,x:number,y:number,rx:number,ry:number){
  for(let i=-Math.floor(ry);i<=ry;i++){
    let w=round(rx*Math.sqrt(1-(i/(ry+.24))**2))
    rect(p,c,x-w,y+i,w*2+1)
  }
}
export function line(p:Ctx,c:string,x:number,y:number,u:number,v:number,w=1){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)rect(p,c,x+(u-x)*i/n,y+(v-y)*i/n,w,w)
}
export function glow(x:number,y:number,r:number,p:Ctx,color:string,strength=1){
  p.save();p.globalAlpha*=strength;p.globalCompositeOperation="lighter"
  let g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent')
  p.fillStyle=g;p.fillRect(x-r,y-r,r*2,r*2);p.restore()
}
