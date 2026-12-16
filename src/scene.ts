import {pads,stream,waterShader} from './water'
import {finishSurface,riverbanks,wildflowers} from './materials'
import type {Quad} from './mesh'
import {type World,type Prop,W,H,river,width} from './world'
import {canvas,rect} from './pixels'
import {cs,sn,focal,elevation,spans,type Lens} from './depth'
import * as forest from './trees'
import * as houses from './architecture'
import * as structures from './structures'

const vertex=`
attribute vec3 position;
attribute vec2 tex;
attribute float light;
uniform vec3 focus;
uniform vec2 size;
varying vec2 uv;
varying float shade;
varying float haze;
void main(){
  vec3 r=position-focus;
  float depth=dot(r.xy,vec2(${sn},${cs}));
  vec2 projected=vec2(dot(r.xy,vec2(${cs},${-sn})),(r.z-depth)*0.70710678);
  float nearward=(depth+r.z)*0.70710678;
  float f=1.0-nearward/${focal}.0;
  gl_Position=vec4(2.0*projected/size,0.32-nearward/660.0,f);
  uv=tex;
  shade=light;
  haze=clamp((-nearward-55.0)*.00057,0.0,0.56);
}`
const fragment=`
precision highp float;
varying vec2 uv;
varying float shade;
varying float haze;
uniform sampler2D atlas;
uniform float opacity;
void main(){
 vec4 c=texture2D(atlas,uv);
 if(c.a<0.24) discard;
 vec3 tint=mix(c.rgb*shade,vec3(.59,.77,.82),haze);
 gl_FragColor=vec4(tint,opacity*c.a);
}`
type Img=HTMLCanvasElement
type Section={start:number,count:number,texture:WebGLTexture,prop?:Prop}
const quadIndex=[0,1,2,0,2,3]

/** Static world meshes. Terrain and props never cross the JS/GPU boundary again
 * after upload. The 2D layer above this canvas contains animated actors and FX. */
export class Scene{
  surface=document.createElement('canvas')
  gl:WebGLRenderingContext
  program:WebGLProgram
  sections:Section[]=[]
  textures=new Map<Img,WebGLTexture>()
  buffer:WebGLBuffer
  current!:WebGLProgram
  water!:Section
  nextWave=0
  alpha:WebGLUniformLocation
  focus:WebGLUniformLocation
  size:WebGLUniformLocation
  last=''
  patches:{x:number,y:number,start:number,count:number}[]=[]
  constructor(world:World){
    const gl=this.surface.getContext('webgl',{antialias:false,alpha:false,depth:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
    if(!gl)throw Error('WebGL unavailable')
    this.gl=gl
    const compile=(fragment:string)=>{
    const program=gl.createProgram()!
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
      const shader=gl.createShader(type)!
      gl.shaderSource(shader,src);gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(String(gl.getShaderInfoLog(shader)))
      gl.attachShader(program,shader)
    }
    for(const [i,name] of ['position','tex','light'].entries())gl.bindAttribLocation(program,i,name)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(String(gl.getProgramInfoLog(program)))
    return program
    }
    const program=this.program=compile(fragment)
    this.current=compile(waterShader)
    gl.useProgram(program)
    this.alpha=gl.getUniformLocation(program,'opacity')!
    this.focus=gl.getUniformLocation(program,'focus')!
    this.size=gl.getUniformLocation(program,'size')!
    this.buffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    for(const [name,n,k] of [['position',3,0],['tex',2,3],['light',1,5]] as const){
      const loc=gl.getAttribLocation(program,name)
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,24,k*4)
    }
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
    gl.clearColor(.36,.52,.52,1)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    this.build(world)
    this.surface.id='terrain'
    document.body.prepend(this.surface)
  }
  private texture(img:Img,leaves=false){
    let tex=this.textures.get(img)
    if(tex)return tex
    const gl=this.gl
    tex=gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    const paint=img.width<1024?finishSurface(img,leaves):img
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paint)
    this.textures.set(img,tex)
    return tex
  }
  build(world:World){
    const gl=this.gl,data:number[]=[]
    let prop:Prop|undefined
    const emit=(img:Img)=>{
      const texture=this.texture(img,prop?.kind==='tree'||prop?.kind==='cherry'||prop?.kind==='bush')
      let section=this.sections.at(-1)
      if(!section||section.prop!==prop||section.texture!==texture){
        section={start:data.length/6,count:0,texture,prop}
        this.sections.push(section)
      }
      return section
    }
    const ground=canvas(W*2,H*2)
    ground.drawImage(world.p.canvas,0,0)
    ground.globalAlpha=.73;ground.drawImage(world.light,0,0);ground.globalAlpha=1
    for(let a of spans){
      ground.globalAlpha=.45
      rect(ground,'#0b1c34',W+a.x-77,H+a.y-20,167,73)
      ground.globalAlpha=1
    }
    const section=emit(ground.canvas)
    const grid=12,nx=250,ny=200
    const v=new Float32Array((nx+1)*(ny+1)*6)
    const indices=new Uint16Array(nx*ny*6)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const x=(i-nx/2)*grid,y=(j-ny/2)*grid
      const mirror=(u:number,limit:number)=>u>limit?2*limit-u:u< -limit?-2*limit-u:u
      const u=mirror(x,W),w=mirror(y,H),z=elevation(u,w)
      const slope=(elevation(u+5,w+5)-z)/15
      const edge=Math.max(Math.abs(x)-W,Math.abs(y)-H,0)
      const light=Math.max(.56,Math.min(1.23,1+slope*.65))-Math.min(.5,edge/220)
      v.set([x,y,z+edge*.22,(u+W)/(2*W),(w+H)/(2*H),light],(j*(nx+1)+i)*6)
    }
    // Indexed patches share vertices. Reject off-screen patches before drawing.
    for(let y=0;y<ny;y+=10)for(let x=0;x<nx;x+=10){
      this.patches.push({x:(x+5-nx/2)*grid,y:(y+5-ny/2)*grid,start:section.count*2,count:600})
      for(let j=y;j<y+10;j++)for(let i=x;i<x+10;i++){
        const n=j*(nx+1)+i
        indices.set([n,n+1,n+nx+2,n,n+nx+2,n+nx+1],section.count)
        section.count+=6
      }
    }
    gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
    let ox=0,oy=0,oz=0,scale=1
    const quad:Quad=(img,corners,uv=[0,0,img.width,img.height],shade=1)=>{
      const sec=emit(img)
      const [x,y,w,h]=uv
      for(let i of quadIndex){
        const [u,v,z]=corners[i]
        data.push(ox+u*scale,oy+v*scale,oz+z*scale,
          (x+(i===1||i===2?w-.06:.06))/img.width,(y+(i>1?h-.06:.06))/img.height,shade)
      }
      sec.count+=6
    }
    riverbanks(quad);wildflowers(quad);pads(quad)
    for(let a of spans){ox=a.x;oy=a.y;oz=0;structures.bridge(quad)}
    const treeCache=new Map<Img,Parameters<Quad>[]>()
    for(const a of world.props){
      if(a.kind==='rail')continue
      prop=a;ox=a.x;oy=a.y;oz=elevation(ox,oy);scale=a.w/a.img.width
      if(a.kind==='house'){houses.architecture(a.x===11?1:a.x===-174?0:2,quad);continue}
      if(a.kind==='fence'){structures.railing((a.w-9)/27,quad);continue}
      if((a.kind==='tree'||a.kind==='cherry')&&'canopy' in forest){
        let parts=treeCache.get(a.img)
        if(!parts){
          const commands:Parameters<Quad>[]=[]
          ;(forest.canopy as (img:Img,q:Quad)=>void)(a.img,(...args)=>commands.push(args))
          parts=commands;treeCache.set(a.img,parts)
        }
        for(const args of parts)quad(...args)
        continue
      }
      const w=a.img.width/2,h=a.img.height
      const height=h*(a.kind==='sign'||a.kind==='lamp'?1.17:1.04)
      const d=h*.22
      quad(a.img,[[-w,-d,height],[w,-d,height],[w,0,-1],[-w,0,-1]])
    }
    const water=stream(world)
    this.water=emit(water)
    this.sections.pop()
    for(let y=-720;y<720;y+=6){
      for(const i of quadIndex){
        const b=i<2?y:y+6,u=river(b)+(i===1||i===2?1:-1)*(width(b)+5)
        data.push(u,b,-14,u,b,1)
      }
      this.water.count+=6
    }
    // Keep the large terrain batch separate from the smaller prop batches.
    this.propBuffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.propBuffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
  }
  propBuffer!:WebGLBuffer
  private bind(buffer:WebGLBuffer){
    const gl=this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    for(const [name,n,k] of [['position',3,0],['tex',2,3],['light',1,5]] as const){
      const loc=gl.getAttribLocation(this.program,name)
      gl.vertexAttribPointer(loc,n,gl.FLOAT,false,24,k*4)
    }
  }
  waves(l:Lens,time:number){
    if(Math.abs(l.cx-248)>l.w*.7+260)return
    const gl=this.gl,program=this.current
    gl.useProgram(program)
    gl.uniform3f(gl.getUniformLocation(program,'focus'),l.cx,l.cy,l.cz)
    gl.uniform2f(gl.getUniformLocation(program,'size'),l.w,l.h)
    gl.uniform1f(gl.getUniformLocation(program,'time'),time)
    gl.bindTexture(gl.TEXTURE_2D,this.water.texture)
    gl.depthMask(false)
    gl.drawArrays(gl.TRIANGLES,this.water.start,this.water.count)
    gl.depthMask(true)
    gl.useProgram(this.program)
    this.nextWave=time+.05
  }
  draw(l:Lens,fade:Set<Prop>,width:number,height:number,time:number,low:boolean){
    const key=[l.cx,l.cy,l.w,l.h,width,height,...Array.from(fade,a=>a.x+a.y*2131)].join('/')
    if(key===this.last){
      if(!low&&time>=this.nextWave)this.waves(l,time)
      return
    }
    this.last=key
    const gl=this.gl
    if(this.surface.width!==width||this.surface.height!==height){
      this.surface.width=width;this.surface.height=height
      gl.viewport(0,0,width,height)
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(this.focus,l.cx,l.cy,l.cz)
    gl.uniform2f(this.size,l.w,l.h);gl.uniform1f(this.alpha,1)
    this.bind(this.buffer)
    const translucent:Section[]=[]
    const draw=(s:Section)=>{
      gl.bindTexture(gl.TEXTURE_2D,s.texture);gl.drawArrays(gl.TRIANGLES,s.start,s.count)
    }
    gl.bindTexture(gl.TEXTURE_2D,this.sections[0].texture)
    for(const a of this.patches){
      const x=a.x-l.cx,y=a.y-l.cy
      const d=x*sn+y*cs
      if(d< -l.h*1.7-320||d>l.h*.91+260)continue
      if(Math.abs(x*cs-y*sn)>l.w*.5*(1-(d-268)*.707/focal)+95)continue
      gl.drawElements(gl.TRIANGLES,a.count,gl.UNSIGNED_SHORT,a.start)
    }
    this.bind(this.propBuffer)
    for(let i=1;i<this.sections.length;i++){
      const s=this.sections[i],a=s.prop
      if(a){
        if(Math.abs(a.x-l.cx)>l.w+220||Math.abs(a.y-l.cy)>l.h*1.6+300)continue
        const {x,y,scale}=l.project(a.x,a.y)
        if(scale<0||x< -a.w*scale-110||x>l.w+a.w*scale+110||y< -80||y>l.h+a.h*scale*1.6+80)continue
        if(fade.has(a)){translucent.push(s);continue}
      }
      draw(s)
    }
    if(translucent.length){
      gl.enable(gl.BLEND);gl.uniform1f(this.alpha,.10)
      for(const s of translucent)draw(s)
      gl.disable(gl.BLEND)
    }
    this.waves(l,time)
  }
}
