import {canvas,random,rect,oval,type Ctx} from './pixels'
import {H,W,road,river,width,type World,type Point} from './world'
import {cs,sn,focal,elevation,tilt,type Lens} from './depth'

const {sin,cos,min,max,abs,round,sqrt}=Math
const pitch=32,rows=24,columns=8
const palettes=[
  '20482e 326036 4a8038 6e9a36 91b33a b3cc4b dbe264 f9f299',
  '5c492f 806031 a0782a bc902c d9ac32 edcb4e f3df71 fff2ac',
  '143d37 1e5646 327252 4e8d58 6ea961 90c36b afdb86 ddf9aa',
  '154839 1b6250 25804b 429c4d 60b951 8acd5a b8e670 ebf6a0',
  '28502c 3e7131 5d8d2c 80a933 9ac636 bdd94c ddeb6c faf69a',
].map(p=>p.split(' ').map(c=>'#'+c))

// One sprig has a dark folded side, a broad face and a narrow lit edge.
// Layer the mature blades behind the new shoots. Open gaps remain between tips.
function grassArt(){
  const p=canvas(columns*pitch,rows*palettes.length)
  for(const [biome,colors] of palettes.entries()){
    const s=random(973)
    for(let k=0;k<columns;k++){
      const x0=k*pitch+16,y0=biome*rows+22
      const draw=(angle:number,h:number,root:number,size:number,tone:number)=>{
        const arc=(s()-.5)*8
        for(let i=0;i<=h;i++){
          const t=i/h
          const x=root+angle*t*t+arc*t*(1-t)
          const w=round(size*(1-.5*t-.49*t*t))
          const v=y0-i
          const c=min(6,max(1,Math.floor(t*4.6+tone)))
          rect(p,colors[c-1],x-w,v,w*2+1)
          rect(p,colors[c],x-w,v,max(1,w*2))
          if(w>0||t>.76)rect(p,colors[min(c+1,7)],x-w,v)
          if(w>1&&t<.75)rect(p,colors[c-1],x+1,v)
        }
      }
      oval(p,colors[0],x0,y0-1,8,1)
      const lean=(s()-.5)*6
      for(let j=0;j<7;j++){
        const d=(j-3)/3,root=x0+round(d*6+s()*2-1)
        const h=round((.78+s()*.22)*(21-abs(d)*9))
        draw(d*(4+s()*3)+lean*(1-abs(d)),h,root,1.3+s(),s()*1.3+.3)
      }
      for(let j=0;j<5;j++){
        const d=(j-2)/2
        draw(d*(6+s()*3),round(5+s()*7),x0+round(d*4),1.2+s(),s()*.9+.7)
      }
      if(k===3||k===7){
        const left=k===3?-1:1
        for(let j=0;j<5;j++){
          const u=x0+left*(7+j*.55),v=y0-17-j
          rect(p,'#9b813c',u,v,2,2)
          rect(p,j>2?'#fff5b4':'#ffce6b',u-1,v,2)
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
  shiftX:number,shiftY:number,rise:number,
}

function scatter(world:World,ground:Ctx){
  const s=random(8234191),tufts:Tuft[]=[]
  // Sample the painted light map once, including cast shadows of buildings.
  const small=canvas(W/2,H/2)
  small.imageSmoothingEnabled=true
  small.drawImage(ground.canvas,0,0,W/2,H/2)
  const ambient=small.getImageData(0,0,W/2,H/2).data
  function plant(x:number,y:number,energy:number){
    const edge=road(x,y)
    if(edge<4||abs(x-river(y))<width(y)+17||!world.walkable(x,y))return
    const verge=min(1,(edge+3)/19)
    const field=abs(x)>350||y>180||y< -160
    const h=(6+energy*14)*(.82+s()*.37)*verge*(field?1:.87)
    if(h<4)return
    const w=h*(1.17+s()*.40)
    const i=((x+W>>2)+(y+H>>2)*(W/2))*4
    const l=ambient[i+1]*.76+ambient[i]*.24
    const light=min(1.13,max(.58,.42+l*.004))*(.9+s()*.17)
    const phase=s()*Math.PI*2
    const jitter=sin(x*.024+y*.014)*31+sin(y*.086)*9+s()*12
    const biome=x+jitter< -420?1:y+jitter< -290?2:x+jitter>320?4:y+jitter>245?3:0
    const uvX=pitch*Math.floor(s()*columns),uvY=rows*biome
    if(abs(x+662)<=19&&y>=-54&&y<=0)return
    const z=elevation(x,y)
    tufts.push({x,y,z,u:cs*x-sn*y,d:sn*x+cs*y,w,h,uvX,uvY,light,phase,
      dx:0,dy:0,vx:0,vy:0,targetX:0,targetY:0,release:0,shiftX:0,shiftY:0,rise:1})
    ground.globalAlpha=.16
    oval(ground,'#173440',x+W+h*.23,y+H+1,w*.38,h*.19)
    ground.globalAlpha=.24
    oval(ground,'#173733',x+W,y+H,w*.26,h*.11)
  }
  ground.save()
  const cluster=(x:number,y:number,rx:number,ry:number,n:number,tall:number)=>{
    const lean=(s()-.5)*.8
    for(let i=0;i<n;i++){
      const a=s()*Math.PI*2,r=sqrt(s())
      const u=rx*r*cos(a),v=ry*r*sin(a)
      plant(round(x+u),round(y+v+u*lean),tall*(1-r*r*.65)*(.6+s()*.55))
    }
  }
  for(let i=0;i<750;i++){
    const x=s()*1800-900,y=s()*1240-620
    const field=abs(x)>350||y>180||y< -160
    const tall=field&&s()<.48
    const r=tall?36+s()*37:16+s()*30
    cluster(x,y,r,r*.61,tall?round(r*r*.017):round(r*r*.011),tall ? .96 : .61)
  }
  for(let i=0;i<2500;i++)plant(round(s()*1800-900),round(s()*1240-620),s()*.4)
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

const paintShader=`
precision highp float;
varying vec2 uv;
varying float shade;
varying float haze;
uniform sampler2D atlas;
void main(){
 vec4 c=texture2D(atlas,uv);
 gl_FragColor=vec4(mix(c.rgb*shade,vec3(.59,.77,.82)*c.a,haze),c.a);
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
  private readonly data:Float32Array
  private readonly texture:WebGLTexture
  private readonly still:WebGLTexture
  private readonly buffer:WebGLBuffer
  private readonly index:WebGLBuffer
  private readonly programs:{program:WebGLProgram,focus:WebGLUniformLocation,size:WebGLUniformLocation}[]
  private readonly pixel:WebGLUniformLocation
  private count=0
  private last=0
  private cacheW=0
  private cacheH=0
  private viewport={x:0,y:0,z:0,w:0,h:0}
  cached=false
  constructor(private gl:WebGLRenderingContext,world:World,ground:Ctx,compile:(fragment:string)=>WebGLProgram){
    this.tufts=scatter(world,ground)
    const capacity=min(10922,this.tufts.length)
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
      const program=compile(shader)
      return {program,focus:gl.getUniformLocation(program,'focus')!,size:gl.getUniformLocation(program,'size')!}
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
  private actors:{u:number,d:number,r:number}[]=[]
  private respond(a:Tuft,time:number,dt:number,first:number){
    let pressure=0,tx=0,ty=0,near=false
    for(let i=first;i<this.actors.length;i++){
      const actor=this.actors[i]
      if(actor.d>a.d+48)break
      const x=a.u-actor.u,y=a.d-actor.d
      if(abs(x)>48)continue
      near=true
      const r=actor.r+a.w*.2
      if(abs(x)>r||abs(y)>r)continue
      const d=sqrt(x*x+y*y)
      const force=min(1,(r-d)*2.1/r)
      if(force<=pressure)continue
      // Friction keeps a blade pinned in its original direction until
      // the foot clears it, avoiding a sudden flip under the actor.
      if(a.release>time&&a.targetX*x+a.targetY*y<0)continue
      const m=force/max(.6,d)
      tx=x*m;ty=y*m
      pressure=force
    }
    if(near)this.near.push(a)
    if(pressure>0){
      const old=a.targetX*a.targetX+a.targetY*a.targetY
      if(time>a.release||pressure*pressure>=old){
        a.targetX=tx;a.targetY=ty
      }
      a.release=time+.12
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
    const k=pressed?810:174,drag=Math.exp(-(pressed?38:9.6)*step)
    for(let i=0;i<n;i++){
      a.vx=(a.vx+k*(a.targetX-a.dx)*step)*drag
      a.vy=(a.vy+k*(a.targetY-a.dy)*step)*drag
      a.dx+=a.vx*step;a.dy+=a.vy*step
    }
  }

  private cull(){
    const l=this.viewport
    const cameraX=l.x*cs-l.y*sn,cameraY=l.x*sn+l.y*cs
    this.visible.length=0
    for(const a of this.tufts){
      const d=a.d-cameraY,z=a.z-l.z,f=1-(d+z)*tilt/focal
      if(f<=0||abs(a.u-cameraX)>.5*l.w*f+47||abs(d-z)*tilt>.5*l.h*f+47)continue
      this.visible.push(a)
    }
  }

  private prepare(time:number,actors:readonly Point[],low:boolean){
    const dt=min(.08,max(.001,time-this.last))
    this.last=time
    let j=0
    for(const a of actors){
      // A flying creature disturbs just the tips of the grass.
      const id=(a as {mon?:{id:number}}).mon?.id
      const p=this.actors[j]??(this.actors[j]={u:0,d:0,r:0})
      p.u=a.x*cs-a.y*sn;p.d=a.x*sn+a.y*cs;p.r=id===3||id===4?8:j===0?17:14
      j++
    }
    this.actors.length=j
    // Both streams are depth-ordered, so only check contact within
    // a narrow band around each tuft even when many animals are present.
    this.actors.sort((a,b)=>a.d-b.d)
    this.near.length=0
    let n=0,first=0
    const data=this.data
    for(const a of this.visible){
      if(n+36>data.length)break
      while(first<j&&this.actors[first].d<a.d-48)first++
      this.respond(a,time,dt,first)
      const gust=low?0:.092*sin(a.x*.041+a.y*.029-time*2.15)+
        .048*sin(a.y*.047-time*3.1+a.phase)+.045*sin(a.x*.083-time*1.65)
      const push=min(1,a.dx*a.dx+a.dy*a.dy)
      const lean=gust*(1-push)
      a.shiftX=a.h*(lean+.79*a.dx)
      a.shiftY=a.h*.79*a.dy
      a.rise=1-push*.73
      const half=a.w*.5,wx=half*cs,wy=-half*sn
      const u=a.uvX/this.art.width,v=a.uvY/this.art.height
      const dx=a.shiftX*cs+a.shiftY*sn,dy=a.shiftY*cs-a.shiftX*sn
      // Roll the upper joint further than the root. The root stays planted.
      for(let k=0;k<3;k++){
        const t=k*.5,s=t*t
        const x=a.x+dx*s,y=a.y+dy*s
        const height=a.z-1+a.h*(t-push*(k===1 ? .27 : .73*s))
        const texY=v+(1-t)/palettes.length
        const light=a.light*(1+lean*t*.44-push*.1)
        data[n++]=x-wx;data[n++]=y-wy;data[n++]=height
        data[n++]=u;data[n++]=texY;data[n++]=light
        data[n++]=x+wx;data[n++]=y+wy;data[n++]=height
        data[n++]=u+1/columns;data[n++]=texY;data[n++]=light
      }
    }
    this.count=n/3
    if(n)this.gl.bufferSubData(this.gl.ARRAY_BUFFER,0,data.subarray(0,n))
  }

  draw(l:Lens,time:number,actors:readonly Point[],low:boolean,stationary:boolean){
    const gl=this.gl,oldFrame=stationary&&this.cached
    if(!oldFrame){
      this.viewport.x=l.cx;this.viewport.y=l.cy;this.viewport.z=l.cz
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
      const {program,focus,size}=this.programs[index]
      gl.useProgram(program)
      gl.uniform3f(focus,view.x,view.y,view.z)
      gl.uniform2f(size,view.w,view.h)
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
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
  }

  /** Repaint only blades that overlap an actor's feet on the sprite layer. */
  foreground(p:Ctx,actor:Point,x:number,y:number,scale?:number){
    const l=this.viewport
    const u=cs*actor.x-sn*actor.y,d=sn*actor.x+cs*actor.y
    const f=scale??1/(1-(d-sn*l.x-cs*l.y+elevation(actor.x,actor.y)-l.z)*tilt/focal)
    const smoothing=p.imageSmoothingEnabled
    p.imageSmoothingEnabled=true
    for(const a of this.near){
      const du=a.u-u,dd=a.d-d
      if(dd<.6||dd>a.h*1.5+4||abs(du)>a.w*.55+16)continue
      const rise=a.h*a.rise
      const reach=(rise-a.shiftY)*tilt
      if(reach<=dd*tilt+1)continue
      p.save()
      p.translate(x+du*f,y+(dd+1)*tilt*f)
      p.transform(a.w*f/pitch,0,-a.shiftX*f/rows,reach*f/rows,0,0)
      p.drawImage(this.art,a.uvX,a.uvY,pitch,rows,-pitch*.5,-rows,pitch,rows)
      p.restore()
    }
    p.imageSmoothingEnabled=smoothing
  }
}
