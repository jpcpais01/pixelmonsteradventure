import {arenaMesh,stone} from './astralMesh'
import {sky} from './celestial'
import {focal,type Lens} from './depth'

// Uses the terrain context and depth buffer. The masonry is immutable and
// the planet is sampled only behind it. Each frame takes one draw call.
export function makeStage(gl:WebGLRenderingContext){
  const prog=gl.createProgram()!
  const shader=(type:number,source:string)=>{
    const s=gl.createShader(type)!
    gl.shaderSource(s,source);gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)!)
    gl.attachShader(prog,s);gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position;
    attribute vec2 rg;
    attribute float b;
    uniform vec4 view;
    varying vec3 point,colour;
    void main(){
      point=position;
      colour=vec3(rg,b);
      if(b<0.){
        gl_Position=vec4(position.xy,.999,1.);
        point.xy=position.xy*view.xy/max(view.x/896.,view.y/544.);
      }else{
        float d=position.y*view.w+position.z*view.z;
        float w=1.-d/${focal}.;
        vec2 xy=vec2(position.x,position.z*view.w-position.y*view.z-17.*w);
        gl_Position=vec4(2.*xy/view.xy,.28-d/660.,w);
      }
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    uniform sampler2D vault;
    varying vec3 point,colour;
    void main(){
      if(colour.b<0.){
        vec2 uv=point.xy/vec2(1792.,-1088.)+.5;
        gl_FragColor=texture2D(vault,uv)+vec4(.11,.18,.39,0.)*max(0.,1.-length(point.xy)/565.);
      }else{
        vec3 p=floor(point*1.35);
        float grain=fract(52.982*fract(dot(p,vec3(.06711,.005837,.0819))));
        float radius=length(point.xy);
        float band=step(0.,point.z)*step(point.z,1.);
        float shade=.84+grain*.08+band*(.2-.17*smoothstep(90.,148.,radius));
        vec3 reflected=vec3(.08,.2,.3)*max(0.,1.-abs(radius-145.)/18.)*band;
        vec3 base=colour*shade+reflected+vec3(.013,.029,.095);
        if(point.z< -12.)base=mix(base,vec3(.11,.10,.28),smoothstep(12.,95.,-point.z)*.62);
        gl_FragColor=vec4(base,1.);
      }
    }`)
  ;['position','rg','b'].forEach((a,i)=>gl.bindAttribLocation(prog,i,a))
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog)!)
  const data=[-1,-1,0,0,0,-1,3,-1,0,0,0,-1,-1,3,0,0,0,-1]
  const rgb=stone.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
  arenaMesh((a,b,c,d,i,light=1)=>{
    const [r,g,u]=rgb[i]
    for(const v of [a,b,c,a,c,d])data.push(...v,r*light,g*light,u*light)
  })
  const buffer=gl.createBuffer()!,count=data.length/6
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
  const texture=gl.createTexture()!
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sky())
  const view=gl.getUniformLocation(prog,'view')
  return (l:Lens)=>{
    gl.useProgram(prog)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
    gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12)
    gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    // Lens.focus adds 17 units to the projected centre. Remove the
    // extra padding from the viewport since the shader offsets it too.
    gl.uniform4f(view,l.w,l.h-34,l.pitchSin,l.pitchCos)
    gl.drawArrays(gl.TRIANGLES,0,count)
  }
}
