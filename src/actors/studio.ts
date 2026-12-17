import {Rig,motion,maxBones,type Ascension,type State,type Motion,type Transition} from './rig'
import {palette,meshVertex,meshFragment,screenVertex,resolveFragment} from './ink'

export interface Look {
  ascension?:Ascension
  skin?:number
  travel?:Motion['travel']
  grounded?:boolean
  pitch?:number
  bank?:number
  transition?:Transition
  site?:{x:number,y:number,scale:number}
  id:number
  angle:number
  time:number
  state:State
  evo:boolean
  skill:Motion['skill']
  tint?:{night:number,shade:number,warmth:number}
}
type GL=WebGL2RenderingContext

function program(gl:GL,vertex:string,fragment:string){
  const prog=gl.createProgram()!
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(String(gl.getShaderInfoLog(shader)))
    gl.attachShader(prog,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(String(gl.getProgramInfoLog(prog)))
  const uniforms:Record<string,WebGLUniformLocation>={}
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(prog,i)!.name
    uniforms[name.split('[')[0]]=gl.getUniformLocation(prog,name)!
  }
  return {prog,u:uniforms}
}
function texture(gl:GL){
  const texture=gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  return texture
}

// A small box per joint confines the ink and contact passes to occupied
// pixels. Extents are transformed with the same matrices as the mesh.
function bindBounds(rig:Rig){
  const boxes=rig.bones.map((_,i)=>({offset:i*16,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}))
  const v=rig.vertices
  for(let i=0;i<v.length;i+=8){
    const box=boxes[v[i+6]]
    for(let j=0;j<3;j++){
      box.min[j]=Math.min(box.min[j],v[i+j])
      box.max[j]=Math.max(box.max[j],v[i+j])
    }
  }
  return boxes.filter(b=>Number.isFinite(b.min[0]))
}
const groundPitch=(look:Look)=>look.pitch??(look.grounded?Math.SQRT1_2:.4539905)
function project(boxes:ReturnType<typeof bindBounds>,m:Float32Array,look:Look){
  const {angle}=look,depth=groundPitch(look)
  const s=Math.sin(angle),c=Math.cos(angle)
  let l=256,r=0,b=256,t=0,sl=256,sr=0,sb=144,st=0
  for(const {offset:i,min,max} of boxes)for(let k=0;k<8;k++){
    const u=k&1?min[0]:max[0],v=k&2?min[1]:max[1],w=k&4?min[2]:max[2]
    const a=u*m[i]+v*m[i+4]+w*m[i+8]+m[i+12]
    const y=u*m[i+1]+v*m[i+5]+w*m[i+9]+m[i+13]
    const f=u*m[i+2]+v*m[i+6]+w*m[i+10]+m[i+14]
    const x=a*s+f*c,z=f*s-a*c
    const px=128+x*2,py=92+2*(y*.8910065-z*depth)
    const sx=128+1.6*(x+y*.672),sy=72-.9*(z+y*.544)
    l=Math.min(l,px);r=Math.max(r,px);b=Math.min(b,py);t=Math.max(t,py)
    sl=Math.min(sl,sx);sr=Math.max(sr,sx);sb=Math.min(sb,sy);st=Math.max(st,sy)
  }
  const rect=(x:number,y:number,u:number,v:number,h:number)=>{
    const left=Math.max(0,Math.floor(x)-2),bottom=Math.max(0,Math.floor(y)-2)
    return {left,bottom,width:Math.min(256,Math.ceil(u)+2)-left,height:Math.min(h,Math.ceil(v)+2)-bottom}
  }
  return {body:rect(l,b,r,t,256),ground:rect(sl,sb,sr,st,144)}
}

export function upload(gl:GL,rig:Rig){
  const vao=gl.createVertexArray()!
  gl.bindVertexArray(vao)
  const vertices=gl.createBuffer()!,indices=gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(rig.vertices),gl.STATIC_DRAW)
  for(const [i,n] of [3,3,2].entries()){
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,i*12)
    gl.enableVertexAttribArray(i)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
  const count=rig.indices.length
  if(rig.vertices.length>65535*8)throw Error('Vertex limit exceeded')
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(rig.indices),gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  const pigment=texture(gl)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,6,rig.colors.length,0,gl.RGBA,gl.UNSIGNED_BYTE,palette(rig.colors))
  const bounds=bindBounds(rig)
  rig.vertices=[];rig.indices=[]
  return {vao,count,pigment,rig,bounds,dispose(){
    gl.deleteVertexArray(vao);gl.deleteBuffer(vertices);gl.deleteBuffer(indices);gl.deleteTexture(pigment)
  }}
}
export type Model=ReturnType<typeof upload>
export type Instance=Look&{model:Model}
export class Studio {
  canvas=document.createElement('canvas')
  gl:GL
  private mesh
  private resolve
  private maps
  private buffers
  joints:Float32Array[]=[]
  private boxes:ReturnType<typeof project>[]=[]
  private relative=new Float32Array(24)
  private tiles=new Int32Array(12)
  private cols=0
  private rows=0
  constructor(){
    const gl=this.canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'low-power'})
    if(!gl)throw Error('WebGL 2 unavailable')
    this.gl=gl
    this.mesh=program(gl,meshVertex,meshFragment)
    this.resolve=program(gl,screenVertex,resolveFragment)
    gl.useProgram(this.resolve.prog)
    gl.uniform1i(this.resolve.u.pigment,3)
    this.maps=['surface','depths','lightDepth'].map((name,i)=>{
      gl.uniform1i(this.resolve.u[name],i)
      return texture(gl)
    })
    this.buffers=[gl.createFramebuffer()!,gl.createFramebuffer()!]
    gl.disable(gl.DITHER)
  }
  private fit(n:number){
    const gl=this.gl
    if(this.rows*this.cols>=n)return
    this.cols=Math.min(n,Math.ceil(Math.sqrt(n*1.5)),8)
    this.rows=Math.ceil(n/this.cols)
    const w=this.cols*256,h=this.rows*256
    this.canvas.width=w;this.canvas.height=this.rows*400
    for(let i=0;i<3;i++){
      gl.bindTexture(gl.TEXTURE_2D,this.maps[i])
      gl.texImage2D(gl.TEXTURE_2D,0,i===0?gl.RGBA8:gl.DEPTH_COMPONENT24,w,h,0,
        i===0?gl.RGBA:gl.DEPTH_COMPONENT,i===0?gl.UNSIGNED_BYTE:gl.UNSIGNED_INT,null)
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.buffers[+(i===2)])
      gl.framebufferTexture2D(gl.FRAMEBUFFER,i===0?gl.COLOR_ATTACHMENT0:gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.maps[i],0)
    }
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
    for(const f of this.buffers){
      gl.bindFramebuffer(gl.FRAMEBUFFER,f)
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete actor target')
    }
  }
  // One atlas for the entire visible cast. No pixel readback or CPU
  // skinning, even when two fighters use the same skeleton at different times.
  render(batch:Instance[],ground=true){
    if(!batch.length)return
    const {gl,mesh,resolve}=this
    this.fit(batch.length)
    for(let i=0;i<batch.length;i++){
      const {id,model,time,state,evo,skill}=batch[i]
      const matrices=this.joints[i]??=new Float32Array(maxBones*16)
      const pose=motion(id,evo,state,time,skill,batch[i].bank)
      pose.travel=batch[i].travel
      model.rig.update(pose,matrices,batch[i].transition)
      this.boxes[i]=project(model.bounds,matrices,batch[i])
    }
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.SCISSOR_TEST)
    gl.useProgram(mesh.prog)
    for(const pass of [1,0]){
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.buffers[pass])
      gl.scissor(0,0,this.canvas.width,this.rows*256)
      gl.clear(pass?gl.DEPTH_BUFFER_BIT:gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform1i(mesh.u.shadow,pass)
      for(let i=0;i<batch.length;i++){
        const {model,angle}=batch[i]
        const x=i%this.cols*256,y=Math.floor(i/this.cols)*256
        gl.viewport(x,y,256,256);gl.scissor(x,y,256,256)
        gl.bindVertexArray(model.vao)
        gl.uniform1f(mesh.u.groundPitch,groundPitch(batch[i]))
        gl.uniform2f(mesh.u.facing,Math.cos(angle),Math.sin(angle))
        gl.uniformMatrix4fv(mesh.u.bones,false,this.joints[i],0,model.rig.bones.length*16)
        gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0)
      }
    }
    gl.bindVertexArray(null)
    gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.SCISSOR_TEST)
    gl.useProgram(resolve.prog)
    for(let j=0;j<3;j++){
      gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,this.maps[j])
    }
    gl.activeTexture(gl.TEXTURE3)
    const u=resolve.u
    for(let i=0;i<batch.length;i++){
      const {model,tint}=batch[i]
      const x=i%this.cols*256,y=Math.floor(i/this.cols)
      gl.bindTexture(gl.TEXTURE_2D,model.pigment)
      gl.uniform1f(u.groundPitch,groundPitch(batch[i]))
      gl.uniform2i(u.origin,x,y*256)
      gl.uniform3f(u.tint,tint?.night??0,tint?.shade??0,tint?.warmth??0)
      const a=batch[i].site
      let count=0
      if(a)for(let j=0;j<batch.length&&count<6;j++){
        const b=batch[j].site
        if(!b||i===j)continue
        const dx=(a.x-b.x)/b.scale,dy=(a.y-b.y)/b.scale
        const scale=a.scale/b.scale
        if(Math.abs(dx)>41*(1+scale)||Math.abs(dy)>36*(1+scale))continue
        this.relative.set([dx,-dy,scale,dy*1.6+(i>j?.001:-.001)],count*4)
        this.tiles.set([j%this.cols*256,Math.floor(j/this.cols)*256],count*2)
        count++
      }
      gl.uniform1i(u.count,count)
      if(count){
        gl.uniform4fv(u.relative,this.relative,0,count*4)
        gl.uniform2iv(u.tiles,this.tiles,0,count*2)
      }
      gl.uniform1i(u.shadow,0)
      const box=this.boxes[i]
      gl.scissor(x+box.body.left,y*400+144+box.body.bottom,box.body.width,box.body.height)
      gl.viewport(x,y*400+144,256,256)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(ground){
        gl.uniform1i(u.shadow,1)
        gl.scissor(x+box.ground.left,y*400+box.ground.bottom,box.ground.width,box.ground.height)
        gl.viewport(x,y*400,256,144)
        gl.drawArrays(gl.TRIANGLES,0,3)
      }
    }
    gl.disable(gl.SCISSOR_TEST)
  }
  draw(p:CanvasRenderingContext2D,i:number,x:number,y:number,scale:number,ground=false){
    const u=i%this.cols*256,v=(this.rows-1-Math.floor(i/this.cols))*400
    p.imageSmoothingEnabled=false
    if(ground)p.drawImage(this.canvas,u,v+256,256,144,x-80*scale,y-56.57*scale,160*scale,113.14*scale)
    else p.drawImage(this.canvas,u,v,256,256,x-64*scale,y-82*scale,128*scale,128*scale)
  }
}
