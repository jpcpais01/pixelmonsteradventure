import {buildModel} from './cast'
import {palette} from './ink'
import {motion,maxBones,type Ascension,type Motion,type Rig,type State} from './rig'

// Render the same articulated creature meshes if WebGL2 is unavailable.
// Only the first encounter with a given direction/frame pays this cost.
// The result enters the regular cropped sprite LRU, including its outline.
type Mesh={rig:Rig,colors:Uint32Array,ink:Uint32Array,projected:Float32Array}
const meshes=new Map<number,Mesh>()
let depth=new Float32Array(0)
const {min,max,ceil,floor,cos,sin,sqrt}=Math
const normalScale=new Float32Array(maxBones*16)

export function prepareMesh(rig:Rig):Mesh{
  const colors=new Uint32Array(palette(rig.colors).buffer)
  // Two contour tones per material, as in the GPU resolve pass.
  const ink=new Uint32Array(colors.length)
  for(let m=0;m<colors.length;m+=6)for(let k=0;k<=1;k++){
    let c=0xff000000
    for(let i=0;i<3;i++){
      const shade=(colors[m]>>>(i*8))&255,lit=(colors[m+1]>>>(i*8))&255
      const dark=[19,14,35][i]*.45+shade*.55
      c|=Math.round(k?dark*.74+lit*.26:dark)<<(i*8)
    }
    ink[m+k]=c
  }
  return {rig,colors,ink,projected:new Float32Array(rig.vertices.length/2)}
}

export function rasterPose(id:number,evo:boolean,d:number,state:State,frame:number,skill:Motion['skill'],
  data:Uint32Array,size:number,ox:number,oy:number,ascension?:Ascension,skin=0,wings=false){
  const key=id*64+Number(evo)+2*Number(wings)+(ascension==='Sun'?4:ascension==='Moon'?8:0)+16*skin
  let mesh=meshes.get(key)
  if(!mesh){
    mesh=prepareMesh(buildModel(id,evo,wings,undefined,undefined,ascension,skin))
    if(meshes.size>=24)meshes.delete(meshes.keys().next().value!)
  }else meshes.delete(key)
  meshes.set(key,mesh)
  const time=state==='idle'?(frame===16?11.5:frame)/(id===3||id===12?18:id===4?26:id===8?16:id===10?12:8):
    state==='hit'?frame*.02:state==='attack'?frame*.025:frame/16
  return rasterMesh(mesh,motion(id,evo,state,time,skill),d,data,size,ox,oy)
}

export function rasterMesh(mesh:Mesh,pose:Motion,d:number,data:Uint32Array,size:number,ox:number,oy:number){
  const {rig,colors,ink,projected:p}=mesh
  const m=rig.update(pose)
  const s=cos(d*Math.PI/8),c=sin(d*Math.PI/8)
  const v=rig.vertices,indices=rig.indices
  if(depth.length<data.length)depth=new Float32Array(data.length)
  depth.fill(-Infinity,0,data.length)
  let left=size,top=size,right=0,bottom=0
  // Correct the normal for nonuniform scaling once per bone. This matters
  // for compressing irises, opening armor and the rotating dynamo.
  for(let i=0;i<rig.bones.length*16;i+=4){
    normalScale[i]=1/max(.0001,m[i]**2+m[i+1]**2+m[i+2]**2)
  }
  for(let k=0;k<v.length;k+=8){
    const i=v[k+6]*16,x=v[k],y=v[k+1],z=v[k+2],j=k/2
    const a=m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12]
    const b=m[i+1]*x+m[i+5]*y+m[i+9]*z+m[i+13]
    const f=m[i+2]*x+m[i+6]*y+m[i+10]*z+m[i+14]
    const forward=f*s-a*c
    p[j]=ox+2*(a*s+f*c)
    p[j+1]=oy-1.782*b+.908*forward
    p[j+2]=.454*b+.891*forward
    const nx=v[k+3]*normalScale[i],ny=v[k+4]*normalScale[i+4],nz=v[k+5]*normalScale[i+8]
    const u=m[i]*nx+m[i+4]*ny+m[i+8]*nz
    const h=m[i+1]*nx+m[i+5]*ny+m[i+9]*nz
    const w=m[i+2]*nx+m[i+6]*ny+m[i+10]*nz
    const len=1/sqrt(max(.00001,u*u+h*h+w*w))
    const X=(u*s+w*c)*len,Y=h*len,Z=(w*s-u*c)*len
    const sun=.757*(Y-.672*X-.544*Z)
    const finish=colors[6*v[k+7]]>>>24
    if(finish===255){
      p[j+3]=4.15+sun*.55+Y*.65
      continue
    }
    const edge=.454*Y+.891*Z,gloss=-.52*X+.764*Y+.382*Z
    let level=2.72+sun*1.12+Y*.83+Z*.63+max(0,-Y)*.43
    if(finish===128)level+=(gloss>.78?1.45:0)-(gloss>.52 ? .42 : 0)+(Y>.84 ? .45 : 0)
    if(gloss>.952)level+=.68
    if(edge<.32&&Y<.15)level-=.83
    if(X>.55&&Y>.3&&edge<.48)level+=1.2
    p[j+3]=level
  }
  for(let k=0;k<indices.length;k+=3){
    const a=indices[k]*4,b=indices[k+1]*4,c=indices[k+2]*4
    const ax=p[a],ay=p[a+1],bx=p[b]-ax,by=p[b+1]-ay,cx=p[c]-ax,cy=p[c+1]-ay
    const det=bx*cy-cx*by
    if(Math.abs(det)<.001)continue
    const l=max(1,ceil(min(ax,p[b],p[c]))),r=min(size-2,floor(max(ax,p[b],p[c])))
    const t=max(1,ceil(min(ay,p[b+1],p[c+1]))),bottomRow=min(size-2,floor(max(ay,p[b+1],p[c+1])))
    const mat=v[2*a+7]*6
    const inverse=1/det
    for(let y=t;y<=bottomRow;y++)for(let x=l;x<=r;x++){
      const u=((x-ax)*cy-(y-ay)*cx)*inverse,w=(bx*(y-ay)-by*(x-ax))*inverse,h=1-u-w
      if(min(u,w,h)<-.001)continue
      const z=h*p[a+2]+u*p[b+2]+w*p[c+2],index=y*size+x
      if(z<=depth[index])continue
      depth[index]=z
      const light=h*p[a+3]+u*p[b+3]+w*p[c+3]
      // A temporary material and five fractional bits of lighting in the
      // output buffer avoid additional full-frame allocations.
      data[index]=(mat<<8)|min(255,max(0,Math.round(light*32)))
      left=min(left,x-1);right=max(right,x+1);top=min(top,y-1);bottom=max(bottom,y+1)
    }
  }
  // Resolve only the visible surface. Depth jumps darken creases and
  // exposed edges borrow their outline from the adjoining material.
  for(let y=top+1;y<bottom;y++)for(let x=left+1;x<right;x++){
    const i=y*size+x,d=depth[i]
    if(d===-Infinity)continue
    const mat=data[i]>>>8,level=(data[i]&255)/32
    let ao=0,crease=false
    for(let j=0;j<4;j++){
      const a=i+(j===0?-1:j===1?1:j===2?-size:size)
      const delta=depth[a]-d
      if(delta===-Infinity)data[a]=ink[mat+(level>4?1:0)]
      else if(delta>.5){
        if(delta<7)ao+=.18
        if(delta>2.35)crease=true
      }
    }
    const shade=(colors[mat]>>>24)===255?level:level-ao-(crease ? .89 : 0)
    data[i]=colors[mat+min(5,max(0,floor(shade)))]|0xff000000
  }
  return {left,right,top,bottom}
}
