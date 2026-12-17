import {worldHour} from './clock'
import {W,E,H,mapHeight,south} from './bounds'
import {canvas} from './pixels'
import type {World,Point} from './world'
import {elevation,floor} from './depth'

// Slant of the key light in world units per unit of height. The painted
// roof, foliage and character highlights all face the same fixed sky.
export const sun={x:.52,y:.69}
const width=4096,height=mapHeight+96,cx=(E-W)/2,cy=(south-H)/2
const limit=(n:number)=>Math.max(0,Math.min(1,n))
const ramp=(n:number)=>{const a=limit(n);return a*a*(3-2*a)}
export function daylight(seconds:number){
  const hour=worldHour(seconds)
  const d=Math.abs(12-hour)
  const night=ramp((d-5.15)/2.55)
  const amber=ramp((d-2.8)/2.67)*(1-ramp((d-5.6)/1.8))
  return {night,amber}
}

type Beacon=Point&{z:number,r:number,power:number}
export function beacons(world:World){
  const lights:Beacon[]=[]
  for(const a of world.props){
    const add=(dx:number,dy:number,z:number,r:number,power:number)=>
      lights.push({x:a.x+dx,y:a.y+dy,z:elevation(a.x,a.y)+z,r,power})
    if(a.kind==='volcano'){
      if(a.species===0)add(0,-95,158,228,1)
      if(a.species===2||a.species===3)add(0,-15,21,65,.8)
    }
    if(a.kind==='lamp')add(6,-9.6,51,92,1)
    if(a.kind==='lighthouse'||a.kind==='windmill')add(0,0,31,96,.86)
    if(a.kind==='house'){
      const scale=a.w/a.img.width
      if(a.x===11)add(-51,19,34.5,68,.78)
      else for(const i of [-1,1]){
        add(i*29*scale,8*scale,50*scale,67*scale,.69)
        add(i*58*scale,0,50*scale,52*scale,.43)
      }
    }
    if(a.kind==='stall')for(const i of [-1,1])add(i*24,0,35,48,.71)
  }
  return lights
}

// A roof, a bridge and a blade of grass all consult the same light-space
// height field. Four offset comparisons soften the edge without a blur pass.
export const skyShader=`
varying vec3 site;
uniform sampler2D occluders;
uniform sampler2D lamplight;
uniform vec2 sky;
uniform vec3 guide;
const vec2 ray=vec2(${sun.x},${sun.y});
const vec2 unit=vec2(1./${width}.,1./${height}.);
float sampleHeight(vec2 st,float h){
  return smoothstep(2.6,8.5,texture2D(occluders,st).r*480.-80.-h);
}
float shadeAt(vec3 q){
  vec2 st=(q.xy+ray*q.z-vec2(${cx}.,${cy}.))*unit+.5;
  if(max(abs(st.x-.5),abs(st.y-.5))>.498)return 0.;
  vec2 a=unit*vec2(.36,1.3);
  vec2 b=unit*vec2(-1.3,.36);
  return .25*(sampleHeight(st-a,q.z)+sampleHeight(st+a,q.z)
             +sampleHeight(st-b,q.z)+sampleHeight(st+b,q.z));
}
vec3 skyLight(vec3 c,float strength){
  float shadow=shadeAt(site)*strength;
  float night=sky.x;
  float gold=sky.y;
  vec3 lit=c*mix(vec3(1.035,1.028,1.),vec3(.52,.63,.79),shadow);
  lit+=shadow*vec3(.012,.012,.034);
  lit*=vec3(1.)+gold*vec3(.16,-.095,-.23);
  lit+=gold*vec3(.095,.033,.014)*(1.-shadow);
  // Moonlit forms retain their value range while green and ochre recede.
  float l=dot(c,vec3(.27,.59,.14));
  vec3 moon=vec3(.014,.028,.083)+c*vec3(.165,.26,.42)+vec3(.066,.113,.255)*l;
  moon+=vec3(.092,.161,.195)*smoothstep(.59,1.,l);
  moon*=mix(vec3(1.),vec3(.43,.51,.68),shadow);
  vec3 rgb=mix(lit,moon,night);
  if(night+gold>.005){
    float warm=texture2D(lamplight,(site.xy-vec2(${cx}.,${cy}.))*unit+.5).r;
    warm*=1.-smoothstep(42.,113.,site.z);
    rgb+=warm*(night+gold*.23)*(vec3(.216,.084,.013)+c*vec3(.86,.61,.135));
    vec3 delta=(site-guide)*vec3(.011,.011,.016);
    float pool=max(0.,1.-dot(delta,delta));
    rgb+=pool*pool*night*(vec3(.023,.055,.055)+c*vec3(.18,.28,.24));
  }
  return rgb;
}
`

const shadowVertex=`
attribute vec3 position;
attribute vec2 tex;
varying vec2 uv;
void main(){
  vec2 loc=position.xy-vec2(${cx}.,${cy}.)+position.z*vec2(${sun.x},${sun.y});
  gl_Position=vec4(loc/vec2(${width/2}.,${height/2}.),1.-(position.z+80.)/240.,1.);
  uv=tex;
}
`
const shadowFragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D atlas;
void main(){
  if(texture2D(atlas,uv).a<.45)discard;
  gl_FragColor=vec4(1.-gl_FragCoord.z,0.,0.,1.);
}
`

type Batch={texture:WebGLTexture,start:number,count:number}

export class Skylight{
  private uniforms:{program:WebGLProgram,sky:WebGLUniformLocation,guide:WebGLUniformLocation|null}[]=[]
  private heights:Uint8Array
  private stride:number
  private night=-1
  private amber=-1
  constructor(private gl:WebGLRenderingContext){
    this.stride=Math.min(width,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
    this.heights=new Uint8Array(this.stride*height)
  }
  register(program:WebGLProgram){
    const gl=this.gl,sky=gl.getUniformLocation(program,'sky')
    if(!sky)return
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program,'occluders'),1)
    gl.uniform1i(gl.getUniformLocation(program,'lamplight'),2)
    this.uniforms.push({program,sky,guide:gl.getUniformLocation(program,'guide')})
  }
  private x=0
  private y=0
  set(night:number,amber:number,hero?:Point){
    // Avoid invalidating the cached terrain for sub-pixel color changes.
    const x=hero?.x??-4000,y=hero?.y??0
    if(Math.abs(this.night-night)+Math.abs(this.amber-amber)<.003&&(!night||this.x===x&&this.y===y))return false
    this.x=x;this.y=y
    const z=floor(x,y)+20
    this.night=night;this.amber=amber
    for(const {program,sky,guide} of this.uniforms){
      this.gl.useProgram(program)
      this.gl.uniform2f(sky,night,amber)
      this.gl.uniform3f(guide,x,y,z)
    }
    return true
  }
  bake(world:World,sections:Batch[],compile:(frag:string,vert?:string)=>WebGLProgram){
    const gl=this.gl
    const texture=(slot:number)=>{
      const tex=gl.createTexture()!
      gl.activeTexture(slot)
      gl.bindTexture(gl.TEXTURE_2D,tex)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      return tex
    }
    texture(gl.TEXTURE2)
    const p=canvas(width/4,height/4)
    p.scale(.25,.25)
    p.translate(width/2-cx,height/2-cy)
    for(const b of beacons(world)){
      const g=p.createRadialGradient(b.x,b.y,1,b.x,b.y,b.r)
      g.addColorStop(0,'white');g.addColorStop(.4,'#ffffff90');g.addColorStop(1,'#ffffff00')
      p.globalAlpha=b.power;p.fillStyle=g
      p.fillRect(b.x-b.r,b.y-b.r,2*b.r,2*b.r)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,p.canvas)

    const atlas=texture(gl.TEXTURE1),stride=this.stride
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,stride,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    gl.activeTexture(gl.TEXTURE0)
    const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,stride,height)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,atlas,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow framebuffer unavailable')
    const program=compile(shadowFragment,shadowVertex)
    gl.useProgram(program)
    gl.viewport(0,0,stride,height)
    gl.clearColor(0,0,0,1)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    // The first batch is the receiving terrain. Everything else, including
    // cutouts between leaves and fence posts, casts a single silhouette.
    for(let i=1;i<sections.length;i++){
      const s=sections[i]
      gl.bindTexture(gl.TEXTURE_2D,s.texture)
      let count=s.count
      while(i+1<sections.length&&sections[i+1].texture===s.texture&&sections[i+1].start===s.start+count)
        count+=sections[++i].count
      gl.drawArrays(gl.TRIANGLES,s.start,count)
    }
    // A one-time copy lets animated sprites sample the same shadows on CPU.
    const data=new Uint8Array(stride*height*4)
    gl.readPixels(0,0,stride,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
    for(let i=0;i<this.heights.length;i++)this.heights[i]=data[i*4]
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(depth);gl.deleteProgram(program)
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
    gl.clearColor(.36,.52,.52,1)
  }
  shade(x:number,y:number,z:number){
    const u=Math.round((x+sun.x*z-cx+width/2)*this.stride/width),v=Math.round(y+sun.y*z)+height/2-cy
    let cover=0
    for(let j=-4;j<=4;j+=4)for(let i=-4;i<=4;i+=4)
      if(this.heights[(v+j)*this.stride+u+i]*480/255>z+85)cover++
    return cover/9
  }
}

// A browser without WebGL uses the original flat prop paintings. Flatten
// them onto one shared mask so overlap never stacks into opaque black.
export function paintCastShadows(world:World){
  const c=world.p.canvas
  const p=canvas(c.width,c.height)
  p.translate(W,H)
  for(const a of world.props){
    if(a.kind==='rail')continue
    p.save()
    p.translate(a.x,a.y)
    p.transform(1,0,-sun.x,-sun.y,0,0)
    p.drawImage(a.img,-a.w/2,-a.h,a.w,a.h)
    p.restore()
  }
  p.globalCompositeOperation='source-in';p.fillStyle='#141b43'
  p.fillRect(-W,-H,c.width,c.height)
  world.p.save();world.p.resetTransform()
  world.p.globalAlpha=.4;world.p.drawImage(p.canvas,0,0);world.p.restore()
}
