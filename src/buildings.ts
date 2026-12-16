/** Native-pixel architecture stamps. Each style is painted just once. */
const buildings = new Map<number, HTMLCanvasElement>()
// Glass is captured during painting so mullions, ivy and other later
// strokes occlude the light in precisely the same pixels as the daylight art.
export const windows=new WeakMap<HTMLCanvasElement,HTMLCanvasElement>()
const pigments = new Map<string, number[]>()
const colors = (hex:string) => hex.split(' ').map(value => '#'+value)
const ink = '#2c232c'
const oak = colors('32222b 4d3130 663c32 805136 a76d43 c6905c e4b972 ffe1a0')
const stone = colors('312b37 433945 645862 817477 a6917f ccbba4 ffeece')
const plaster = colors('957267 b3866a caa07f e3be97 ead1a7 f8e1b5 fff4d7')
const glass = colors('161e30 243848 36526a 49768b 72aebe b0d8dd fff7ce')
const greens = colors('112429 153b34 1e543b 48743d 709d37 aeca46 e6ed7e')
const blooms = [
  colors('6e1934 bd1a39 fe4351 ff8981 ffe9bd'),
  colors('892d1e d94d10 ff9920 fff35c ffffce'),
  colors('6d2347 c3316c ff6c99 ffbccc ffffeb')
]
const tiles = [
  colors('482535 642e34 843933 a94b33 c45e39 e87943 f99653 fbb969 ffd882 fff2ac'),
  colors('14223b 222f4a 2b4363 345984 4279a2 5b96bd 72b7d5 93d3dc b6eff0 eaffff'),
  colors('192938 273b42 305350 397057 49895b 639e60 86b965 aec872 d2e787 ffffc6')
]

type Layer='village'|'tiles'|'west'|'dormers'|'gable'|'facade'|'ornaments'
const layerNames:Layer[]=['village','tiles','west','dormers','gable','facade','ornaments']

/** The original full stamp and individual material layers share the same pixel painter. */
export function building(kind:number,layer:Layer='village'):HTMLCanvasElement {
  const key=kind*layerNames.length+layerNames.indexOf(layer)
  const cached = buildings.get(key)
  if (cached) return cached
  const market = kind === 1
  const canvas = document.createElement('canvas')
  canvas.width = market ? 124 : 184
  canvas.height = market ? 118 : 160
  const ctx=canvas.getContext('2d')!
  const roof = tiles[kind]
  const {width,height}=canvas
  const pixels=ctx.createImageData(width,height)
  const rgba=pixels.data
  const panes=new Uint8Array(width*height)
  let glassPass=false
  let seed = 120 + kind
  function r(n:number) {
    seed = Math.imul(1664525,seed)+1013904223 >>> 0
    return Math.floor(n*seed / 4294967296)
  }
  function box(c:string,x:number,y:number,w=1,h=1) {
    // Paint in one buffer to avoid thousands of Canvas state changes.
    let rgb=pigments.get(c)
    if(!rgb){
      rgb=[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),
           c.length===9?parseInt(c.slice(7,9),16)/255:1]
      pigments.set(c,rgb)
    }
    const right=Math.min(x+w,width),bottom=Math.min(y+h,height)
    const left=Math.max(x,0), alpha=rgb[3]
    for(let j=Math.max(y,0);j<bottom;j++){
      let a=4*(j*width+left)
      for(let i=left;i<right;i++,a+=4){
        if(alpha===1){
          panes[a>>2]=glassPass?Math.max(28,rgb[1]):0
          rgba[a]=rgb[0]
          rgba[a+1]=rgb[1]
          rgba[a+2]=rgb[2]
          rgba[a+3]=255
        }else if(rgba[a+3]){
          // Shadows are confined to the painted silhouette.
          for(let k=0;k<3;k++) rgba[a+k]+=(rgb[k]-rgba[a+k])*alpha
        }
      }
    }
  }
  function line(c:string,x:number,y:number,u:number,v:number,w=1,h=1) {
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for (let i=0;i<=n;i++) box(c,Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,h)
  }
  function oval(c:string,x:number,y:number,rx:number,ry:number) {
    for(let i=-ry;i<=ry;i++) {
      const w=Math.round(rx*Math.sqrt(1-(i/(ry+.18))**2))
      box(c,x-w,y+i,2*w+1)
    }
  }
  function post(x:number,y:number,w:number,h:number) {
    box(ink,x,y,w,h)
    box(oak[1],x+1,y,w-2,h)
    box(oak[3],x+1,y,Math.ceil(w/2),h)
    box(oak[5],x+1,y,1,h)
    for(let i=0;i<h/3;i++) box(oak[2+r(4)],x+1+r(w-2),y+r(h-2),1,2)
  }
  function beam(x:number,y:number,w:number,h:number) {
    box(ink,x,y,w,h)
    box(oak[2],x+1,y+1,w-2,h-2)
    box(oak[4],x+1,y+1,w-2,1)
    for(let i=0;i<w/3;i++) box(oak[1+r(5)],x+1+r(w-4),y+1+r(h-2),2)
  }
  function stonework(x:number,y:number,w:number,n:number,s:number) {
    for(let j=0;j<n;j++){
      const b=y+j*s
      for(let xx=x;xx<x+w;){
        const width=Math.min(x+w-xx,xx===x && j%2?s:2*s+r(3)-1)
        const tint=(r(4)===1 || xx>x+w*.88)?0:1
        box(stone[0],xx,b,width,s)
        if(width>=3){
          box(stone[2+tint],xx+1,b,width-2,s-1)
          box(stone[2+tint],xx,b+1,width-1,s-3)
          box(stone[3+tint],xx+1,b+1,width-3,s-3)
          if(width>8){
            box(stone[2+tint],xx+width-4,b+1,3,s-2)
            box(stone[1+tint],xx+width-3,b+s-3,2)
            box(stone[4+tint],xx+1,b+1,3,2)
            if((xx+b)%4===0) line(stone[2+tint],xx+5,b+2,xx+3,b+5)
          }
          box(stone[4+tint],xx+1,b,width-3)
          box(stone[5+tint],xx,b+1,1,s-4)
          if (width>5) {
            box(stone[2+tint],xx+width-4,b+s-3,2)
            box(stone[5+tint],xx+1,b,2)
            box(stone[3],xx+2+r(width-3),b+1+r(s-2))
          }
        }
        xx+=width
      }
    }
  }
  function leaves(x:number,y:number,shade:number) {
    oval('#22163155',x+2,y+4,4,3)
    oval(greens[0],x,y+1,3,2)
    oval(greens[1],x,y,3,2)
    for(let i=0;i<8;i++) {
      const dx=x+r(7)-3,dy=y+r(6)-3
      const k=1+shade+r(2)
      const tip=r(2)?-1:1
      box(greens[k-1],dx,dy+1,2,2)
      box(greens[k],dx,dy,2,2)
      box(greens[k+1],dx+tip,dy-1,2)
      box(greens[k+2],dx,dy)
    }
  }
  function flower(x:number,y:number,t:number) {
    const c=blooms[t]
    box(c[0],x-1,y,3,3)
    box(c[1],x-2,y,5,2)
    box(c[2],x-1,y-1,3,3)
    box(c[3],x-2,y-1,2)
    box(c[3],x+1,y)
    box(c[4],x-1,y-2,2)
    box('#ffdb42',x,y)
  }
  function planter(x:number,y:number,w:number,t:number) {
    box(ink,x-w,y+1,2*w+1,5)
    box(oak[3],x-w+1,y+2,2*w-1,3)
    for (let i=x-w+2;i<x+w;i+=4) box(oak[1],i,y+2,1,3)
    beam(x-w-2,y,2*w+5,4)
    for(let i=0;i<w;i++) leaves(x-w+r(2*w),y-1+r(3),r(2))
    for(let i=-w+2;i<w;i+=4) flower(x+i,y-r(4),r(4)?t:(t+1)%3)
  }
  function pane(x:number,y:number,w:number,h:number,lit=false) {
    glassPass=true
    const c=lit?colors('592d28 954528 bf6331 e78c31 ffc25b ffe691 fffbc3'):glass
    box(c[0],x,y,w,h)
    for (let i=1;i<w-1;i++)
      for (let j=1;j<h-1;j++){
        const shine=(i+j)%12
        const base=j<3?1:j<h/2?2:3
        const lead=!((i+j)%7) || !((i-j+w)%7)
        box(c[lead ? base-1 : base+(shine===3||shine===6?2:shine<6?1:0)],x+i,y+j)
      }
    box(c[5],x+1,y+h-2,w-2)
    box(c[6],x+1,y+2,1,2)
    box('#25192c55',x,y,w,2)
    glassPass=false
  }
  function windowAt(x:number,y:number,w:number,h:number,shutters:boolean,t:number) {
    box('#49183660',x-w,y+1,w*2+6,h+7)
    if(shutters) box('#43173550',x-w-8,y+5,w*2+21,h)
    if(shutters) for (const i of [-1,1]){
      const a=i===-1?x-w-10:x+w+1
      post(a,y,9,h)
      for(let j=1;j<h;j+=5){
        box(oak[1],a+2,y+j,5,4)
        box(oak[3],a+2,y+j,5,2)
        box(oak[5],a+2,y+j,4)
      }
      box(ink,a+1,y+2,6)
      box(ink,a+1,y+h-3,6)
    }
    box(ink,x-w-2,y-2,2*w+5,h+5)
    box(oak[5],x-w-1,y-1,2*w+3,h+3)
    box(oak[1],x-w,y,2*w+1,h)
    for (const i of [x-w,x+1]){
      pane(i,y,w,Math.floor(h/2),kind===2)
      pane(i,y+Math.floor(h/2)+1,w,h-Math.floor(h/2)-1,kind===2)
    }
    box(oak[4],x,y,1,h)
    box(oak[5],x-w,y+Math.floor(h/2),2*w+1)
    beam(x-w-4,y-4,w*2+9,4)
    beam(x-w-4,y+h,2*w+9,5)
    planter(x,y+h+1,w+1,t)
  }

  // Slim courses of curved terracotta. Pairs of highlights, chips and pits
  // follow the crowns of the tiles rather than an even grid.
  function tileRoof(width:number,top:number,bottom:number,inset:number){
    const eave=bottom+7
    beam(5,eave-2,width-10,5)
    for(let y=eave;y>top;y-=5){
      const offset=Math.round((eave-y)*inset/(eave-top))
      box(roof[0],offset,y-6,width-2*offset,7)
      const step=6.9-(eave-y)/80
      for (let j=0;j<width/step;j++){
        const x=offset+2+Math.round(j*step)+(eave-y)%2
        const w=Math.min(Math.round((j+1)*step)-Math.round(j*step),width-offset-2-x)
        if(w<4) break
        const k=2+r(2)+(x<width*.57?1:0)+(r(7)===2?1:0)
        box(roof[k-1],x,y-6,w,6)
        box(roof[k],x,y-4,w-2,4)
        box(roof[k+1],x+1,y-4,2,4)
        box(roof[k],x+1,y,2)
        box(roof[k-1],x+w-2,y-3,1,3)
        box(roof[k+2],x,y-1,w-1)
        box(roof[k+3],x+1,y-1,2)
        box(roof[1],x+w-1,y-3,1,3)
        if(!r(4)) box(roof[k-1],x+1+r(2),y-r(2),1,2)
        if(!r(3)) box(roof[k+3],x+1,y-3,1,2)
        if(!r(8)) box(roof[9],x+1,y-2,1,2)
      }
    }
    for (const i of [-1,1]){
      const a=width/2+(width/2-3)*i
      for(let j=0;j<eave-top+1;j++){
        const b=a-i*Math.floor(j*inset/(eave-top))
        box(ink,b-2,eave-j,5)
        box(roof[i===1?2:4],b-1,eave-j,3)
        box(roof[j%5===0?1:i===1?5:7],b-1,eave-j)
      }
      for(let j=0;j<width/2-9;j+=5){
        const x=width/2+j*i
        box(ink,x,eave,3,2)
        box(oak[4],x,eave,2)
      }
    }
    for (let x=inset-2;x<width-inset-3;x+=8){
      box(ink,x,top-5,9,7)
      box(roof[2],x+1,top-4,7,5)
      box(roof[5],x+1,top-4,6,3)
      box(roof[7],x+1,top-4,7)
      box(roof[8],x+1,top-4,3)
      box(roof[3],x+1,top-1,5)
      box(roof[6],x+4,top-3,2)
      box(roof[6],x+1,top-3,1,3)
      box(roof[3],x+6,top-2,1,3)
    }
  }
  function chimney(x:number) {
    for(let i=0;i<34;i++) box('#3112305c',x+8,23+i,16-Math.floor(i*.38))
    box(roof[0],x-10,52,21,6)
    box(roof[1],x-12,54,24,2)
    box(ink,x-9,11,18,44)
    stonework(x-8,12,16,7,6)
    box('#371f3e73',x+4,12,4,42)
    box(ink,x-11,6,22,10)
    box(stone[4],x-10,7,20,7)
    box(stone[6],x-10,7,19,4)
    box(stone[1],x-7,8,14,2)
    box(ink,x-7,8,13)
    box(stone[2],x+5,12,5,2)
    box(stone[6],x-10,11,2,3)
    box(stone[1],x-8,16,16,2)
    box(stone[3],x-9,11,18)
    box(stone[5],x-6,11,6)
    box(stone[1],x+4,7,1,8)
    box(stone[4],x+5,7,4,3)
    box(stone[1],x+5,12,4,2)
    box(stone[3],x+6,12,2)
    box('#0e0e2540',x-8,17,16,3)
    for(let i=0;i<24;i++) box(stone[2+r(4)],x-8+r(15),18+r(12))
    for(let i=0;i<4;i++) {
      box(greens[2],x-8+r(3),21+i*2,2,1)
      box(greens[4],x-8+r(3),20+i*2)
    }
  }

  // A timbered gable, with separate sunlit and shaded roof courses.
  function gable(x:number,top:number,base:number,w:number,small:boolean) {
    const edge=small?4:8
    // Clip cast shadows to the courses of tile behind the dormer.
    for(let j=0;j<=base-top+8;j++){
      const slope=Math.round(j*w/(base-top))
      const a=Math.min(j+6,small?14:18)
      box('#230f386b',x+slope,top+j,a)
      box('#250f384a',x+slope+a,top+j,4)
      if (j>base-top) box('#25133751',x-slope+4,top+j,2*slope-4)
    }
    for(let j=0;j<=base-top;j++) {
      const span=Math.round(j*w/(base-top))
      const y=top+j
      if(j>=4) box(roof[0],x-span+2,y,2*span+edge,1)
      if(span>edge){
        box(plaster[2],x-span,y,2*span)
        box(plaster[5],x-span+edge,y,2*(span-edge))
        if (j%7===2) box(plaster[4],x-span+edge,y,2*(span-edge))
        if (r(4)===1) box(plaster[6],x-span+edge,y,r(span-edge)+1)
        if(span>edge+4) {
          box('#37172d46',x-span+edge,y,4+Math.floor(j/23))
          box('#37172d32',x+span-edge-2,y,2)
          for(let k=0;k<span/7;k++) box(plaster[3+r(4)],x-span+edge+r((span-edge)*2),y,1+r(2))
        }
      }
    }
    post(x-2,top+edge,5,base-top-edge)
    if(!small){
      for(const i of [-1,1]) {
        post(x+i*18-2,top+43,5,base-top-43)
        line(oak[1],x+i*17,top+50,x+i*4,top+33,2,4)
        line(oak[4],x+i*17,top+49,x+i*4,top+32,1,2)
        line(oak[1],x+i*20,base-3,x+i*(w-9),base-21,2,5)
        line(oak[4],x+i*20,base-4,x+i*(w-9),base-22,2,2)
      }
      beam(x-25,top+50,51,5)
      beam(x-w+2,base-5,2*w-3,7)
      // Round guild mark with an inlaid brass compass rose
      const cy=top+37
      oval(ink,x,cy,8,8)
      oval(oak[4],x,cy,7,7)
      oval(oak[6],x-1,cy-1,6,6)
      oval(glass[0],x,cy,5,5)
      oval(glass[2],x,cy-1,4,4)
      for(let i=-5;i<=5;i++){
        const radius=Math.floor(5/(Math.abs(i)+1))
        box('#d88834',x-radius,cy+i,2*radius+1)
        box('#ffed96',x-radius,cy+i,radius+1)
      }
      box('#ffffff',x-1,cy-1,2,2)
    }
    for(const i of [-1,1]){
      const light=i<0?2:0
      for(let j=0;j<=base-top;j++){
        const span=Math.round(j*w/(base-top))
        const b=x+i*span,y=top+j
        for(let l=-edge;l<=edge;l++) {
          const v=l+edge
          let c = ink
          if(l===-edge+1) c=oak[3+light]
          if(l===-edge+2) c=oak[3]
          if(v>=3 && l<=0) c=oak[1]
          if(v===4 && j%9===1) c=oak[5]
          if(l>=0 && l<edge){
            // Tapered clay caps lap over each other along both verges.
            const q=(j+Math.floor(l*.43))%7
            const depth=q===6 ? 1 : q===0 ? 2 : 3
            const raised=l===edge-2 || l===2
            c=roof[depth+light+(raised?1:0)+(q===5?2:0)]
            if(l===0) c=ink
            if(q===5 && l===2 && !r(2)) c=roof[9]
            if(!r(15)) c=roof[depth+r(4)]
            if(!r(28)) c=roof[depth-1]
          }
          if(j<5 && Math.abs(l)>j+edge-5) continue
          if(j<5) c=roof[5]
          box(c,b+i*l,y)
        }
      }
      const bx=x+i*w
      oval(ink,bx,base,small?4:6,small?3:5)
      oval(oak[2],bx,base-1,small?3:5,small?2:4)
      oval(oak[4+light],bx,base-1,small?2:3,2)
      oval(oak[1],bx,base-1,1,1)
      box(oak[6],bx-1,base-2)
      box(oak[6],bx-3,base-3,2)
    }
    oval(ink,x,top+4,small?4:6,4)
    oval(roof[4],x,top+4,small?3:5,3)
    oval(roof[2],x,top+5,small?2:4,2)
    box(roof[6],x-1,top+4,3,2)
    box(roof[8],x-2,top+1,4)
    box(roof[7],x-2,top+2,2,3)
  }
  function walls(x:number,y:number,w:number,h:number) {
    box(ink,x,y,w,h)
    box(plaster[2],x+1,y+1,w-2,h-2)
    box(plaster[4],x+2,y+5,w-4,h-16)
    box(plaster[5],x+2,y+12,w-8,h-28)
    for (let i=0;i<w*2;i++){
      const a=x+r(w-7)+2,b=y+8+r(h-24)
      box(plaster[3+r(4)],a,b,r(4)+1)
    }
    for (const i of [x+1,x+w-8]) post(i,y+2,7,h-8)
    stonework(x+1,y+h-15,w-2,2,7)
    box('#38213451',x+1,y+h-15,w-2,3)
    box('#39233737',x+1,y+h-4,w-2,3)
    beam(x,y+h-19,w,5)
    beam(x-3,y-1,w+6,6)
    for(let i=0;i<w;i+=16){
      box(ink,x+i,y,7,9)
      box(oak[2],x+i+1,y,5,7)
      box(oak[4],x+i+1,y+6,4)
      box(oak[5],x+i+1,y+2,1,3)
    }
  }
  function lantern(x:number,y:number) {
    oval('#34183456',x+5,y+9,5,7)
    oval('#ffad0038',x,y+5,9,10)
    oval('#ffe55d57',x,y+5,6,7)
    box(ink,x,y-7,1,7)
    box(ink,x-2,y-6,5)
    box(ink,x-4,y,9,10)
    box(ink,x-5,y,11,2)
    oval(ink,x,y-1,3,2)
    box(oak[4],x-3,y-1,4)
    box(oak[6],x-2,y-2,2)
    box(oak[4],x-4,y+1,8)
    glassPass=true
    box('#e68628',x-3,y+2,7,6)
    box('#ffe273',x-2,y+2,4,6)
    box('#fff9dc',x-2,y+3,3,4)
    glassPass=false
    box(oak[3],x+2,y+2,1,6)
    box(oak[3],x-2,y+9,5,2)
    box(oak[5],x-3,y+9,3)
    box(ink,x-1,y+11,3)
    box(ink,x,y+12,1,2)
  }
  function door(x:number) {
    // Recessed entrance with a fanlight, brass knocker, forged straps,
    // sandstone voussoirs and splayed jambs.
    for(const [w,c] of [[23,ink],[22,stone[2]],[20,stone[3]],[19,oak[1]],[17,ink],[13,oak[3]]] as const){
      oval(c,x,121,w,w)
      box(c,x-w,121,w*2+1,29)
    }
    for(let i=-22;i<=22;i++){
      const h=Math.round(Math.sqrt(22*22-i*i))
      box(stone[i<2?5:4],x+i,121-h,1,2)
      if (Math.abs(i)%6===1) box(stone[2],x+i,122-h)
    }
    for(let i=1;i<12;i++){
      const a=i*Math.PI/12
      line(stone[1],x+Math.round(22*Math.cos(a)),121-Math.round(22*Math.sin(a)),x+Math.round(19*Math.cos(a)),121-Math.round(19*Math.sin(a)))
    }
    for (const i of [-1,1]){
      const a=x+i*21
      post(a-2,122,5,20)
      for (const j of [120,140,145]) {
        box(stone[0],a-3,j,7,5)
        box(stone[3],a-2,j,5,4)
        box(stone[5],a-3,j,5)
      }
    }
    box(ink,x-3,97,7,7)
    box(stone[4],x-2,98,5,5)
    box(stone[6],x-2,98,5)
    box(oak[2],x-1,100,2)
    oval(glass[0],x,120,13,12)
    for(let i=-12;i<13;i+=4){
      box(oak[2+r(2)],x+i,121,3,26)
      box(oak[4],x+i,121,1,26)
      box(oak[1],x+i+3,121,1,26)
      for(let j=0;j<7;j++) box(oak[2+r(3)],x+i+r(3),122+r(21),1,3)
    }
    for(let j=-10;j<=0;j++){
      const w=Math.round(Math.sqrt(11*11-j*j))
      for(let i=-w;i<=w;i++){
        const mullion=(i+j)%6===0 || (i-j)%6===0
        box(mullion?oak[4]:glass[1+Math.floor((j+10)/5)+r(2)],x+i,120+j)
      }
    }
    beam(x-14,121,29,4)
    beam(x-14,137,29,3)
    for(const y of [125,141]){
      box(ink,x-15,y,8,3)
      box(stone[2],x-14,y,6)
      box(stone[5],x-10,y)
      box(ink,x-8,y+1,3)
    }
    oval(ink,x+9,134,3,3)
    oval(oak[5],x+9,133,2,2)
    box('#fff7ab',x+8,132,2)
    oval(oak[1],x,132,4,5)
    oval(oak[6],x,132,3,3)
    oval(oak[2],x,132,2,2)
    box(oak[7],x-1,128,3,2)
    box(ink,x,131)
    box('#24152c61',x-15,124,3,22)
    box('#24152c50',x-14,125,28,2)
    box('#24152c60',x-14,145,28,3)
    stonework(x-19,148,39,1,6)
    stonework(x-24,154,49,1,6)
    box(stone[2],x-18,154,38)
  }
  function ivy(x:number,y:number,h:number,dir:number) {
    // The branch tapers at both ends, with stray tendrils, separate
    // sunlit lobes and drooping clusters of wisteria below the eaves.
    const n=Math.floor(h/3)
    for(let i=0;i<=n;i++) {
      const a=x+Math.round(Math.sin(i*.72)*3)*dir,b=y+i*3
      if(i<n-3) leaves(a+dir*r(9),b,r(2))
      leaves(a,b,r(3))
      if (r(4)===1) flower(a,b-2,2)
      const fork=dir*(r(2)?1:-1)
      if(!r(4) || i===n){
        for(let j=0;j<=7;j++){
          const u=a+fork*Math.floor(Math.sin(j*.5)*2+j*.6)
          box(greens[1],u,b+j,1,2)
          if (j%2) {
            box(greens[2],u+1,b+j,2,2)
            box(greens[4],u+2,b+j)
            box(greens[3],u-1,b+j-1)
          }
        }
      }
    }
  }
  function vine(x:number,y:number,n:number){
    const purple=colors('472048 773770 ad598e df83aa fab1c9 ffe9dc')
    for(let i=0;i<n;i++){
      const a=x+i*3,b=y+Math.round(Math.sin(i*.53)*2)
      leaves(a,b,r(2))
      if(i%3!==1){
        const h=5+r(7)
        for(let j=0;j<h;j++){
          const w=j>h-3?1:2
          const u=a+r(2)
          box(purple[0],u-w,b+j+2,w*2)
          box(purple[1+r(2)],u-w,b+j+1,w*2)
          box(purple[3+r(2)],u-w,b+j+1)
          if(!r(4)) box(purple[5],u-1,b+j+1)
        }
      }
      leaves(a,b-1-r(2),r(2)+1)
    }
  }
  function pot(x:number,y:number,t:number) {
    oval(ink,x,y-2,8,2)
    box(ink,x-8,y-11,17,10)
    box(oak[2],x-7,y-10,15,9)
    box(oak[3],x-6,y-9,11,7)
    box(oak[4],x-6,y-9,6,6)
    box(oak[5],x-6,y-9,2,6)
    box(oak[3],x-2,y-9,1,7)
    box(oak[1],x+4,y-9,1,7)
    box(oak[1],x-7,y-4,15)
    box(oak[6],x-6,y-5,4)
    beam(x-10,y-13,21,5)
    for(let i=0;i<8;i++) leaves(x+r(15)-7,y-14-r(5),r(2))
    for(let i=0;i<8;i++) flower(x+r(17)-8,y-13-r(9),t)
  }
  function cask(x:number,y:number) {
    oval(ink,x,y-3,10,3)
    for(let i=0;i<19;i++){
      const w=i<4||i>15 ? 8:9
      box(ink,x-w-1,y-i-2,w*2+3)
      for(let j=-w;j<=w;j++){
        const k=Math.round(j*9/w)
        const base=k<-7?2:k<-2?4:k<5?3:2
        const value=k%4===0 ? base-2:k%4===1 ? base+1:base
        box(oak[value],x+j,y-i-2)
        if(!r(6)) box(oak[base],x+j,y-i-2)
      }
    }
    for(const dy of [-16,-6]){
      for(let i=-10;i<=10;i++) {
        const b=y+dy-Math.round(i*i*.025)
        box(ink,x+i,b,1,3)
        box(stone[i>3?1:3],x+i,b+1)
        if(i<-2&&i>-8) box(stone[5],x+i,b)
        if(i===4) box(stone[6],x+i,b)
      }
    }
    oval(ink,x,y-20,9,4)
    oval(oak[5],x,y-20,8,3)
    oval(oak[0],x,y-20,7,2)
    for (let i=0;i<16;i++){
      const a=x-5+r(10),b=y-22+r(5)
      oval('#702533',a,b,2,2)
      box('#d24a2b',a-1,b-1,3,2)
      box('#ffdc93',a-1,b-1)
    }
  }
  function firewood(x:number,y:number){
    for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
      const a=x+i*7+j*3,b=y-j*5
      line(oak[0],a-4,b-2,a+1,b-7,8,6)
      line(oak[3],a-3,b-3,a+2,b-8,6,3)
      line(oak[5],a-3,b-3,a+2,b-8,2,1)
      oval(ink,a,b,4,3)
      oval(oak[5],a,b-1,3,2)
      oval(oak[3],a,b-1,1,1)
      box(oak[6],a-2,b-2,2)
    }
  }
  function hayloft(x:number,y:number){
    // Open timber shutters, straw under the sill and an iron hoist.
    for (const dir of [-1,1]){
      const a=dir<0?x-21:x+12
      post(a,y,10,23)
      for (let j=0;j<3;j++) box(oak[1],a+2+3*j,y+1,1,20)
      line(oak[2],a+1,y+11-8*dir,a+8,y+11+8*dir,2,2)
      line(oak[5],a+1,y+10-8*dir,a+8,y+10+8*dir,1,2)
      beam(a,y,10,4)
      beam(a,y+19,10,4)
    }
    box(ink,x-11,y,23,23)
    box('#1c1824',x-11,y,23,12)
    beam(x-14,y-4,29,5)
    beam(x-14,y+22,29,4)
    for(let i=0;i<64;i++){
      const a=x-9+r(18),b=y+10+r(12)
      line(oak[1+r(4)],a,b,a-2+r(5),b+4)
      if(i>40) line(oak[5+r(2)],a,b,a+2-r(5),b+1+r(4))
    }
    for(let i=0;i<18;i++){
      const a=x-11+r(22)
      line(oak[3+r(4)],a,y+21,a-3+r(6),y+22+r(5))
    }
    post(x-2,y-9,5,8)
    box(ink,x-3,y-9,7,5)
    box(oak[4],x-2,y-9,5,4)
    box(oak[6],x-2,y-9,5)
    line(oak[4],x,y-3,x+6,y+9)
    box(oak[4],x,y-4,1,7)
    oval(ink,x,y+3,4,4)
    oval(oak[5],x,y+3,3,3)
    oval(oak[1],x,y+3,2,2)
    box(stone[6],x,y+3)
    box(oak[6],x-3,y+3,1,11)
    box(ink,x-5,y+14,4)
    box(oak[5],x-5,y+15,3)
  }
  function harvest(x:number,y:number) {
    // Leaning sheaf of wheat and a pair of gourds
    for(let i=-5;i<=5;i++){
      const u=x+2*i, v=y-35+Math.abs(i)+r(4)
      line(oak[3],u-1,v,x-i-1,y-2,3)
      line(oak[4+r(3)],u,v,x-i,y-2)
      for(let j=0;j<9;j++){
        const a=u+(j%2?0:-1)-Math.round(i*j/18)
        box(oak[4],a-1,v+j,4,2)
        box(oak[5+r(2)],a,v+j,2)
        box(oak[6+r(2)],a,v+j)
      }
    }
    beam(x-5,y-15,11,5)
    for(let i=0;i<=1;i++){
      const a=x+5+12*i,b=y-4-i
      oval(ink,a,b,9,6)
      oval(oak[2],a,b,8,5)
      for(let j=-1;j<=1;j++){
        oval('#9a2c20',a+j*5,b,3,5)
        oval('#f26814',a+j*5,b-1,2,4)
        box('#ffb123',a+j*5-2,b-4,2,3)
        box('#ffe273',a+j*5-1,b-4,1)
      }
      box(greens[0],a-1,b-9,3,6)
      box(greens[3],a-2,b-9,2,4)
      box(greens[5],a-2,b-9)
    }
  }
  function awning() {
    // eight canvas folds, each with a small scalloped valance
    box(ink,12,56,86,26)
    for(let j=0;j<21;j++) {
      const w=10+2*Math.pow(j/20,1.4)
      for(let i=0;i<8;i++){
        const c=i%2===0?roof:plaster
        const base=i%2===0?5:4
        const x=55+Math.round((i-4)*w)
        const size=55+Math.round((i-3)*w)-x
        const shade=j<3?-2:j<7?-1:0
        box(c[base+shade],x,56+j,size)
        box(c[base+1+shade],x+2,56+j,3)
        box(c[base-1+shade],x+size-2,56+j,2)
        if(j>2 && j<16) box(c[base+shade],x+2,56+j,1)
        if(j>11 && j<19) box(c[base+2],x+3,56+j,2)
        if(j>14) box(c[base-1],x,56+j)
        if(j===15) box(c[base-1],x,56+j,size)
        if(j===16) box(c[base+1],x,56+j,size)
        if(r(2)) box(c[base+r(3)-1],x+4+r(5),56+j,1+r(2))
      }
    }
    for(let i=0;i<8;i++){
      const c=i%2===0?roof:plaster
      const x=7+12*i
      oval(ink,x+6,81,6,5)
      box(ink,x,76,13,5)
      oval(c[2],x+6,80,5,5)
      box(c[3],x+1,76,11,6)
      box(c[5],x+1,76,11)
      box(c[4],x+2,77,5,6)
      box(c[6],x+2,76,6)
      box(c[1],x+10,77,1,5)
      box(c[6],x+5,84,3)
      for(let j=0;j<4;j++) {
        box(c[5],x+2+j,80+Math.round(j*.65))
        box(c[5],x+10-j,80+Math.round(j*.65))
      }
      box(oak[0],x,81,1,6)
      box(oak[5],x,82,1,4)
      box(oak[6],x,85,2)
    }
    beam(12,53,87,5)
    for(let i=10;i<112;i+=18) {
      box(ink,i,54,4,2)
      box(oak[5],i+1,54)
    }
  }
  function tradeSign(x:number,y:number) {
    // Forged bracket, chain links and a painted herb on a weathered board.
    oval('#1d0d3260',x+4,y+11,10,9)
    line(ink,x+9,y-4,x-2,y+2)
    box(ink,x-11,y-1,24,2)
    box(oak[5],x-10,y-1,16)
    oval(oak[0],x-11,y,2,1)
    box(oak[7],x-12,y-1,2)
    for(const a of [x-6,x+6]){
      box(ink,a,y,2,8)
      for(let j=0;j<3;j++) box(oak[5],a,y+j*2)
    }
    oval(ink,x,y+12,11,8)
    oval(oak[4],x,y+11,10,7)
    oval(oak[7],x-1,y+10,9,6)
    oval(oak[1],x,y+11,9,6)
    oval(greens[0],x,y+11,8,5)
    for(let i=0;i<22;i++) box(greens[r(2)],x-6+r(12),y+8+r(7))
    line('#fed997',x-4,y+15,x+4,y+7)
    for(let i=-1;i<2;i++) {
      const a=x+i*2,b=y+11-i*2
      box('#eab56e',a-2,b-2,2,2)
      box('#fff6b8',a-2,b-3,1,2)
      box('#eab56e',a+1,b+1,2,2)
      box('#fff6b8',a+3,b+1)
    }
    for(const a of [x-8,x+8]) box(stone[6],a,y+11)
  }
  function produce(x:number,y:number) {
    beam(x,y+5,74,9)
    for(let i=0;i<74;i+=6) post(x+i,y,7,16)
    beam(x-1,y+12,76,4)
    for(let i=0;i<3;i++){
      const a=x+i*25
      box(ink,a,y-10,25,11)
      box(oak[1],a+1,y-9,23,9)
      const c=[blooms[1],blooms[0],greens.slice(1)][i]
      for(let j=0;j<3;j++)
        for(let l=0;l<4;l++){
          const u=a+4+5*l+r(3),v=y+j*3-10+r(3)
          oval(c[0],u,v,3,3)
          oval(c[1],u,v,2,2)
          oval(c[2],u,v-1,2,1)
          box(c[3],u-1,v-2,2)
          box(c[4],u-1,v-1)
          if (r(3)===0) box(greens[4],u+1,v-3,2)
        }
      beam(a,y-1,25,5)
      box(ink,a+8,y+3,11,8)
      box(plaster[1],a+8,y+3,10,7)
      box(plaster[5],a+8,y+3,9,6)
      box(oak[1],a+10,y+5,3+i)
      box(oak[2],a+10+i,y+7,3)
      box(stone[6],a+11,y+3,2)
      for(const u of [a+1,a+22]){
        box(stone[1],u,y-1,2,5)
        box(stone[4],u,y,2)
        box(stone[5],u,y+2)
      }
    }
  }
  function sideElevation(){
    // The upper plaster is deliberately overdrawn. The overhanging pitched
    // roof cuts it to a triangle, hiding the joint around the verge.
    const bottom=market?114:152, y=market?48:62, x=4,w=86
    const peak=x+w/2
    for(let i=0;i<w;i++){
      const a=market?Math.round(Math.abs(i-43)*.91):Math.round(Math.abs(i-43)*1.13)
      box(plaster[i<42?4:3],x+i,a,1,y+1-a)
      box(plaster[2],x+i,a,1,7)
      for(let j=0;j<4;j++) box(plaster[2+r(3)],x+i,a+r(y+1-a),2)
    }
    for (const dir of [-1,1]){
      const u=peak+dir*37
      line(ink,peak,3,u,y-7,4,6)
      line(oak[2],peak,5,u,y-5,3,4)
      line(oak[4],peak,7,u,y-3,3)
      line(oak[1],peak+dir*3,y-2,peak+dir*19,y-22,3,4)
      line(oak[4],peak+dir*3,y-4,peak+dir*19,y-24,2,2)
    }
    post(peak-2,2,5,y)
    windowAt(peak,y-23,7,17,false,2)
    walls(x,y,w,bottom-y)
    post(peak-3,y,6,bottom-y-14)
    for(const a of [x+22,x+64]) windowAt(a,bottom-45,9,21,true,1)
    box('#1b1b3877',x,y,w,9)
    box('#1b1b383b',x,y+9,w,5)
    ivy(x+6,y,31,1)
    vine(x+53,y+2,9)
    // Narrow verge and fascia strips for extruded roof edges.
    for(let j=0;j<4;j++) beam(93,20+5*j,width-94,5)
    post(93,41,7,65)
    stonework(101,42,19,10,6)
    if(!market) chimney(143)
  }
  const whole=layer==='village'
  if(layer==='west') sideElevation()
  else if(layer==='tiles') {
    if(market) tileRoof(124,13,48,9)
    else tileRoof(184,25,81,12)
    // Ambient occlusion in the valleys between the pitched roofs.
    const crest=market?13:24
    for(let i=0;i<(market?43:65);i++){
      const w=Math.round((market?.75:.84)*i)
      box('#230f3863',width/2-w,crest+i,2*w+12)
      box('#230f382a',width/2+w+12,crest+i,4)
    }
    if(!market) {
      const flue=kind===2?150:34
      for(let j=0;j<21;j++) box('#271c3c6b',flue+Math.round(.7*j)-8,22+j,23)
      for (const x of [34,150]) if(kind!==2||x<100){
        for(let j=0;j<30;j++) box('#271c3c5a',x-Math.floor(j/2),42+j,j+9)
      }
    }
  } else if(market){
    if(whole || layer==='facade'){
      walls(6,53,112,62)
      for(const i of [19,47,75]) post(i,76,8,31)
      box(ink,17,67,71,35)
      for(let i=0;i<22;i++) box(oak[r(2)],20+r(64),83,2,7)
      windowAt(100,77,7,18,false,1)
      if(!whole) box('#170f2b74',6,60,112,22)
    }
    if(whole) tileRoof(124,13,48,9)
    if(whole || layer==='gable'){
      gable(61,1,44,22,true)
      windowAt(61,25,6,15,false,0)
    }
    if(whole || layer==='ornaments'){
      awning()
      produce(18,100)
      lantern(11,84)
      cask(108,117)
      ivy(114,52,25,-1)
      vine(92,54,8)
      tradeSign(13,57)
    }
    if(layer==='dormers') {
      awning()
      tradeSign(13,10)
    }
  } else {
    if(whole || layer==='facade'){
      walls(10,91,164,62)
      for(const i of [53,124]) post(i,90,7,56)
    }
    if(whole){
      tileRoof(184,25,81,12)
      chimney(kind===2?150:34)
    }
    for(const i of [34,150]){
      if((whole||layer==='dormers') && (kind!==2 || i<100)){
        gable(i,32,70,19,true)
        windowAt(i,53,7,17,false,kind===2?0:1)
      }
      if(whole || layer==='facade') windowAt(i,107,10,22,true,kind===2?1:0)
    }
    if(whole || layer==='facade'){
      box('#29144939',11,89,162,12)
      box('#29144930',15,101,158,3)
    }
    if(whole || layer==='gable'){
      gable(92,1,92,42,false)
      if(kind===2) hayloft(92,61)
      else windowAt(92,61,10,21,false,1)
    }
    if(whole || layer==='facade'){
      for(const x of [68,111]){
        post(x,92,6,58)
        stonework(x-1,142,8,1,8)
      }
      door(92)
      for(const x of [63,121]) lantern(x,108)
    }
    if(whole || layer==='ornaments'){
      ivy(12,88,41,1)
      ivy(127,77,28,1)
      ivy(174,89,25,-1)
      vine(13,89,10)
      vine(125,87,7)
      pot(60,156,kind===2?0:2)
      pot(124,156,kind===2?0:2)
      if(kind===2) {
        harvest(16,151)
        harvest(145,152)
      } else {
        firewood(8,150)
        leaves(31,152,1)
        leaves(40,150,0)
        leaves(37,149,2)
        flower(34,148,1)
        leaves(164,150,2)
        leaves(171,149,1)
        leaves(175,146,2)
        flower(168,147,2)
      }
    }
  }
  // Bake tree shadows, grazing light and reflected sky into the stamp.
  // One tiny field per building is sampled at three spatial frequencies.
  const noise=Float32Array.from({length:64*64},()=>r(1024)/1024)
  function field(x:number,y:number) {
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
    const p=(a&63)+(b&63)*64, q=((a+1)&63)+(b&63)*64
    return (noise[p]*(1-u)+noise[q]*u)*(1-v)
      +(noise[(p+64)&4095]*(1-u)+noise[(q+64)&4095]*u)*v
  }
  const clamp=(v:number)=>Math.max(0,Math.min(1,v))
  const eave=market?55:89
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=4*(y*width+x)
    if(!rgba[i+3]) continue
    const edge=x/width
    const grit=field(x/1.5,y/1.5)-.5
    const leaf=field(x/5,y/3)
    const crown=field(x/17,y/9)*.58+leaf*.42+grit*.22
    const shade=clamp((crown-.43)*5)*clamp((Math.abs(edge-.46)-.18)*5)
    const sky=clamp((x*.65+y-eave)/width)
    const beam=clamp(1-Math.abs(x-.8*y+5)/46)
    const under=y>=eave ? clamp(1-(y-eave)/15) : 0
    const occlusion=.27*shade+.14*sky+.14*under
    const depth=grit*.16+leaf*.055
    const light=1+depth+.21*beam-occlusion
    rgba[i]=rgba[i]*light+beam*14+sky*2
    rgba[i+1]=rgba[i+1]*light+beam*9+sky*3+shade*3
    rgba[i+2]=rgba[i+2]*light+beam*5+sky*11+shade*10+under*4
  }
  ctx.putImageData(pixels,0,0)
  // Light through a few of the diamond panes and from the lamps.
  function shine(x:number,y:number,radius:number,color:string) {
    const gradient=ctx.createRadialGradient(x,y,0,x,y,radius)
    gradient.addColorStop(0,color)
    gradient.addColorStop(1,'#ff9e2700')
    ctx.fillStyle=gradient
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
  ctx.globalCompositeOperation='lighter'
  if((whole||layer==='ornaments') && market) {
    shine(11,89,10,'#ff922675')
    shine(57,36,13,'#d7e8f62e')
  } else if(whole||layer==='facade') {
    shine(63,113,13,'#ff922665')
    shine(121,113,13,'#ff922665')
    shine(90,36,10,'#ffce583c')
    for (const x of [34,150]) shine(x-4,120,14,kind===2?'#ff8b2757':'#ffc7752b')
  }
  ctx.globalCompositeOperation='source-over'
  if(panes.some(b=>b)){
    const mask=document.createElement('canvas')
    mask.width=width;mask.height=height
    const q=mask.getContext('2d')!,lit=q.createImageData(width,height)
    for(let i=0;i<panes.length;i++)if(panes[i]){
      const light=panes[i]
      lit.data.set([96+light*1.3,25+light*.98,8+light*light*.0026,255],i*4)
    }
    q.putImageData(lit,0,0)
    windows.set(canvas,mask)
  }
  buildings.set(key,canvas)
  return canvas
}
