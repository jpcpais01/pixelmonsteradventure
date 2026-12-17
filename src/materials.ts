import {H,atBridge} from './bounds'
import {canvas,random,rect,round,oval,line} from './pixels'
import type {Quad} from './mesh'
import {river,width} from './world'
import {flowerSheet,wildBeds,roomToGrow} from './landscape'
import {elevation} from './depth'
import {stone} from './props'
import {cover} from './biome'

// A half-pixel lip along sun-facing planes, recessed seams below them.
// The silhouette and the original plane colours stay on the native grid.
export function finishSurface(source:HTMLCanvasElement,leaves=false){
  const w=source.width,h=source.height
  const p=canvas(2*w,2*h)
  const src=source.getContext('2d')!.getImageData(0,0,w,h).data
  const out=p.createImageData(2*w,2*h),dst=out.data
  const tone=(k:number)=>src[k]*.28+src[k+1]*.59+src[k+2]*.13
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=(y*w+x)*4
    if(!src[k+3])continue
    const light=tone(k),t=8*(y*w*2+x)
    const edge=(i:number)=>src[i+3]?Math.max(0,Math.min(1,(light-tone(i)-8)/62)):0
    const top=edge(k-4*w),left=x?edge(k-4):0,bottom=edge(k+4*w),right=x<w-1?edge(k+4):0
    function mark(pos:number,value:number){
      dst[pos]=src[k]+value*1.14;dst[pos+1]=src[k+1]+value;dst[pos+2]=src[k+2]+value*.7;dst[pos+3]=src[k+3]
    }
    const ramp=leaves?.7:1
    mark(t,ramp*(16*top+9*left));mark(t+4,ramp*(10*top-7*right))
    mark(t+8*w,ramp*(7*left-9*bottom));mark(t+8*w+4,-ramp*(13*bottom+8*right))
    if(leaves&&light>85&&top>.25&&bottom>.25){
      mark(t+4,18);mark(t+8*w,5)
    }
  }
  p.putImageData(out,0,0)
  return p.canvas
}

// Small plant and bank cards are highly compressed in perspective. Filter
// these atlases once at upload, especially fine grass blades and stone rims.
export function filterDetail(source:HTMLCanvasElement){
  const w=source.width/2,h=source.height/2
  const p=canvas(w,h)
  p.imageSmoothingEnabled=true
  p.drawImage(source,0,0,w,h)
  return p.canvas
}

// A ribbon of stone, moss, reeds and waterline reflections follows each
// meander. The bank sits in front of the steep terrain triangles.
export function riverbanks(q:Quad){
  const s=random(402)
  const p=canvas(512,80)
  for(let n=0;n<8;n++){
    const u=n*64
    for(let i=0;i<64;i++){
      const v=round(14+1.6*Math.sin(i/6)+s()*2)
      rect(p,'#203d49',u+i,v,1,69-v)
      rect(p,'#23605a',u+i,v,1,60-v)
      rect(p,'#457747',u+i,v,1,20+s()*9)
      rect(p,'#80a843',u+i,v,1,6+s()*4)
      rect(p,'#597b38',u+i,v+6,1,4+s()*4)
    }
    for(let i=0;i<14;i++){
      const r=round(6+s()*6)
      const a=stone(i*59+n,r)
      p.drawImage(a,u+round(s()*53)-r,round(56+s()*13)-a.height)
    }
    for(let i=0;i<9;i++){
      const x=u+round(s()*54)+3,y=24+round(s()*9)
      const len=round(s()*18)+4
      for(let j=0;j<len;j++){
        const a=x+Math.sin(j*.24)*2
        rect(p,'#245239',a,y+j,3,2)
        if(j%4===0){
          rect(p,'#719c33',a-1,y+j,4,3)
          rect(p,'#b1ce4f',a-2,y+j,3)
        }
      }
      for(let j=0;j<4;j++){
        const u=x+s()*7,h=round(s()*10+6)
        line(p,'#2d6d42',u,y,u-2,y-h,2)
        line(p,'#94bf42',u,y-3,u-3,y-h)
        rect(p,'#dded85',u-4,y-h,2)
      }
    }
    for(let i=0;i<14;i++)rect(p,i%2?'#8ae6ce':'#4dbaac',u+round(s()*54),round(66+s()*7),round(s()*9))
  }
  for(const d of [-1,1]){
    for(let y=-H;y<H;y+=32){
      const edge=(a:number)=>river(a)+d*width(a)
      const uv=round(7*s())*64
      for(let i=0;i<4;i++){
        const v=y+8*i,w=v+8,a=edge(v),b=edge(w)
        // Both grassy banks sink below the estuary before it opens to sea.
        if(v>1224)continue
        const rise=(y:number)=>9-Math.max(0,y-1184)*.68
        q(p.canvas,[[a+d*8,v,rise(v)],[b+d*8,w,rise(w)],[b-d*10,w,-21],[a-d*10,v,-21]],[uv+16*i,0,16,80],d<0?.85:1)
      }
    }
  }

  // The cut bank has a flat grassy lip above its stony face. Each
  // patch projects out over the next so it never looks paper thin.
  const sod=canvas(256,48*5)
  for(let i=0;i<256;i++){
    const top=round(4+Math.sin(i*.142)*2+s()*3)
    const foot=round(34+Math.sin(i*.17)*3+s()*4)
    rect(sod,'#234941',i,top,1,foot-top+5)
    rect(sod,'#3b7047',i,top,1,foot-top)
  }
  for(let i=0;i<460;i++){
    const x=s()*256,y=9+s()*22
    const light=Math.floor(s()*4)
    const pal=['#2d593e','#396d42','#50803c','#608f37','#86ac3c','#acbe43','#d2dd70']
    rect(sod,pal[light],x,y,3+s()*7,4)
    rect(sod,pal[light+1],x,y-1,4,3)
    rect(sod,pal[light+2],x+1,y-2,3,2)
    if(i%3===0)rect(sod,pal[light+3],x,y-2,2)
  }
  for(let i=0;i<18;i++){
    sod.drawImage(stone(i*983,5+round(s()*6)),s()*250,11+s()*11)
  }
  // The river mouth and high streams have cooler moss. Recolour the
  // vegetation while preserving the original bank stone and gaps.
  const source=sod.getImageData(0,0,256,48)
  const cooler=sod.createImageData(256,48)
  for(let level=1;level<=4;level++){
    const src=source.data,dst=cooler.data
    for(let i=0;i<src.length;i+=4){
      const tint=Math.max(0,src[i+1]-src[i+2])*level/4
      dst[i]=src[i]-tint*.38
      dst[i+1]=src[i+1]-tint*.05
      dst[i+2]=src[i+2]+tint*.44
      dst[i+3]=src[i+3]
    }
    sod.putImageData(cooler,0,48*level)
  }
  for(const d of [-1,1])for(let y=-H;y<H;y+=6){
    if(atBridge(y,31)||y>1218)continue
    const x=river(y)+d*width(y),b=river(y+6)+d*width(y+6)
    const key=cover(x,y,river(y))
    const row=round(4*(((key>>>4)&15)+((key>>>16)&15)+.76*(((key>>>12)&15)+(key>>>24)))/15)
    // Keep the outer edge clear of the level field at low points.
    const h=(v:number)=>1.3+.89*Math.sin(v*.23)-Math.max(0,v-1184)*.61
    q(sod.canvas,[[x+d*17,y,h(y)],[b+d*17,y+6,h(y+6)],[b-d*4,y+6,h(y+6)-2],[x-d*4,y,h(y)-2]],
       [((y+H)/6%16)*16,row*48,16,48],d===1?.93:1)
  }

  // Irregular ledges stand proud of the bank. Part of each stone lies
  // beneath the surface so that the shallows lap around its silhouette.
  const ledges=canvas(384,96)
  for(let i=0;i<12;i++){
    const x=(i%6)*64,y=i<6?0:48
    const a=stone(i*94+327,13+i%5)
    ledges.drawImage(a,x+4,y-8,56,55)
    if(i%3!==1)for(let k=0;k<8;k++){
      const u=x+6+s()*14,v=y+34+s()*6,w=u-6+s()*12,h=8+s()*19
      line(ledges,'#294735',u,v,w,v-h,3)
      line(ledges,'#67a534',u,v-1,w,v-h,2)
      line(ledges,'#b3d94b',u-1,v-3,w-1,v-h)
      if(k%3===0){rect(ledges,'#783e28',w-1,v-h-5,3,7);rect(ledges,'#ffb464',w-1,v-h-5,1,5)}
    }
    for(let k=0;k<16;k++){
      rect(ledges,k%3?'#7ce4d0':'#e0ffde',x+5+round(s()*44),y+41+s()*4,2+round(s()*8))
    }
  }
  for(const d of [-1,1])for(let y=-714;y<711;y+=6+s()*11){
    const x=river(y)+d*(width(y)-3-s()*7)
    const w=4+s()*9,h=w*(1.3+s()*.8),i=round(s()*11)
    const z=-14.4
    q(ledges.canvas,[[x-w,y-5,z+h],[x+w,y-5,z+h],[x+w,y,z],[x-w,y,z]],
      [(i%6)*64,i<6?0:48,64,48],.7+s()*.26)
  }
}

// Small groups of flowers stand clear of the baked meadow, with individual
// stems and seed heads. Nearby clumps gain parallax as the camera moves.
export function wildflowers(q:Quad,walkable?:(x:number,y:number)=>boolean){
  const sheet=flowerSheet(),r=random(77191)
  for(const {x,y,w,k,form} of wildBeds()){
    const left=x-w*.5,right=x+w*.5
    if(!roomToGrow(x,y,w,walkable))continue
    const twist=3*r()-1.5,l=y-twist,t=y+twist
    const a=elevation(left,l)-2,b=elevation(right,t)-2,h=w*(.62+r()*.27)
    q(sheet,[[left,l-3,a+h],[right,t-3,b+h],[right,t,b],[left,l,a]],
      [64*form,48*k,64,48],.93+r()*.13)
  }
}
