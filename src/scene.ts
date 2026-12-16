import {lighthouse,windmill} from './sunspire'
import {coastPlants} from './coast'
import {signalTower} from './signal'
import {windows} from './buildings'
import {Skylight,skyShader} from './lighting'
import {Grass} from './grass'
import {stall} from './market'
import {pads,stream,waterShader} from './water'
import {finishSurface,filterDetail,riverbanks,wildflowers} from './materials'
import type {Quad} from './mesh'
import {type World,type Prop,type Point,W,E,H,mapWidth,river,width} from './world'
import {canvas,rect,random} from './pixels'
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
varying vec3 site;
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
  uv=tex;site=position;
  shade=light;
  haze=clamp((-nearward-55.0)*.00057,0.0,0.56);
}`
// Ground uses a single texel per world unit, while the other materials
// already contain half-pixel bevels. Limit the ground's filtering footprint
// to about one screen pixel to preserve the pixel centres when zoomed.
const groundShader=`
precision highp float;
${skyShader}
varying vec2 uv;
varying float shade;
varying float haze;
uniform sampler2D atlas;
uniform vec2 sharpness;
void main(){
 const vec2 texels=vec2(${mapWidth}.0,${H*2}.0);
 vec2 beyond=(abs(uv-.5)-.5)*texels;
 float rim=smoothstep(176.,420.,max(beyond.x,beyond.y));
 vec2 p=(1.-abs(1.-abs(uv)))*texels+.5;
 // Fold only the last strip of deep water beyond the eastern atlas.
 if(uv.x>1.)p.x=texels.x-abs(mod((uv.x-1.)*texels.x+48.,96.)-48.)-.5;
 vec2 samplePosition=floor(p)+clamp((fract(p)-.5)*sharpness,-.5,.5);
 vec3 c=texture2D(atlas,samplePosition/texels).rgb;
 gl_FragColor=vec4(mix(skyLight(mix(c*shade,vec3(.59,.77,.82),haze),1.),vec3(.36,.52,.52)*(1.-.72*sky.x),rim),1.);
}`
const fragment=`
precision highp float;
${skyShader}
varying vec2 uv;
varying float shade;
varying float haze;
uniform sampler2D atlas;
uniform float opacity;
uniform sampler2D pane;
uniform float house;
void main(){
 vec4 c=texture2D(atlas,uv);
 if(c.a<0.34) discard;
 vec3 tint=mix(c.rgb*(shade/c.a),vec3(.59,.77,.82),haze);
 vec3 result=skyLight(tint,.71);
 if(house>.5){
   vec4 gold=texture2D(pane,uv);
   result=mix(result,gold.rgb,gold.a*min(1.,sky.x*1.9+sky.y*.47));
 }
 gl_FragColor=vec4(result,opacity);
}`
type Img=HTMLCanvasElement
type Material='ground'|'water'|'surface'|'foliage'|'detail'
type Bounds={x0:number,x1:number,y0:number,y1:number,back:number}
type Patch=Bounds & {start:number,count:number}
type Section=Patch & {texture:WebGLTexture,prop?:Prop}
const bounds=():Bounds=>({x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity,back:Infinity})
// The camera only translates. Store bounds in the camera axes once so
// culling includes tall treetops and the actual slope of each ground patch.
function include(a:Bounds,x:number,y:number,z:number){
  const u=x*cs-y*sn,d=x*sn+y*cs,v=(d-z)*Math.SQRT1_2
  a.x0=Math.min(a.x0,u);a.x1=Math.max(a.x1,u)
  a.y0=Math.min(a.y0,v);a.y1=Math.max(a.y1,v)
  a.back=Math.min(a.back,(d+z)*Math.SQRT1_2)
}
const quadIndex=[0,1,2,0,2,3]

/** Static world meshes. Terrain and props never cross the JS/GPU boundary again
 * after upload. The 2D layer above this canvas contains animated actors and FX. */
export class Scene{
  surface=document.createElement('canvas')
  lighting:Skylight
  grass!:Grass
  private patchesIndex!:WebGLBuffer
  private nextGrass=0
  gl:WebGLRenderingContext
  program:WebGLProgram
  sections:Section[]=[]
  textures=new Map<Img,WebGLTexture>()
  buffer:WebGLBuffer
  current!:WebGLProgram
  water!:Section
  nextWave=0
  private lamps=new Map<WebGLTexture,WebGLTexture>()
  private house:WebGLUniformLocation
  alpha:WebGLUniformLocation
  focus:WebGLUniformLocation
  size:WebGLUniformLocation
  private maxTexture:number
  private ground:WebGLProgram
  private groundFocus:WebGLUniformLocation
  private groundSize:WebGLUniformLocation
  private sharpness:WebGLUniformLocation
  private waveFocus:WebGLUniformLocation
  private waveSize:WebGLUniformLocation
  private waveTime:WebGLUniformLocation
  private drawn={x:Infinity,y:Infinity,z:Infinity,w:0,h:0}
  private lastTime=0
  private fading=new Map<Prop,number>()
  private translucent:Section[]=[]
  patches:Patch[]=[]
  constructor(world:World){
    const gl=this.surface.getContext('webgl',{antialias:false,alpha:false,depth:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
    if(!gl)throw Error('WebGL unavailable')
    this.maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE)
    this.gl=gl
    this.lighting=new Skylight(gl)
    const compile=(fragment:string,vert=vertex)=>{
      const program=gl.createProgram()!
      for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,fragment]] as const){
        const shader=gl.createShader(type)!
        gl.shaderSource(shader,src);gl.compileShader(shader)
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(String(gl.getShaderInfoLog(shader)))
        gl.attachShader(program,shader)
        gl.deleteShader(shader)
      }
      for(const [i,name] of ['position','tex','light'].entries())gl.bindAttribLocation(program,i,name)
      gl.linkProgram(program)
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(String(gl.getProgramInfoLog(program)))
      this.lighting.register(program)
      return program
    }
    const program=this.program=compile(fragment)
    this.ground=compile(groundShader)
    this.groundFocus=gl.getUniformLocation(this.ground,'focus')!
    this.groundSize=gl.getUniformLocation(this.ground,'size')!
    this.sharpness=gl.getUniformLocation(this.ground,'sharpness')!
    this.current=compile(waterShader)
    this.waveFocus=gl.getUniformLocation(this.current,'focus')!
    this.waveSize=gl.getUniformLocation(this.current,'size')!
    this.waveTime=gl.getUniformLocation(this.current,'time')!
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program,'pane'),3)
    this.house=gl.getUniformLocation(program,'house')!
    this.alpha=gl.getUniformLocation(program,'opacity')!
    this.focus=gl.getUniformLocation(program,'focus')!
    this.size=gl.getUniformLocation(program,'size')!
    this.buffer=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    for(let i=0;i<3;i++)gl.enableVertexAttribArray(i)
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
    gl.clearColor(.36,.52,.52,1)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    this.build(world,compile)
    this.bind(this.propBuffer)
    this.lighting.bake(world,this.sections,compile)
    gl.useProgram(program)
    this.surface.id='terrain'
    document.body.prepend(this.surface)
  }
  private texture(img:Img,material:Material){
    let tex=this.textures.get(img)
    if(tex)return tex
    const gl=this.gl
    tex=gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    // Soft filtering at transparent edges must not introduce black fringes.
    // The stream stores depth in the alpha channel and keeps straight RGB.
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,material!=='water')
    const paint=material==='detail'?filterDetail(img):
      material==='surface'||material==='foliage'?finishSurface(img,material==='foliage'):img
    if(paint.width>this.maxTexture){
      const compact=canvas(this.maxTexture,paint.height)
      compact.imageSmoothingEnabled=true
      compact.drawImage(paint,0,0,this.maxTexture,paint.height)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,compact.canvas)
    }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paint)
    const glass=windows.get(img)
    if(glass){
      const mask=gl.createTexture()!
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D,mask)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,glass)
      gl.activeTexture(gl.TEXTURE0)
      this.lamps.set(tex,mask)
    }
    this.textures.set(img,tex)
    return tex
  }
  build(world:World,compile:(fragment:string)=>WebGLProgram){
    const gl=this.gl,data:number[]=[]
    let prop:Prop|undefined
    let detailing=false
    const emit=(img:Img,material:Material)=>{
      const texture=this.texture(img,material)
      let section=this.sections.at(-1)
      if(!section||section.prop!==prop||section.texture!==texture){
        section={...bounds(),start:data.length/6,count:0,texture,prop}
        this.sections.push(section)
      }
      return section
    }
    const ground=canvas(mapWidth,H*2)
    ground.drawImage(world.p.canvas,0,0)
    ground.globalAlpha=.73;ground.drawImage(world.light,0,0);ground.globalAlpha=1
    this.grass=new Grass(gl,world,ground,compile)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer)
    const section=emit(ground.canvas,'ground')
    const grid=12,nx=320,ny=200
    const v=new Float32Array((nx+1)*(ny+1)*6)
    const indices=new Uint16Array(nx*ny*6)
    const mirror=(u:number,limit:number)=>u>limit?2*limit-u:u< -limit?-2*limit-u:u
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const x=(i-125)*grid,y=(j-ny/2)*grid
      const u=x>E?E:x< -W?-2*W-x:x,w=mirror(y,H),z=elevation(u,w)
      const slope=(elevation(u+5,w+5)-z)/15
      const edge=Math.max(-x-W,Math.abs(y)-H,0)
      const light=Math.max(.56,Math.min(1.23,1+slope*.65))-Math.min(.5,edge/220)
      v.set([x,y,z+edge*.22,(x+W)/mapWidth,(y+H)/(2*H),light],(j*(nx+1)+i)*6)
    }
    // Indexed patches share vertices. Reject off-screen patches before drawing.
    for(let y=0;y<ny;y+=10)for(let x=0;x<nx;x+=10){
      const patch={...bounds(),start:section.count*2,count:600}
      for(let j=y;j<=y+10;j++)for(let i=x;i<=x+10;i++){
        const k=(j*(nx+1)+i)*6
        include(patch,v[k],v[k+1],v[k+2])
      }
      this.patches.push(patch)
      for(let j=y;j<y+10;j++)for(let i=x;i<x+10;i++){
        const n=j*(nx+1)+i
        indices.set([n,n+1,n+nx+2,n,n+nx+2,n+nx+1],section.count)
        section.count+=6
      }
    }
    gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
    this.patchesIndex=gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.patchesIndex)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
    let ox=0,oy=0,oz=0,scale=1
    const quad:Quad=(img,corners,uv=[0,0,img.width,img.height],shade=1)=>{
      const foliage=prop?.kind==='tree'||prop?.kind==='cherry'||prop?.kind==='bush'
      const sec=emit(img,detailing?'detail':foliage?'foliage':'surface')
      const [x,y,w,h]=uv
      for(let i of quadIndex){
        const [u,v,z]=corners[i]
        include(sec,ox+u*scale,oy+v*scale,oz+z*scale)
        data.push(ox+u*scale,oy+v*scale,oz+z*scale,
          (x+(i===1||i===2?w-.06:.06))/img.width,(y+(i>1?h-.06:.06))/img.height,shade)
      }
      sec.count+=6
    }
    detailing=true
    riverbanks(quad);wildflowers(quad);pads(quad);coastPlants(quad,elevation)
    detailing=false
    for(let a of spans){ox=a.x;oy=a.y;oz=0;structures.bridge(quad)}
    const treeCache=new Map<Img,Parameters<Quad>[]>()
    for(const a of world.props){
      if(a.kind==='rail')continue
      prop=a;ox=a.x;oy=a.y;oz=elevation(ox,oy);scale=a.w/a.img.width
      if(a.kind==='windmill'){windmill(quad);continue}
      if(a.kind==='lighthouse'){lighthouse(quad);continue}
      if(a.kind==='signal'){signalTower(quad,a.img);continue}
      if(a.kind==='stall'){stall(quad);continue}
      if(a.kind==='ruin'){structures.pillar(a.x*a.x+a.y*a.y,a.img.height-18,a.y<0,quad);continue}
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
    // A few staggered rows past the playable hills close the skyline in
    // tall phone views. Reuse an existing spruce in one static mesh.
    prop=undefined
    const spruce=world.props.find(a=>a.kind==='tree'&&a.y< -290&&a.x>0)?.img
    if(spruce){
      const rand=random(784)
      const w=spruce.width/2,h=spruce.height
      for(let row=0;row<5;row++){
        const edge=row*64+25
        const distant=(x:number,y:number)=>{
          const u=x>E?E:x< -W?-2*W-x:x,v=mirror(y,H)
          ox=x;oy=y;oz=elevation(u,v)+edge*.22-15
          scale=.86+rand()*.56
          quad(spruce,[[-w,-h*.23,h],[w,-h*.23,h],[w,0,-12],[-w,0,-12]],undefined,.65-row*.085)
        }
        for(let x=-W-280;x<1510;x+=52+rand()*22)distant(x,-H-edge-rand()*54)
        for(let y=-H;y<H;y+=64+rand()*30){
          distant(-W-edge-rand()*52,y)

        }
      }
    }
    const water=stream(world)
    prop=undefined
    this.water=emit(water,'water')
    this.sections.pop()
    for(let y=-720;y<720;y+=6){
      for(const i of quadIndex){
        const b=i<2?y:y+6,u=river(b)+(i===1||i===2?1:-1)*(width(b)+5)
        include(this.water,u,b,-14)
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
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
    gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12)
    gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20)
  }
  private waves(time:number){
    const l=this.drawn
    if(!this.visible(this.water))return
    const gl=this.gl,program=this.current
    gl.useProgram(program)
    gl.uniform3f(this.waveFocus,l.x,l.y,l.z)
    gl.uniform2f(this.waveSize,l.w,l.h)
    gl.uniform1f(this.waveTime,time)
    gl.bindTexture(gl.TEXTURE_2D,this.water.texture)
    gl.depthMask(false)
    gl.drawArrays(gl.TRIANGLES,this.water.start,this.water.count)
    gl.depthMask(true)
    gl.useProgram(this.program)
    this.nextWave=time+.05
  }
  private u=0
  private v=0
  private d=0
  private visible(a:Bounds){
    const scale=1+(this.d-a.back)/focal
    const hw=this.drawn.w*.5*scale+2,hh=this.drawn.h*.5*scale+2
    return scale>0&&a.x1>=this.u-hw&&a.x0<=this.u+hw&&a.y1>=this.v-hh&&a.y0<=this.v+hh
  }

  private advanceFade(target:Set<Prop>,time:number){
    const dt=Math.max(0,Math.min(.055,time-this.lastTime))
    this.lastTime=time
    for(const a of target)if(!this.fading.has(a))this.fading.set(a,0)
    let changed=false
    for(const [a,old] of this.fading){
      const next=target.has(a)?Math.min(1,old+dt/.19):Math.max(0,old-dt/.26)
      if(next!==old)changed=true
      if(next===0)this.fading.delete(a)
      else this.fading.set(a,next)
    }
    return changed
  }

  draw(l:Lens,fade:Set<Prop>,width:number,height:number,time:number,low:boolean,actors:readonly Point[]=[],night=0,amber=0){
    const lightChanged=this.lighting.set(night,amber,actors[0])
    const changed=this.advanceFade(fade,time)||lightChanged
    const camera=this.drawn
    const sameSize=this.surface.width===width&&this.surface.height===height
    // Keep the last frame once camera easing has settled below a small
    // fraction of a physical pixel. Any accumulated drift invalidates it.
    const eps=.025*l.w/width
    const stationary=!changed&&sameSize&&camera.w===l.w&&camera.h===l.h&&
       Math.abs(camera.x-l.cx)<eps&&Math.abs(camera.y-l.cy)<eps&&Math.abs(camera.z-l.cz)<eps
    if(stationary&&this.grass.cached){
      if(time>=this.nextGrass){
        this.grass.draw(l,time,actors,low,true)
        this.nextGrass=time+(low ? .055 : .022)
      }
      if(!low&&time>=this.nextWave){
        this.bind(this.propBuffer)
        this.waves(time)
      }
      return
    }
    camera.x=l.cx;camera.y=l.cy;camera.z=l.cz;camera.w=l.w;camera.h=l.h
    const depth=l.cx*sn+l.cy*cs
    this.u=l.cx*cs-l.cy*sn
    this.v=(depth-l.cz)*Math.SQRT1_2
    this.d=(depth+l.cz)*Math.SQRT1_2
    const gl=this.gl
    if(!sameSize){
      this.surface.width=width;this.surface.height=height
      gl.viewport(0,0,width,height)
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.useProgram(this.ground)
    gl.uniform3f(this.groundFocus,l.cx,l.cy,l.cz)
    gl.uniform2f(this.groundSize,l.w,l.h)
    gl.uniform2f(this.sharpness,Math.max(1,width/l.w*.8),Math.max(1,height/l.h*.6))
    this.bind(this.buffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.patchesIndex)
    const translucent=this.translucent
    translucent.length=0
    let previous:WebGLTexture|undefined
    const draw=(s:Section)=>{
      const mask=this.lamps.get(s.texture)
      if(mask!==previous){
        if(mask){
          gl.activeTexture(gl.TEXTURE3)
          gl.bindTexture(gl.TEXTURE_2D,mask)
          gl.activeTexture(gl.TEXTURE0)
        }
        gl.uniform1f(this.house,mask?1:0)
        previous=mask
      }
      gl.bindTexture(gl.TEXTURE_2D,s.texture);gl.drawArrays(gl.TRIANGLES,s.start,s.count)
    }
    gl.bindTexture(gl.TEXTURE_2D,this.sections[0].texture)
    // The index buffer is ordered by patch. Join visible neighbours.
    let start=0,count=0
    for(const patch of this.patches){
      if(!this.visible(patch))continue
      if(count&&start+count*2!==patch.start){
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start)
        count=0
      }
      if(!count)start=patch.start
      count+=patch.count
    }
    if(count)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start)
    gl.useProgram(this.program)
    gl.uniform1f(this.house,0)
    gl.uniform3f(this.focus,l.cx,l.cy,l.cz)
    gl.uniform2f(this.size,l.w,l.h);gl.uniform1f(this.alpha,1)
    this.bind(this.propBuffer)
    for(let i=1;i<this.sections.length;i++){
      const s=this.sections[i]
      if(!this.visible(s))continue
      if(s.prop&&this.fading.has(s.prop)){translucent.push(s);continue}
      draw(s)
    }
    if(translucent.length){
      // Write the nearest surface first. Otherwise a 30-layer crown darkens
      // and flashes as the number of overlapping leaf sprays changes.
      // Resolve one prop at a time, keeping other fading objects behind it.
      gl.enable(gl.BLEND)
      for(const s of translucent){
        gl.colorMask(false,false,false,false)
        draw(s)
        gl.colorMask(true,true,true,true)
        gl.depthFunc(gl.EQUAL)
        const t=this.fading.get(s.prop!)!
        const range=s.prop?.kind==='ruin'||s.prop?.kind==='stall' ? .47 : .80
        gl.uniform1f(this.alpha,1-range*t*t*(3-2*t))
        draw(s)
        gl.depthFunc(gl.LEQUAL)
      }
      gl.disable(gl.BLEND)
    }
    this.waves(time)
    this.grass.draw(l,time,actors,low,stationary)
    this.nextGrass=time+(low ? .055 : .022)
  }
}
