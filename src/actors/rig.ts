import type {FlightPose} from '../flight'
import {choreography} from '../poses'

export type V=[number,number,number]
export type Ring=[number,number,number,number,number,string?]
export type Ascension='Sun'|'Moon'
export type State='idle'|'walk'|'attack'|'hit'|'ride'|'wings'|'crest'
export interface Motion {
  travel?:FlightPose
  state:State
  phase:number
  time:number
  blink:number
  hit:number
  bank:number
  skill:0|1|2|3
  a:ReturnType<typeof choreography>
}
const idle=choreography(-1,0,0,false)
export function motion(id:number,evo:boolean,state:State,time:number,skill:Motion['skill'],bank=0):Motion{
  const rate=id===3||id===12?18:id===4?26:id===8?16:id===10?12:8
  const cycle=state==='idle'?time*rate/16:state==='attack'?Math.min(1,time/.4):state==='hit'?Math.min(1,time/.16):time
  const tick=time*rate%(id===3||id===8?64:id===4?96:32)
  return {state,skill,time,bank,phase:(cycle%1)*Math.PI*2,
    blink:state==='idle'?Math.max(0,Math.min(1,1.65-Math.abs(tick-11.5)*2)):0,
    hit:state==='hit'?Math.sin(cycle*Math.PI)*(1.3-.6*cycle):0,
    a:state==='attack'&&id>=0&&skill<3?choreography(id,skill as 0|1|2,Math.min(15,cycle*16),evo):idle}
}
const {sin,cos,PI}=Math
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const unit=([x,y,z]:V):V=>{
  const k=1/(Math.hypot(x,y,z)||1)
  return [x*k,y*k,z*k]
}
const axes:V[]=[[1,0,0],[0,1,0],[0,0,1]]
export const maxBones=52
// Mesh space is local to the joint. Unlike a baked animation each instance
// needs only a palette of transforms, including attachments and cloth.
// A transition captures local joint angles, not the projected silhouette.
// Keep history on the individual walker, independent of the shared mesh.
export class Transition {
  private last=new Float32Array(maxBones*9)
  private start=new Float32Array(maxBones*9)
  private state?:State
  private elapsed=1
  private duration=1
  dt=0
  begin(state:State){
    if(this.state!==state){
      if(this.state){
        this.start.set(this.last)
        this.elapsed=0
        this.duration=state==='hit'?.04:state==='attack'?.075:.112
      }
      this.state=state
    }
    this.elapsed+=this.dt
    const t=Math.min(1,this.elapsed/this.duration)
    return t*t*(3-2*t)
  }
  sample(i:number,value:number,t:number){
    const from=this.start[i]
    let delta=value-from
    if(t<1&&i%9<3&&Math.abs(delta)>PI)delta=Math.atan2(sin(delta),cos(delta))
    return this.last[i]=t<1?from+delta*t:value
  }
}

export class Rig {
  bones:Bone[]=[]
  vertices:number[]=[]
  indices:number[]=[]
  colors:string[]=[]
  root=new Bone(this,null,0,0,0)
  constructor(readonly ascension?:Ascension){}
  ornament?:(m:Motion)=>void
  pose!:(m:Motion,transition?:Transition,t?:number)=>void
  matrices=new Float32Array(16*maxBones)
  update(m:Motion,out:Float32Array=this.matrices,transition?:Transition){
    const t=transition?.begin(m.state)??1
    this.pose(m,transition,t)
    this.ornament?.(m)
    for(const bone of this.bones)bone.update(out,bone.solved?undefined:transition,t)
    return out
  }
  material(color:string){
    const i=this.colors.indexOf(color)
    return i<0?this.colors.push(color)-1:i
  }
}
export class Bone {
  rx=0;ry=0;rz=0
  dx=0;dy=0;dz=0
  sx=1;sy=1;sz=1
  // IK chains blend their controls in the same history slots before
  // solving. Interpolating the resulting angles again would move the foot.
  solved=false
  readonly id:number
  constructor(private rig:Rig,private parent:Bone|null,private x:number,private y:number,private z:number){
    this.id=rig.bones.push(this)-1
    if(this.id>=maxBones)throw Error('Too many joints')
  }
  joint(x:number,y:number,z:number){return new Bone(this.rig,this,x,y,z)}
  update(out:Float32Array,transition:Transition|undefined,t:number){
    let {rx,ry,rz,dx,dy,dz,sx:width,sy:height,sz:length}=this
    if(transition){
      const offset=this.id*9
      rx=transition.sample(offset+0,rx,t)
      ry=transition.sample(offset+1,ry,t)
      rz=transition.sample(offset+2,rz,t)
      dx=transition.sample(offset+3,dx,t)
      dy=transition.sample(offset+4,dy,t)
      dz=transition.sample(offset+5,dz,t)
      width=transition.sample(offset+6,width,t)
      height=transition.sample(offset+7,height,t)
      length=transition.sample(offset+8,length,t)
    }
    const cx=cos(rx),cy=cos(ry),cz=cos(rz),sx=sin(rx),sy=sin(ry),sz=sin(rz)
    const i=this.id*16
    out[i]=cy*cz*width
    out[i+1]=sz*width
    out[i+2]=-sy*cz*width
    out[i+4]=(sy*sx-cy*sz*cx)*height
    out[i+5]=cz*cx*height
    out[i+6]=(cy*sx+sy*sz*cx)*height
    out[i+8]=(sy*cx+cy*sz*sx)*length
    out[i+9]=-cz*sx*length
    out[i+10]=(cy*cx-sy*sz*sx)*length
    out[i+12]=this.x+dx
    out[i+13]=this.y+dy
    out[i+14]=this.z+dz
    out[i+15]=1
    if(!this.parent)return
    const p=this.parent.id*16
    for(let j=i;j<i+16;j+=4){
      const x=out[j],y=out[j+1],z=out[j+2]
      for(let k=0;k<3;k++)out[j+k]=out[p+k]*x+out[p+4+k]*y+out[p+8+k]*z+out[p+12+k]*out[j+3]
    }
  }
  private vertex(p:V,n:V,mat:number){
    return this.rig.vertices.push(...p,...n,this.id,mat)/8-1
  }
  // Each cross section has its own centre and two radii. Derive smooth
  // normals from adjacent rings, preserving sharp material breaks and tips.
  private sweep(color:string,rings:Ring[],u:V,v:V,sides:number,flat:boolean,rotation=0,caps=true){
    const last=rings.length-1
    const normal=cross(u,v)
    const positions:V[][]=[],normals:V[][]=[]
    const centers=rings.map(([x,y,z]):V=>[x,y,z])
    const dir=sub(centers[last],centers[0])
    const sign=Math.sign(dir[0]*normal[0]+dir[1]*normal[1]+dir[2]*normal[2])||1
    for(let j=0;j<=last;j++){
      const row:V[]=[]
      const [x,y,z,ra,rb]=rings[j]
      for(let i=0;i<sides;i++){
        const angle=i*2*PI/sides+rotation
        const a=cos(angle)*ra,b=sin(angle)*rb
        row.push([x+a*u[0]+b*v[0],y+a*u[1]+b*v[1],z+a*u[2]+b*v[2]])
      }
      positions.push(row)
    }
    const tangent=(k:number,i:number)=>sub(positions[k][(i+1)%sides],positions[k][(i+sides-1)%sides])
    if(!flat)for(let j=0;j<=last;j++){
      const row:V[]=[]
      for(let i=0;i<sides;i++){
        const t=tangent(j,i)
        const along=sub(positions[Math.min(j+1,last)][i],positions[Math.max(0,j-1)][i])
        const n=cross(t,along)
        row.push(Math.hypot(...n)<1e-8?normal.map(a=>a*sign*(j===0?-1:1)) as V:unit(n).map(a=>a*sign) as V)
      }
      normals.push(row)
    }
    const idx=this.rig.indices
    let previous=-1,previousColor=-1
    const row=(j:number,mat:number)=>{
      for(let i=0;i<sides;i++)this.vertex(positions[j][i],normals[j][i],mat)
      return this.rig.vertices.length/8-sides
    }
    for(let j=0;j<last;j++){
      const mat=this.rig.material(rings[j][5]??color)
      if(!flat){
        const a=previousColor===mat?previous:row(j,mat)
        const b=row(j+1,mat)
        previous=b;previousColor=mat
        for(let i=0;i<sides;i++){
          const k=(i+1)%sides
          idx.push(a+i,a+k,b+i,b+i,a+k,b+k)
        }
      }else for(let i=0;i<sides;i++){
        const k=(i+1)%sides
        const a=positions[j][i],b=positions[j][k],c=positions[j+1][i],d=positions[j+1][k]
        const n=unit(cross(sub(d,a),sub(c,b))).map(x=>x*sign) as V
        const s=this.vertex(a,n,mat)
        this.vertex(b,n,mat);this.vertex(c,n,mat);this.vertex(d,n,mat)
        idx.push(s,s+1,s+2,s+2,s+1,s+3)
      }
    }
    if(!caps)return
    for(const j of [0,last]){
      if(!rings[j][3]||!rings[j][4])continue
      const mat=this.rig.material(rings[j][5]??color)
      const n=normal.map(a=>a*sign*(j===0?-1:1)) as V
      const s=this.rig.vertices.length/8
      for(const p of positions[j])this.vertex(p,n,mat)
      for(let i=2;i<sides;i++)idx.push(s,s+i-1,s+i)
    }
  }
  loft(color:string,axis:'x'|'y'|'z',rings:Ring[],sides=10,flat=false){
    this.sweep(color,rings,axes[axis==='x'?1:0],axes[axis==='z'?1:2],sides,flat)
  }
  ball(color:string,x:number,y:number,z:number,rx:number,ry:number,rz:number,segments=10){
    const rows=Math.max(4,Math.round(segments/4)*2)
    const rings:Ring[]=[]
    for(let j=0;j<=rows;j++){
      const t=PI*j/rows,a=j===0||j===rows?0:sin(t)
      rings.push([x,y-ry*cos(t),z,rx*a,rz*a])
    }
    this.loft(color,'y',rings,segments)
  }
  // A continuous metal rim, open at the centre, facing along +z.
  hoop(color:string,x:number,y:number,z:number,r:number,width:number,segments=16){
    const rings:Ring[]=[]
    for(let i=0;i<=6;i++){
      const angle=i%6*PI/3
      const radius=r+width*cos(angle)
      rings.push([x,y,z+width*sin(angle),radius,radius])
    }
    this.sweep(color,rings,axes[0],axes[1],segments,true,0,false)
  }
  gem(color:string,x:number,y:number,z:number,rx:number,ry:number,rz:number){
    this.loft(color,'y',[[x,y-ry,z,0,0],[x,y,z,rx,rz],[x,y+ry,z,0,0]],4,true)
  }
  tube(color:string,a:V,b:V,radius:number,endRadius=radius,sides=8,flat=false){
    const axis=unit(sub(b,a))
    const u=unit(cross(axis,axes[Math.abs(axis[1])>.9?0:1]))
    this.sweep(color,[[...a,radius,radius],[...b,endRadius,endRadius]],u,cross(axis,u),sides,flat)
  }
}
