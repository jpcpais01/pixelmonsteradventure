import {H} from './bounds'
import {skyShader} from './lighting'
import {canvas,random,rect,round,oval,line} from './pixels'
import {river,width,type World} from './world'
import {spans} from './depth'
import type {Quad} from './mesh'

// Two 512px-wide strips. The first is a plan view of the stream bed and
// stores local water depth in alpha. The second captures the reflected bank.
export function stream(world:World){
  const p=canvas(1024,2*H),s=random(427)
  const pixels=p.createImageData(512,2*H)
  for(let y=-H;y<H;y++){
    const c=river(y),r=width(y)
    for(let x=Math.floor(c-r-14);x<=c+r+14;x++){
      const i=((y+H)*512+x)*4
      const breadth=(x-c)/r,d=Math.max(.035,1-breadth*breadth)
      const shoal=3*Math.sin(x*.15+Math.sin(y*.08)*3)+2*Math.cos(y*.12+x*.04)
      const rock=10*Math.sin(x*.28+y*.1)+15*Math.sin(shoal)+6*s()
      pixels.data[i]=135+rock
      pixels.data[i+1]=171+rock*.78
      pixels.data[i+2]=139+rock*.65
      pixels.data[i+3]=Math.min(255,Math.max(3,218*d+shoal*6))
    }
  }
  p.putImageData(pixels,0,0)
  // Cobbles beneath the surface catch the shallow turquoise light.
  for(let j=0;j<5700;j++){
    const y=s()*2*H-H,x=river(y)+(s()<.5?-1:1)*width(y)*(.39+.6*s())
    const r=round(1+s()*3)
    const base=round(55+s()*110)
    p.globalCompositeOperation='source-atop'
    oval(p,'#28444d',x+2,y+H+1,r+1,r)
    oval(p,'rgb('+base+','+(base+37)+','+(base+33)+')',x,y+H,r+1,r)
    rect(p,'#cef4c3',x-r,y+H-r,1+r)
  }
  p.globalCompositeOperation='source-over'
  rect(p,'#467d9a',512,0,512,2*H)
  p.save();p.beginPath();p.rect(512,0,512,2*H);p.clip()
  for(let prop of world.props){
    if(prop.x< -90||prop.x>590||prop.kind==='rail')continue
    p.save()
    p.translate(512+prop.x,H+prop.y)
    p.transform(1,0,-.32,-.87,0,0)
    p.drawImage(prop.img,-prop.w/2,-prop.h,prop.w,prop.h)
    p.restore()
  }
  p.restore()
  // Sunlight focused by intersecting wave fronts. An offline-generated
  // periodic tile fits in unused space beside the stream bed.
  const tile=canvas(120,120),img=tile.createImageData(120,120)
  const points=Array.from({length:48},()=>[s()*120,s()*120])
  for(let y=0;y<120;y++)for(let x=0;x<120;x++){
    let first=1e4,next=1e4
    for(const [u,v] of points){
      let dx=Math.abs(u-x),dy=Math.abs(v-y)
      const d=Math.min(dx,120-dx)**2+Math.min(dy,120-dy)**2
      if(d<first){next=first;first=d}else if(d<next)next=d
    }
    const i=4*(y*120+x)
    img.data[i]=255*Math.exp(-1.5*(Math.sqrt(next)-Math.sqrt(first)))
    img.data[i+1]=128+53*Math.sin(y*Math.PI/6+Math.sin(x*Math.PI/20))+46*Math.cos((y+x*.25)*Math.PI/5)
    img.data[i+2]=128+50*Math.cos(y*Math.PI/10+x*Math.PI/12)+52*Math.sin(x*Math.PI/15+Math.sin(y*Math.PI/20))
    img.data[i+3]=255
  }
  tile.putImageData(img,0,0)
  p.drawImage(tile.canvas,904,0)
  return p.canvas
}

export function pads(q:Quad){
  const p=canvas(96,32),s=random(6054)
  for(let i=0;i<3;i++){
    const x=i*32+16
    oval(p,'#135961',x,18,14,12)
    oval(p,'#367445',x,16,14,12)
    oval(p,'#7cb540',x,15,13,11)
    oval(p,'#a4ce43',x-2,12,10,7)
    line(p,'#d7e963',x-9,8,x+4,18)
    line(p,'#579737',x-2,16,x+6,21)
    for(let j=0;j<11;j++)rect(p,'#166363',x+j+3,16-j*.4,1,1+j*.68)
    if(i===2)for(let k=0;k<8;k++){
      const u=x+Math.sin(k*2.35)*5,v=13+Math.cos(k*2.35)*5
      oval(p,'#c73c77',u,v+1,3,3);oval(p,'#f384aa',u,v,3,2)
      rect(p,'#ffecdb',u-2,v-2,3)
      oval(p,'#f8cb38',x,13,3,2)
    }
  }
  for(let j=0;j<56;j++){
    const y=round(s()*(2*H-90))-H+45
    if(spans.some(a=>Math.abs(a.y-y)<53))continue
    const x=river(y)+(s()<.5?-1:1)*width(y)*(.27+.27*s())
    for(let i=0;i<3;i++){
      const u=x+Math.sin(i*2.4)*10,v=y+Math.cos(i*2.4)*8
      const w=4+i*1.6,z=-13.6+i*.15
      q(p.canvas,[[u-w,v-w,z],[u+w,v-w,z],[u+w,v+w,z],[u-w,v+w,z]],[i*32,0,32,32])
    }
  }
}

export const waterShader=`
precision highp float;
${skyShader}
varying vec2 uv;
varying float haze;
uniform sampler2D atlas;
uniform float time;
vec3 ripple(vec2 p){
 return texture2D(atlas,(vec2(904.,0.)+clamp(fract(p/120.)*120.,.5,119.5))/vec2(1024.,${2*H}.)).rgb;
}
vec4 bed(vec2 p){
 return texture2D(atlas,(p+vec2(.5,${H}.5))/vec2(1024.,${2*H}.));
}
void main(){
 vec2 pos=uv;
 float t=time;
 vec3 n=ripple(pos*vec2(.81,1.3)-vec2(t*1.7,t*5.));
 vec3 m=ripple(pos*vec2(.51,.89)+vec2(1.6*t,-2.3*t));
 vec3 w=ripple(pos*vec2(.31,.41)+vec2(-.76*t,-1.69*t));
 vec2 normal=(n.gb+m.bg-1.)*.72+(w.gb-.5)*.49;
 vec4 soil=bed(pos);
 float depth=soil.a;
 vec2 offset=normal*vec2(2.1,3.)+depth*vec2(-2.,7.);
 vec4 rocks=bed(pos+offset);
 float pool=smoothstep(0.,1.,depth);
 float transmittance=exp(-pool*2.7);
 vec3 tint=mix(vec3(.025,.85,.77),vec3(.02,.31,.47),pool);
 vec3 color=mix(tint,rocks.rgb*vec3(.72,1.24,1.02),.67*transmittance);
 float focus=ripple(pos*.73+normal*3.0+vec2(2.,-3.1)*t).r;
 color+=vec3(.36,.86,.61)*(focus*.46+.29*m.r)*(.92-.65*pool);
 vec3 reflection=bed(pos+vec2(512.,0.)+normal*vec2(5.,10.)).rgb;
 float skylight=smoothstep(.15,.55,reflection.b);
 float shade=1.-smoothstep(27.,49.,min(abs(pos.y-18.),abs(pos.y-410.)));
 float glint=smoothstep(.46,.69,normal.x)*(.35+skylight*.65);
 // The long ripple arcs from droplets striking the surface travel at
 // different times in each pool. Highlights break up in the current.
 vec2 cell=floor((pos+vec2(10.,0.))/vec2(62.,72.));
 vec2 local=mod(pos+vec2(10.,0.),vec2(62.,72.))-vec2(31.,36.);
 float phase=fract(dot(cell,vec2(.723,.326))+.24*t);
 float radius=length(local-normal*1.25-vec2(0.,phase*9.));
 float rings=1.-smoothstep(.20,1.04,abs(radius-26.*phase));
 rings+=.65*(1.-smoothstep(.12,1.,abs(radius-26.*phase+4.5)));
 color+=vec3(.3,.66,.68)*rings*max(0.,.9-phase)*m.g;
 // Small schools below the wave field. Bend the tail upstream.
 vec2 fish=mod(pos+offset+vec2(0.,5.*t),vec2(71.,147.))-vec2(35.,73.);
 fish.x+=sin(fish.y*.12+time*3.)*1.8;
 float body=length(fish*vec2(.5,.13));
 float tail=length((fish-vec2(0.,7.))*vec2(.36,.34));
 color=mix(color,vec3(.015,.24,.31),.44*(1.-smoothstep(.85,1.15,min(body,tail)))*smoothstep(.15,.55,depth));
 color+=vec3(.24,.57,.53)*(1.-smoothstep(.45,.69,body))*(1.-smoothstep(-.4,.4,fish.x))*.34;

 color=mix(color,reflection*vec3(.83,.96,1.1),.26+.18*normal.y);
 color+=vec3(.77,.94,.87)*glint;
 color*=mix(vec3(1.),vec3(.80,.86,.92),shade);
 float wave=sin(pos.y*.52+t*1.7+n.b*3.);
 float foam=1.-smoothstep(.015,.05,abs(depth-.21-.06*wave));
 color+=vec3(.46,.65,.67)*foam*smoothstep(.42,.55,n.g);
 color+=vec3(.11,.18,.20)*smoothstep(.66,.75,m.g)*smoothstep(.65,.73,n.g);
 vec3 lit=skyLight(mix(color,vec3(.59,.77,.82),haze),1.);
 float path=1.-smoothstep(.0,.48,abs(pos.x-262.+normal.x*58.+sin(pos.y*.017)*22.)/98.);
 lit+=sky.x*path*vec3(.33,.51,.61)*smoothstep(.48,.74,n.g+.13*m.r)*(1.-shade);
 if(pos.y>1200.){
   // A stepped band of broken foam where the river enters salt water.
   float edge=pos.y+7.*wave+n.r*15.+sin(pos.x*.22)*5.;
   if(edge>1280. || smoothstep(1220.,1285.,edge)>m.b) discard;
   lit=mix(lit,vec3(.11,.35,.47)*(1.-.7*sky.x),smoothstep(1200.,1278.,edge)*.87);
 }
 gl_FragColor=vec4(lit,1.);
}`
