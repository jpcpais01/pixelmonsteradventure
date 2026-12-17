import {shore,lavender} from './coast'
import {skyShader} from './lighting'
import {canvas,random,rect,oval,type Ctx} from './pixels'
import {cover,turf,coastal,variation} from './biome'
import {H,W,mapHeight,mapWidth,road,river,width,type World,type Point} from './world'
import {cs,sn,focal,elevation,tilt,type Lens} from './depth'

const {sin,cos,min,max,abs,round,sqrt}=Math
const pitch=32,rows=24,columns=16
const palettes=[
  '20482e 326036 4a8038 6e9a36 91b33a b3cc4b dbe264 f9f299',
  '5c4232 805730 a3722b c18b2c dea433 f2c34c f6db71 fff2ac',
  '143d37 1e5646 327252 4e8d58 6ea961 90c36b afdb86 ddf9aa',
  '154839 1b6250 25804b 429c4d 60b951 8acd5a b8e670 ebf6a0',
  '28502c 3e7131 5d8d2c 80a933 9ac636 bdd94c ddeb6c faf69a',
  '36462d 526631 72832d 929c31 afb538 cad152 e6e36b f8f4ad',
  '48452e 6e602d 917c2c ae942e c5ac36 e2c44b f5df69 fdf3a3',
  '1a4436 285d40 3b7546 588f50 7fac55 9bc760 c5da7d eef5b5',
  '1a4042 2b565b 417174 609388 7ea99b a6c9ac cbe0c3 f4f6db',
  '5c352b 81442c 9f552e ba6c2f d5893a eaa64d f9cb6b fff3ac',
  '16403a 1a5d4e 257b5b 3f9661 60b071 89c77b bfe78b f2fcb2',
].map(p=>p.split(' ').map(c=>'#'+c))

// One sprig has a dark folded side, a broad face and a narrow lit edge.
// Layer the mature blades behind the new shoots. Open gaps remain between tips.
function grassArt(){
  const p=canvas(columns*pitch,rows*palettes.length)
  for(const [biome,colors] of palettes.entries()){
    const s=random(973)
    for(let k=0;k<columns;k++){
      const x0=k*pitch+16,y0=biome*rows+22
      // Narrow upright spikes, loose drooping grasses and tiny clover
      // rosettes naturally break up the repeating fans in a dense stand.
      const kind=k%5
      const tuft=kind===1 ? .59 : kind===3 ? .9 : 1
      const draw=(angle:number,h:number,root:number,size:number,tone:number)=>{
        const arc=(s()-.5)*10
        for(let i=0;i<=h;i++){
          const t=i/h
          const x=max(x0-14,min(x0+14,root+angle*t*t+arc*t*(1-t)))
          const w=round(size*(1-.5*t-.49*t*t))
          const v=y0-i
          const c=min(6,max(1,Math.floor(t*4.6+tone)))
          rect(p,colors[c-1],x-w,v,w*2+1)
          rect(p,colors[c],x-w,v,max(1,w*2))
          if(w>0||t>.84)rect(p,colors[min(c+1,7)],x-w,v)
          if(w>1&&t<.75)rect(p,colors[c-1],x+1,v)
        }
      }
      oval(p,colors[0],x0,y0-1,8,1)
      const lean=(s()-.5)*11
      const blades=kind===1?10:kind===4?5:7
      for(let j=0;j<blades;j++){
        const d=j*2/(blades-1)-1,root=x0+round(d*6*tuft+s()*3-1.5)
        const h=round((.64+s()*.36)*(21-abs(d)*(kind===1?5:10)))
        const taper=kind===1 ? .86 : kind===4 ? 1.86 : 1.32
        draw(d*(4+s()*3)*tuft+lean*(1-abs(d)*.7),h,root,taper+s()*.91,s()*1.3+.2)
      }
      for(let j=0;j<5;j++){
        const d=(j-2)/2
        draw(d*(6+s()*3),round(5+s()*7),x0+round(d*4),1.2+s(),s()*.9+.7)
      }
      if(kind===3){
        for(let j=0;j<8;j++){
          const x=x0-10+s()*20,y=y0-3-s()*7
          oval(p,colors[1],x,y,3,2)
          oval(p,colors[j%2?4:5],x,y-1,2,1)
          rect(p,colors[6],x-1,y-2,2)
          rect(p,colors[3],x,y-1)
        }
      }else if(k===7||k===11||k===14){
        const side=k===7?-1:1
        for(let j=0;j<=20;j++){
          const u=x0+side*(j*.44+sin(j*.21)),v=y0-j
          rect(p,colors[j>13?5:3],u,v)
          if(j<15)continue
          rect(p,'#a16e36',u,v,2,2)
          rect(p,j>18?'#fff5b4':'#ffce6b',u-(j%2),v,2)
        }
      }
    }
  }
  return p.canvas
}

type Tuft={
  x:number,y:number,z:number,u:number,d:number,w:number,h:number,
  uvX:number,uvY:number,light:number,phase:number,
  dx:number,dy:number,vx:number,vy:number,targetX:number,targetY:number,release:number,
  offset:number,stamp:number,
}

function scatter(world:World,ground:Ctx){
  const s=random(8234191),tufts:Tuft[]=[]
  // Sample the painted light map once, including cast shadows of buildings.
  const small=canvas(mapWidth/4,mapHeight/4)
  small.imageSmoothingEnabled=true
  small.drawImage(ground.canvas,0,0,mapWidth/4,mapHeight/4)
  const ambient=small.getImageData(0,0,mapWidth/4,mapHeight/4).data
  function plant(x:number,y:number,energy:number){
    const edge=road(x,y)
    if(x>900&&(x>shore(y)-53||lavender(x,y)>.33))return
    if(edge<4||abs(x-river(y))<width(y)+17||!world.walkable(x,y))return
    const verge=min(1,(edge+3)/19)
    const field=abs(x)>350||y>180||y< -160
    const h=(6+energy*14)*(.82+s()*.37)*verge*(field?1:.87)
    if(h<4)return
    const w=h*(1.04+s()*.59)
    const i=((x+W>>2)+(y+H>>2)*(mapWidth/4))*4
    const l=ambient[i+1]*.76+ambient[i]*.24
    const light=min(1.13,max(.58,.42+l*.004))*(.9+s()*.17)
    const phase=s()*Math.PI*2
    const biome=coastal(x,y)>variation(x,y)?(s()<.55?4:7):turf(cover(x,y,river(y)),s())
    // Pockets of related forms follow the local changes in moisture.
    const variant=variantAt(x,y,s())
    const uvX=pitch*variant,uvY=rows*biome
    if(abs(x+662)<=19&&y>=-54&&y<=0)return
    const z=elevation(x,y)
    tufts.push({x,y,z,u:cs*x-sn*y,d:sn*x+cs*y,w,h,uvX,uvY,light,phase,
      dx:0,dy:0,vx:0,vy:0,targetX:0,targetY:0,release:0,offset:-1,stamp:0})
    ground.globalAlpha=.16
    oval(ground,'#173440',x+W+h*.23,y+H+1,w*.38,h*.19)
    ground.globalAlpha=.24
    oval(ground,'#173733',x+W,y+H,w*.26,h*.11)
  }
  function variantAt(x:number,y:number,n:number){
    const area=sin(x*.058+y*.034)+cos(y*.078-x*.047)
    return n<.44?Math.floor(n*columns/.44):
      min(15,max(0,round((area+2)*3.3+(n-.44)*4)))
  }
  ground.save()
  const cluster=(x:number,y:number,rx:number,ry:number,n:number,tall:number)=>{
    const lean=(s()-.5)*.8
    for(let i=0;i<n;i++){
      const a=s()*Math.PI*2,r=sqrt(s())
      const u=rx*r*cos(a),v=ry*r*sin(a)
      const bend=sin(u*.082+x*.17)*ry*.23
      plant(round(x+u),round(y+v+u*lean+bend),tall*(1-r*r*.65)*(.56+s()*.65))
    }
  }
  for(let i=0;i<1820;i++){
    const x=s()*(W+800)-W+100,y=s()*(2*H-200)-H+100
    const field=abs(x)>350||y>180||y< -160
    const tall=field&&s()<.48
    const r=tall?36+s()*37:16+s()*30
    cluster(x,y,r,r*.61,tall?round(r*r*.017):round(r*r*.011),tall ? .96 : .61)
  }
  for(let i=0;i<6100;i++)plant(round(s()*(W+800)-W+100),round(s()*(2*H-200)-H+100),s()*.4)
  for(let i=0;i<445;i++)cluster(907+s()*748,s()*(2*H-200)-H+100,48,29,25,.75)
  for(const [x,y,rx,ry,n] of [[-198,65,41,12,17],[-89,63,38,19,21],
    [76,61,23,20,19],[109,113,36,22,25],[160,73,22,25,11],
    [-65,132,34,36,41],[54,167,43,33,45],[-112,-38,30,12,15],
    [111,-40,34,10,12],[376,36,45,22,31]]){
    cluster(x,y,rx,ry,n,.84)
  }
  ground.restore()
  // Fixed camera azimuth means root order stays valid during travel.
  tufts.sort((a,b)=>a.d-b.d)
  return tufts
}

// Each pair of vertices shares its wind coefficients. A dot product with
// the four global oscillators animates the whole stand, without streaming
// new mesh positions for thousands of untouched roots each frame.
const windVertex=`
attribute vec3 position;
attribute vec2 tex;
attribute float light;
attribute vec4 drift;
uniform vec3 focus;
uniform vec4 view; // width, height, sin(pitch), cos(pitch)
uniform vec4 wind;
varying vec3 site;
varying vec2 uv;
varying float shade;
varying float haze;
void main(){
  float sway=dot(drift,wind);
  vec3 r=position-focus;
  float depth=dot(r.xy,vec2(${sn},${cs}));
  float u=dot(r.xy,vec2(${cs},${-sn}))+sway;
  float nearward=depth*view.w+r.z*view.z;
  gl_Position=vec4(2.0*vec2(u,r.z*view.w-depth*view.z)/view.xy,
    0.32-nearward/660.0,1.0-nearward/${focal}.0);
  uv=tex;
  site=position+vec3(${cs},${-sn},0.)*sway;
  shade=light*(1.+sway*.026);
  haze=clamp((-nearward-55.)*.00057,0.,.56);
}`
const paintShader=`
precision highp float;
${skyShader}
varying vec2 uv;
varying float shade;
varying float haze;
uniform sampler2D atlas;
void main(){
 vec4 c=texture2D(atlas,uv);
 if(c.a<.025)discard;
 vec3 tint=mix(c.rgb*shade/c.a,vec3(.59,.77,.82),haze);
 gl_FragColor=vec4(skyLight(tint,1.)*c.a,c.a);
}`
const restoreShader=`
precision highp float;
uniform sampler2D still;
uniform vec2 pixel;
void main(){
 gl_FragColor=texture2D(still,gl_FragCoord.xy*pixel);
}`

/** Two articulated sections per clump share one atlas, index buffer and
 * draw call. Only visible clumps are streamed, keeping the draw list compact. */
export class Grass{
  private readonly art=grassArt()
  private readonly tufts:Tuft[]
  private readonly visible:Tuft[]=[]
  private readonly near:Tuft[]=[]
  private readonly cells=new Map<number,Tuft[]>()
  private readonly recovering=new Set<Tuft>()
  private readonly centers:Float32Array
  private readonly anchor={pitchSin:tilt,x:Infinity,y:0,z:0,w:0,h:0}
  private frame=0
  private rebuilt=false
  private readonly wind=new Float32Array(4)
  private readonly drift:Float32Array
  private readonly windBuffer:WebGLBuffer
  private readonly data:Float32Array
  private readonly texture:WebGLTexture
  private readonly still:WebGLTexture
  private readonly buffer:WebGLBuffer
  private readonly index:WebGLBuffer
  private readonly programs:{program:WebGLProgram,focus:WebGLUniformLocation,size:WebGLUniformLocation,wind:WebGLUniformLocation,drift:number}[]
  private readonly pixel:WebGLUniformLocation
  private count=0
  private last=0
  private cacheW=0
  private cacheH=0
  private viewport={pitchSin:tilt,pitchCos:tilt,x:0,y:0,z:0,w:0,h:0}
  cached=false
  constructor(private gl:WebGLRenderingContext,world:World,ground:Ctx,compile:(fragment:string,vertex?:string)=>WebGLProgram){
    this.tufts=scatter(world,ground)
    this.centers=new Float32Array(this.tufts.length*7)
    let m=0
    for(const a of this.tufts){
      this.centers[m++]=a.u;this.centers[m++]=a.d;this.centers[m++]=a.z
      const key=(a.u>>6)+64*(a.d>>6)
      const cell=this.cells.get(key)
      if(cell)cell.push(a)
      else this.cells.set(key,[a])
      const gust=a.x*.041+a.y*.029,flutter=a.y*.047+a.phase
      const strength=a.h*(.85+.22*cos(a.phase))
      const x=sin(gust)*.111*strength,y=cos(gust)*.111*strength
      const u=sin(flutter)*.056*strength,v=cos(flutter)*.056*strength
      this.centers[m++]=x;this.centers[m++]=y;this.centers[m++]=u;this.centers[m++]=v
    }
    const capacity=min(10922,this.tufts.length)
    this.drift=new Float32Array(capacity*6*4)
    this.windBuffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.windBuffer)
    gl.bufferData(gl.ARRAY_BUFFER,this.drift.byteLength,gl.DYNAMIC_DRAW)
    this.data=new Float32Array(capacity*6*6)
    const indices=new Uint16Array(capacity*12)
    for(let j=0;j<capacity;j++){
      const n=j*6
      indices.set([n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4,n+3,n+5,n+4],j*12)
    }
    this.index=gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
    this.buffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW)
    this.programs=[paintShader,restoreShader].map(shader=>{
      const program=compile(shader,windVertex)
      return {program,focus:gl.getUniformLocation(program,'focus')!,size:gl.getUniformLocation(program,'view')!,
        wind:gl.getUniformLocation(program,'wind')!,drift:gl.getAttribLocation(program,'drift')}
    })
    this.pixel=gl.getUniformLocation(this.programs[1].program,'pixel')!
    const create=(filter:number)=>{
      const texture=gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      return texture
    }
    this.still=create(gl.NEAREST)
    this.texture=create(gl.LINEAR)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.art)
  }
  private actors:{u:number,d:number,r:number,force:number}[]=[]
  private respond(a:Tuft,time:number,dt:number){
    let pressure=0,tx=0,ty=0
    for(let i=0;i<this.actors.length;i++){
      const actor=this.actors[i]
      const x=a.u-actor.u,y=a.d-actor.d
      const r=actor.r+a.w*.17
      if(abs(x)>r||abs(y)>r)continue
      const d=sqrt(x*x+y*y)
      const v=min(1,max(0,(r-d)*1.53/r))
      const force=v*v*(3-2*v)*actor.force
      if(force<=pressure)continue
      // Start from the blade's natural lay if a foot lands at its root.
      tx=d>.01?x/d:cos(a.phase)
      ty=d>.01?y/d:sin(a.phase)
      pressure=force
    }
    if(pressure>.004){
      // Friction holds the first direction of travel until the foot clears
      // the plant. Decrease pressure smoothly as the heel lifts away.
      const old=sqrt(a.targetX*a.targetX+a.targetY*a.targetY)
      if(old>0&&time-dt<a.release){
        const weight=max(pressure,old-dt*3.4)/old
        a.targetX*=weight;a.targetY*=weight
      }else{
        a.targetX=tx*pressure;a.targetY=ty*pressure
      }
      a.release=time+.055
    }
    const pressed=a.release>time
    if(!pressed){
      a.targetX=a.targetY=0
      if(abs(a.dx)+abs(a.dy)+abs(a.vx)+abs(a.vy)<.003){
        a.dx=a.dy=a.vx=a.vy=0
        return
      }
    }
    // A stiff contact spring and a gentler underdamped recovery.
    const n=Math.ceil(dt*100),step=dt/n
    const k=pressed?680:148,drag=Math.exp(-(pressed?35:13.6)*step)
    for(let i=0;i<n;i++){
      a.vx=(a.vx+k*(a.targetX-a.dx)*step)*drag
      a.vy=(a.vy+k*(a.targetY-a.dy)*step)*drag
      a.dx+=a.vx*step;a.dy+=a.vy*step
    }
  }

  private pose(a:Tuft){
    const data=this.data
    const push=min(1,a.dx*a.dx+a.dy*a.dy)
    // Keep an upright base at full compression. Both segments stay
    // monotone in screen space, even with an impulse towards the camera.
    const sway=a.h*.56*a.dx,depth=a.h*.095*a.dy
    const wx=a.w*.5*cs,wy=-a.w*.5*sn
    const u=a.uvX/this.art.width,v=a.uvY/this.art.height
    const dx=sway*cs+depth*sn,dy=depth*cs-sway*sn
    const light=a.light*(1-push*.1)
    let n=a.offset
    for(let k=0;k<3;k++){
      const t=k*.5,s=t*(.36+.64*t)
      const x=a.x+dx*s,y=a.y+dy*s
      const height=a.z-1+a.h*(t-push*(k===1 ? .20 : .46*t))
      const texY=v+(1-t)/palettes.length
      data[n++]=x-wx;data[n++]=y-wy;data[n++]=height
      data[n++]=u;data[n++]=texY;data[n++]=light
      data[n++]=x+wx;data[n++]=y+wy;data[n++]=height
      data[n++]=u+1/columns;data[n++]=texY;data[n++]=light
    }
  }

  private cull(){
    const l=this.viewport,old=this.anchor
    // An apron beyond the visible frustum absorbs small camera moves.
    // Rebuild only after the combined camera/height shift uses it up.
    if(l.w===old.w&&l.h===old.h&&abs(l.x-old.x)+abs(l.y-old.y)+abs(l.z-old.z)+700*abs(l.pitchSin-old.pitchSin)<19)return
    Object.assign(old,l)
    this.rebuilt=true
    const cameraX=l.x*cs-l.y*sn,cameraY=l.x*sn+l.y*cs
    for(const a of this.visible)a.offset=-1
    this.visible.length=0
    const field=this.centers,b=this.drift
    let m=0
    for(let i=0;i<field.length;i+=7){
      const d=field[i+1]-cameraY,z=field[i+2]-l.z,f=1-(d*l.pitchCos+z*l.pitchSin)/focal
      if(f<=0||abs(field[i]-cameraX)>.5*l.w*f+66||abs(d*l.pitchSin-z*l.pitchCos)>.5*l.h*f+66)continue
      if(m+24>b.length)break
      const a=this.tufts[i/7]
      a.offset=this.visible.length*36
      this.visible.push(a)
      this.pose(a)
      const x=field[i+3],y=field[i+4],u=field[i+5],v=field[i+6]
      for(let j=0;j<6;j++){
        const w=j<2 ? 0 : j<4 ? .34 : 1
        b[m++]=x*w;b[m++]=y*w;b[m++]=u*w;b[m++]=v*w
      }
    }
    const gl=this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER,this.windBuffer)
    if(m)gl.bufferSubData(gl.ARRAY_BUFFER,0,b.subarray(0,m))
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    this.count=m/2
  }

  // The hero and a distant herd can be at opposite ends of the sorted
  // buffer. Merge adjacent dirty pages without uploading the meadow between.
  private pages=new Uint8Array(Math.ceil(10922/32))
  private prepare(time:number,actors:readonly Point[],low:boolean){
    const dt=min(.08,max(.001,time-this.last))
    this.last=time
    let j=0
    for(const a of actors){
      // A flying creature disturbs just the tips of the grass.
      const id=(a as {mon?:{id:number}}).mon?.id
      const p=this.actors[j]??(this.actors[j]={u:0,d:0,r:0,force:1})
      p.u=a.x*cs-a.y*sn;p.d=a.x*sn+a.y*cs
      const wave=(a as {shock?:number}).shock
      p.r=wave!==undefined?12+wave*29:j===0?10:9
      p.force=wave!==undefined?1.35*(1-wave):id===3||id===4||id===8||id===10||id===12||id===16||id===17||id===19||id===20 ? .33 : id===2 ? .64 : 1
      j++
    }
    this.actors.length=j
    if(low)this.wind.fill(0)
    else{
      this.wind[0]=cos(time*2.15);this.wind[1]=-sin(time*2.15)
      this.wind[2]=cos(time*3.1);this.wind[3]=-sin(time*3.1)
    }
    // Query only cells touching a foot or shock. The frame stamp prevents
    // duplicate pressure when animals crowd into the same patch.
    const stamp=++this.frame
    this.near.length=0
    for(const actor of this.actors){
      const x0=(actor.u-48)>>6,x1=(actor.u+48)>>6
      const y0=(actor.d-48)>>6,y1=(actor.d+48)>>6
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const cell=this.cells.get(x+64*y)
        if(!cell)continue
        for(const a of cell){
          const du=abs(a.u-actor.u),dd=abs(a.d-actor.d)
          if(a.offset<0||du>48||dd>48)continue
          if(dd<actor.r+8&&du<actor.r+8)this.recovering.add(a)
          if(a.stamp!==stamp){a.stamp=stamp;this.near.push(a)}
        }
      }
    }
    const full=this.rebuilt,block=36*32,pages=this.pages
    let start=pages.length,end=-1
    this.rebuilt=false
    for(const a of this.recovering){
      const x=a.dx,y=a.dy
      this.respond(a,time,dt)
      if(!a.dx&&!a.dy&&!a.vx&&!a.vy)this.recovering.delete(a)
      if(a.offset<0||x===a.dx&&y===a.dy)continue
      this.pose(a)
      if(!full){
        const page=Math.floor(a.offset/block)
        pages[page]=1;start=min(start,page);end=max(end,page)
      }
    }
    if(full&&this.count)this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,this.data.subarray(0,this.count*3))
    for(let i=start;i<=end;i++){
      if(!pages[i])continue
      const first=i*block
      while(i<=end&&pages[i])pages[i++]=0
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER,first*4,this.data.subarray(first,min(i*block,this.count*3)))
    }
  }

  draw(l:Lens,time:number,actors:readonly Point[],low:boolean,stationary:boolean){
    const gl=this.gl,oldFrame=stationary&&this.cached
    if(!oldFrame){
      this.viewport.x=l.cx;this.viewport.y=l.cy;this.viewport.z=l.cz
      this.viewport.pitchSin=l.pitchSin;this.viewport.pitchCos=l.pitchCos
      this.viewport.w=l.w;this.viewport.h=l.h
      this.cull()
    }
    const view=this.viewport
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index)
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
    gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12)
    gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20)
    const use=(index:number)=>{
      const {program,focus,size,drift,wind}=this.programs[index]
      gl.useProgram(program)
      gl.uniform4fv(wind,this.wind)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.windBuffer)
      gl.enableVertexAttribArray(drift)
      gl.vertexAttribPointer(drift,4,gl.FLOAT,false,16,0)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
      gl.uniform3f(focus,view.x,view.y,view.z)
      gl.uniform4f(size,view.w,view.h,view.pitchSin,view.pitchCos)
    }
    gl.depthMask(false)
    // Only copy once after the camera settles. Subsequent frames restore
    // the previous clump footprints without redrawing the entire terrain.
    if(stationary){
      gl.bindTexture(gl.TEXTURE_2D,this.still)
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
      if(oldFrame){
        use(1)
        gl.uniform2f(this.pixel,1/w,1/h)
        gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0)
        const loc=this.programs[1].drift
        if(loc>=3)gl.disableVertexAttribArray(loc)
        else if(loc===1)gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12)
        else if(loc===2)gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20)
      }else if(w===this.cacheW&&h===this.cacheH){
        gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h)
      }else{
        // The scene's opaque framebuffer has no alpha to copy in WebGL 1.
        gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB,0,0,w,h,0)
        this.cacheW=w;this.cacheH=h
      }
    }
    this.cached=stationary
    this.prepare(time,actors,low)
    use(0)
    gl.bindTexture(gl.TEXTURE_2D,this.texture)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0)
    gl.disableVertexAttribArray(this.programs[0].drift)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
  }

  /** Reveal the actual shaded grass through the feet instead of painting a
   * second, unlit copy over the scene. The mask uses this frame's projected
   * mesh vertices, including perspective, slopes and both bend segments. */
  foreground(p:Ctx,actor:Point,x:number,y:number){
    const l=this.viewport,v=this.data
    const u=cs*actor.x-sn*actor.y,d=sn*actor.x+cs*actor.y
    const cameraX=l.x*cs-l.y*sn,cameraY=l.x*sn+l.y*cs
    const f=1/(1-((d-cameraY)*l.pitchCos+(elevation(actor.x,actor.y)-l.z)*l.pitchSin)/focal)
    if(f<=0)return
    const alpha=p.globalAlpha
    const px=p.canvas.width/l.w,py=p.canvas.height/l.h
    const footX=x-l.x+l.w*.5,footY=y-l.y+l.h*.5
    let mask=false
    for(const a of this.near){
      const du=a.u-u,dd=a.d-d
      if(dd< -2||dd>a.h*1.6+6||abs(du)>a.w+23)continue
      let x0=0,y0=0,f0=0
      for(let k=0;k<3;k++){
        const j=a.offset+12*k
        const worldX=(v[j]+v[j+6])*.5,worldY=(v[j+1]+v[j+7])*.5
        const depth=worldX*sn+worldY*cs-cameraY,z=v[j+2]-l.z
        const f1=1/(1-(depth*l.pitchCos+z*l.pitchSin)/focal)
        const h=a.offset/36*24+8*k,wind=this.wind,c=this.drift
        const sway=c[h]*wind[0]+c[h+1]*wind[1]+c[h+2]*wind[2]+c[h+3]*wind[3]
        const x1=l.w*.5+(worldX*cs-worldY*sn-cameraX+sway)*f1
        const y1=l.h*.5+(depth*l.pitchSin-z*l.pitchCos)*f1
        const front=min(1,max(0,(depth+cameraY-d)/3.5))
        // A running boot can swing below the nominal ground anchor.
        // Include its full stride so a strip of sole cannot peek through.
        if(k&&front>0&&y1<footY+8*f&&y0>y1&&y0>footY-21*f){
          if(!mask){
            p.save()
            p.setTransform(px,0,0,py,0,0)
            p.beginPath()
            p.rect(footX-24*f,footY-21*f,48*f,29*f)
            p.clip()
            p.imageSmoothingEnabled=true
            p.globalCompositeOperation='destination-out'
            mask=true
          }
          p.globalAlpha=alpha*front
          const w=a.w*(f1+f0)*.5
          p.setTransform(w*px,0,(x0-x1)*px,(y0-y1)*py,(x1-w*.5)*px,y1*py)
          p.drawImage(this.art,a.uvX,a.uvY+(2-k)*rows/2,pitch,rows/2,0,0,1,1)
        }
        x0=x1;y0=y1;f0=f1
      }
    }
    if(mask)p.restore()
  }
}
