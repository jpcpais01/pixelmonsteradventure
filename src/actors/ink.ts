import {maxBones} from './rig'

const ramps:Record<string,string>={
  ink:'130f23 161327 19142b 211834 2d2540 423452',
  shine:'ffffe5 ffffee fffff2 fffff6 fffffb ffffff',
  ivory:'422b46 98615a c98962 f6cf9b fff0cd fffff4',
  gold:'551e34 98372b cc681f f8a829 ffde65 fff9c6',
  steel:'181936 344066 53658a 819ec1 b9dfeb f5fff8',
  leather:'361927 592535 874134 b96036 e48343 fdc975',
  teal:'132237 14455a 157879 23b5a0 73e9cc e8ffda',
  ruby:'461330 892133 c92431 f24837 ff8772 ffe59e',
  sky:'132145 16447a 067ab1 18c4df 88f5fa edffff',
  violet:'291744 4d207f 6e32b1 a15cf1 d496ff f0dfff',
  leaf:'143438 146052 168458 47bb61 a5e450 eaff8c',
  flame:'612338 99332e ce4724 f57731 ffb452 ffe594'
}
const rgb=(hex:string)=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
function ramp(code:string){
  const values=(ramps[code]??code).trim().split(/\s+/).map(rgb)
  if(values.length===6)return values
  if(values.length!==1||values[0].some(Number.isNaN))throw Error('Invalid pigment '+code)
  const [r,g,b]=values[0]
  return [[16+r*.19,12+g*.14,31+b*.22],[17+r*.36,11+g*.29,28+b*.44],
    [12+r*.65,5+g*.61,19+b*.73],[r,g,b],[r*.89+68,g*.88+57,b*.85+38],[r*.45+172,g*.45+159,b*.51+131]]
}
export function palette(colors:string[]){
  const data=new Uint8Array(6*colors.length*4)
  colors.forEach((value,i)=>{
    const type=value[0]==='+'?255:value[0]==='*'?128:0
    ramp(value.replace(/^[+*#]+/,'')).forEach((color,shade)=>{
      data.set(color.map(v=>Math.min(255,Math.round(v))),(i*6+shade)*4)
      data[(i*6+shade)*4+3]=type
    })
  })
  return data
}

// The sun map records height along the light ray through each point on the
// ground. It serves both self-shadowing and the articulated cast silhouette.
const axes=`
const vec2 sun=vec2(.672,.544);
const vec2 pitch=vec2(.8910065,.4539905);
uniform float groundPitch;
const vec2 pivot=vec2(128.,92.);
`
export const meshVertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 binding;
uniform mat4 bones[${maxBones}];
uniform vec2 facing;
uniform bool shadow;
flat out float ink;
out vec3 n;
${axes}
void main(){
  mat4 bone=bones[int(binding.x)];
  mat3 yaw=mat3(facing.y,0.,-facing.x,0.,1.,0.,facing.x,0.,facing.y);
  vec3 p=yaw*(bone*vec4(position,1.)).xyz;
  n=yaw*mat3(bone)*(normal/max(vec3(.0001),vec3(dot(bone[0],bone[0]),dot(bone[1],bone[1]),dot(bone[2],bone[2]))));
  ink=binding.y+1.;
  vec2 pixel=shadow?128.+(p.xz+sun*p.y)*1.6:pivot+2.*vec2(p.x,dot(vec2(pitch.x,-groundPitch),p.yz));
  gl_Position=vec4(pixel/128.-1.,-(shadow?p.y:dot(pitch.yx,p.yz))/96.,1.);
}`
export const meshFragment=`#version 300 es
precision highp float;
flat in float ink;
in vec3 n;
out vec4 color;
void main(){
  color=vec4(normalize(n)*.5+.5,ink/255.);
}`
export const screenVertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
export const resolveFragment=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D surface;
uniform sampler2D depths;
uniform sampler2D lightDepth;
uniform sampler2D pigment;
uniform vec3 tint;
uniform bool shadow;
uniform ivec2 origin;
// Neighbour atlas coordinates and relative scales in this actor's local
// projection. Empty neighbourhoods bypass all inter-actor depth lookups.
uniform int count;
uniform vec4 relative[6];
uniform ivec2 tiles[6];
in vec2 uv;
out vec4 color;
${axes}
const ivec2 taps[4]=ivec2[](ivec2(0,1),ivec2(1,0),ivec2(0,-1),ivec2(-1,0));
float depth(ivec2 p){return (0.5-texelFetch(depths,p,0).r)*192.;}
vec3 pick(int i,int level){return texelFetch(pigment,ivec2(level,i),0).rgb;}
void main(){
  if(shadow){
    // Ground projection uses the same horizontal scale as the world.
    vec2 g=(uv-.5)*vec2(160.,-160.);
    float h=texelFetch(lightDepth,origin+ivec2(128.+1.6*g),0).r;
    color=h<1.?vec4(.059,.081,.18,1.):vec4(0.);
    return;
  }
  ivec2 cell=ivec2(uv*256.);
  if(any(lessThan(cell,ivec2(1)))||any(greaterThan(cell,ivec2(254)))){color=vec4(0.);return;}
  ivec2 p=origin+cell;
  vec4 s=texelFetch(surface,p,0);
  int mat=int(s.a*255.+.5)-1;
  vec3 c;
  if(mat<0){
    // Use the nearest material's ink. Keep lit edges softer and never
    // expand the contour a second time on diagonals.
    for(int i=0;i<4;i++){
      s=texelFetch(surface,p+taps[i],0);
      if(s.a>0.)break;
    }
    if(s.a==0.){color=vec4(0.);return;}
    mat=int(s.a*255.+.5)-1;
    c=mix(vec3(.075,.054,.137),pick(mat,0),.55);
    if(s.y>.75)c=mix(c,pick(mat,1),.26);
  }else{
    vec3 n=normalize(s.rgb*2.-1.);
    float d=depth(p);
    vec2 pos=(vec2(cell)+.5-pivot)*.5;
    float det=pitch.x*pitch.x+groundPitch*pitch.y;
    vec3 w=vec3(pos.x,(pos.y*pitch.x+d*groundPitch)/det,(d*pitch.x-pos.y*pitch.y)/det);
    vec3 l=normalize(vec3(-sun.x,1.,-sun.y));
    vec3 eye=normalize(vec3(0.,groundPitch,pitch.x));
    float key=dot(l,n);
    float edge=dot(eye,n);
    vec2 q=(w.xz+sun*w.y)*1.6+128.;
    float blocker=(.5-texelFetch(lightDepth,origin+ivec2(clamp(q,0.,255.)),0).r)*192.;
    float shadowed=smoothstep(.57,1.53,blocker-w.y+.28*key);
    for(int i=0;i<count;i++){
      vec4 r=relative[i];
      vec2 at=pivot+2.*(pos*r.z+r.xy);
      if(all(greaterThanEqual(at,vec2(0.)))&&all(lessThan(at,vec2(256.)))){
        float other=depth(tiles[i]+ivec2(at));
        if(other>d*r.z+r.w){color=vec4(0.);return;}
      }
      vec2 receiver=(w.xz+sun*w.y)*r.z+vec2(r.x,-r.y*1.41421);
      vec2 sampleAt=128.+1.6*receiver;
      if(all(lessThan(abs(receiver),vec2(80.)))){
        float h=(.5-texelFetch(lightDepth,tiles[i]+ivec2(sampleAt),0).r)*192.;
        shadowed=max(shadowed,smoothstep(.35,1.4,h-w.y*r.z));
      }
    }
    float ao=0.,crease=0.;
    for(int i=0;i<4;i++){
      ivec2 a=taps[i];
      float jump=depth(p+a)-d;
      float farJump=depth(origin+clamp(cell+4*a,ivec2(0),ivec2(255)))-d;
      ao+=smoothstep(.42,2.,jump)*(1.-smoothstep(4.,9.,jump));
      ao+=smoothstep(1.,4.,farJump)*(1.-smoothstep(5.,11.,farJump));
      crease=max(crease,step(2.35,jump));
    }
    float finish=texelFetch(pigment,ivec2(0,mat),0).a;
    bool metallic=finish>.3&&finish<.8;
    float light=2.84+key*1.12+n.y*.83+n.z*.63-shadowed*.62-ao*.17-crease*.89;
    light+=max(0.,-n.y)*.43;
    // A wide, broken light band on polished ridges and a smaller hot core.
    float gloss=dot(n,normalize(vec3(-.57,.84,.42)));
    if(metallic)light+=step(.78,gloss)*1.45-step(.52,gloss)*.42+step(.84,n.y)*.45;
    if(gloss>.952&&shadowed<.4)light+=.68;
    if(edge<.32&&n.y<.15)light-=.83;
    if(n.x>.55&&n.y>.3&&edge<.48)light+=1.2;
    if(finish>.8)light=4.15+key*.55+n.y*.65;
    c=pick(mat,int(clamp(floor(light),0.,5.)));
  }
  float night=tint.x*(1.-tint.z*.55);
  c=mix(c,c*vec3(.39,.55,.82)+vec3(.025,.056,.14),night);
  c=mix(c,c*vec3(.46,.59,.78)+vec3(.026,.05,.1),tint.y);
  c=mix(c,vec3(1.,.61,.19),tint.z*.19);
  color=vec4(c,1.);
}`
