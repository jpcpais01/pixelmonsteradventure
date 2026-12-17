import {ascend} from './ascend'
import type {Bone,Motion,Rig,V} from './rig'

const {sin,cos,PI,max,min,hypot,atan2,acos}=Math
const sides=[-1,1]
const copper='39182e 763330 b35228 da7830 ffaf54 ffd992'
const coat='1a1832 282343 353459 524569 836982 c19798'
const pine='0b202e 113746 135357 148179 51cba8 a1fdea'
const amber='+gold', brass='*gold', jade='+teal'
const snow='784551 af745c d9a578 ffe1ab fff4da ffffed'

// A planted hoof cancels the forward translation of the body. The knee
// bends in the opposite direction at the hindquarters.
function leg(body:Bone,s:number,front:boolean){
  const hip=body.joint(s*3.5,0,front?8:-8)
  const shin=hip.joint(0,-10,0)
  const hoof=shin.joint(0,-10,0)
  hip.loft(front?coat:copper,'y',[
    [0,3,0,1.8,2.4],[0,-1,0,3.2,front?3.5:4.7],[0,-6,0,2.25,2.35],[0,-10,0,1.31,1.5]
  ],8)
  shin.loft(coat,'y',[
    [0,1.5,0,.8,.8],[0,-.7,0,1.62,1.76],[0,-4,0,1.04,1.24,brass],
    [0,-5,0,1.16,1.24,snow],[0,-8.6,0,.88,1.04],[0,-10,0,1.34,1.44]
  ],8)
  hoof.loft('ink','y',[[0,.85,0,1,1.2],[0,-.8,.53,1.39,1.84],[0,-1.62,.76,1.51,2.15]],8)
  hoof.tube(brass,[0,-.46,2],[0,-1.5,2.76],.33,.16)
  return (m:Motion,rise:number,run:number)=>{
    const riding=!!m.travel
    const phase=(m.phase/(2*PI)+1+(front?0:riding?.41:.5)+(s<0?(riding?.15:.5):0))%1
    const stance=riding?.26:.34
    const u=max(0,(phase-stance)/(1-stance))
    const swing=sin(PI*u)
    const reach=phase<stance?.5-phase/stance:u*u*(3-2*u)-.5
    const z=reach*stance*(riding?60:48)*run+(front?1:-1)*m.a.fore
    const down=max(5,16.9+rise-swing*(riding?7:5)*run-(front?m.a.raise:0))
    const bend=(front?-1:1)*acos(min(1,hypot(z,down)/20))
    hip.rx=atan2(-z,down)+bend
    shin.rx=-2*bend
    hoof.rx=-hip.rx-shin.rx+.48*swing*run
  }
}

export function hart(r:Rig,evo:boolean,link?:(seat:Bone)=>void){
  const riding=!!link,root=r.root
  root.sx=root.sy=root.sz=evo&&!riding?1.1:1
  const body=root.joint(0,18.5,0)
  body.loft(copper,'z',[[0,1,-14,0,0],[0,.3,-11,5.3,5.7],[0,0,-6,6.1,6.8],
    [0,.45,0,5.5,5.8],[0,0,7,6.4,7.36,coat],[0,1,11,5.58,6.35],[0,3,14,0,0]],12)
  const legs=sides.flatMap(s=>[leg(body,s,true),leg(body,s,false)])
  const tail=body.joint(0,3,-11)
  tail.loft(coat,'z',[[0,0,1,1.6,1.7],[0,0,-3,3,2.8],[0,-3,-7,3.3,4,snow],[0,-6,-10,2,2],[0,-9,-14,0,0]],8)
  const neck=body.joint(0,2,8)
  neck.loft(coat,'y',[[0,-7,2,1.1,1.1],[0,-2,1,6.1,5.9],[0,4,1.6,5.41,5.2],
    [0,9,3.6,3.71,4.36,copper],[0,14,4.6,3.3,3.42]],10)
  const head=neck.joint(0,12,5)
  ascend(r,9,body,head)
  head.loft(copper,'z',[[0,.3,-5,0,0],[0,.65,-2,4.55,5.12],[0,0,2.5,5.02,4.76],
    [0,-.81,5.45,3.4,3.33,snow],[0,-2.61,8.82,2.44,2.22],[0,-2.87,10,1.52,1.35]],10)
  head.ball('ink',0,-2.39,9.42,2.2,1.33,1.34)
  head.gem(brass,0,3.54,4.23,1.82,2.7,.89)
  head.gem(jade,0,3.5,4.97,1.11,1.69,.55)
  const eyes:Bone[]=[]
  for(const s of sides){
    for(let i=0;i<5;i++){
      const y=1+i*1.93,z=-2+i*.42
      neck.loft(i%2?pine:coat,'z',[[2.6*s,y,z+5,2.38,2.75],[3*s,y,z,2.71,2.23],
        [s*(4+i*.23),y-.88,z-4.9,1.7,1.3,i%2?jade:brass],[s*5.7,y-.25,z-7.4,0,0]],7)
    }
    neck.tube(snow,[s*2.7,9,6.45],[s*.27,-3,7.32],1.61,.3,7)
    neck.tube(brass,[s*5.4,3,1],[0,-1.2,7.9],.8,.92,7)
    for(let i=0;i<4;i++)body.gem(snow,s*5.44,2.4-i%2,-10+i*2.47,.74,.72,1.13)
    head.tube(coat,[s*3,2,-1],[s*10.4,6,-3.6],2.42,.16,7)
    head.tube(snow,[s*4,2.8,.55],[s*9.5,5.9,-2],1.27,.1,7)
    head.tube(snow,[s*3.33,2.51,4.36],[s*4.86,2.87,.28],.75,.42)
    const eye=head.joint(s*4.01,.35,3.68)
    eyes.push(eye)
    eye.ball('ink',0,0,0,1.06,1.72,1.54)
    eye.ball(jade,s*.45,-.3,.52,.79,1.18,1.16)
    eye.ball('ink',s*.69,.03,.87,.61,.95,.93)
    eye.ball('shine',s*.96,.67,1.04,.46,.54,.56,6)
    // Swept copper crown, with luminous new growth on each tine.
    const tip=evo?jade:amber
    const a:V=[s*3.2,3.56,-.44],b:V=[s*6,8.74,-2.43],c:V=[s*9,11.36,-6]
    head.tube('leather',a,b,1.44,1.09)
    head.tube(brass,b,c,1.18,.92)
    head.tube(tip,c,[s*8.46,evo?18:15,-8.5],1,0)
    head.tube(tip,b,[s*4.84,13,1.42],.93,.11)
    if(evo){
      head.tube(brass,c,[s*13,14.4,-5],.87,.68)
      head.tube(tip,[s*13,14.4,-5],[s*14.5,18.2,-4],.94,.34)
      head.tube(tip,[s*5.1,7.2,-2],[s*10,9.64,2.4],1.04,.36)
    }
  }
  neck.gem(brass,0,-1.4,7.79,2.6,3.53,1.05)
  neck.gem(jade,0,-1.6,8.5,1.58,2.18,.89)
  if(link){
    // Ivory winter coat, violet mane and quilted cloth under the stirrups.
    const ivory='473353 8f6e8d ccb4b6 f1dabe fff3dd fffff9'
    const royal='1b1434 392563 534398 8361c7 c6aaff f7ebff'
    const night='191832 292049 3d3666 585494 9d94c1 dcdced'
    r.colors=r.colors.map(c=>c===copper?ivory:c===coat?night:c===pine?royal:c===jade?amber:c)
    for(const s of sides){
      head.tube('leather',[s*4,2,-1],[s*2.9,-1.74,7],.78,.53,6)
      head.tube(brass,[0,.6,6.57],[s*2.94,-1.71,7],.61,.71,6)
      head.ball(brass,s*3.23,-1.61,6.48,.96,1.23,1.08,7)
      head.tube(brass,[s*4.3,1,.1],[s*5.4,-3.11,-2.14],.65,.42,6)
      head.gem(royal,s*5.41,-3.34,-2.14,1.11,1.87,1.36)
      body.loft(royal,'y',[[s*4.1,6.72,-1,2.13,7.85],[s*6.2,3,-1,1.92,8.52],
        [s*6.4,-1.74,-2.2,1.38,7.4,brass],[s*6.46,-2.66,-3.27,1.16,6.12,royal],
        [s*6.56,-6.67,-4.34,.38,.82]],8,true)
      body.gem(brass,s*7.9,.13,-4.75,.9,3.41,2.33)
      body.gem(amber,s*8.46,.13,-4.75,.54,2.17,1.31)
      body.tube('leather',[s*6,5,-2],[s*8.51,-3,1],.58,.63,6)
      body.tube(brass,[s*8.51,-3,1],[s*7.4,-4.41,3],.53,.61,6)
      body.tube(brass,[s*7.4,-4.41,3],[s*7.56,-4,1],.61,.71,6)
    }
    body.ball(brass,0,4,0,7.99,3.43,7.58)
    body.ball(royal,0,4.61,0,7.74,3.39,7.37)
    body.ball('leather',0,6.7,0,5.36,2.23,5.6)
    for(const s of sides){
      body.tube('leather',[s*5.6,7,1],[s*6.6,-4,1],1.21,.95)
      body.gem(brass,s*7.37,3,1,1.25,2.35,1.89)
    }
    link(body.joint(0,8.6,0))
  }
  return (m:Motion)=>{
    const {phase:q,a,hit}=m
    const run=m.travel?Math.min(1,m.travel.speed*2):m.state==='walk'?1:0
    const rise=a.height-hit*2+(riding?1.96*sin(q-.6):1.24*cos(2*q))*run+.44*sin(q)*(1-run)
    body.dy=rise;body.dz=a.push-3*hit;body.rx=.023*sin(q)+.036*a.bow+.057*run
    body.rz=.027*a.bank+.051*sin(q)*run
    head.rx=.09+.085*sin(q+.61)+.04*a.bow
    head.ry=.081*cos(q)* (1-run)
    neck.rx=.1+.39*run+.058*a.bow+.07*sin(q-.4)
    for(const step of legs)step(m,rise,run)
    for(const eye of eyes)eye.sy=1-.93*max(m.hit,m.blink)
    tail.rx=-.22+.85*run+.15*sin(q)
    tail.ry=.32*sin(q-.7)
  }
}

const abyss='181734 292549 343270 4945a4 7068cd a8a6ff'
const orchid='512266 952980 d34793 f27f9c ffb5ae ffe3ce'
const foam='+sky'
export function ray(r:Rig,evo:boolean){
  const root=r.root
  root.sx=root.sy=root.sz=evo?1.1:1
  const b=root.joint(0,21,0)
  ascend(r,10,b)
  b.loft(abyss,'z',[[0,0,-14,0,0],[0,0,-7,5.6,3.8],[0,0,3,9.1,5.3],[0,-.36,8,7.58,4.54],[0,-.72,12,2,1]],12)
  b.ball('ivory',0,-2.27,5.4,7.78,2.74,6.6)
  const fins=sides.map(s=>{
    const f=b.joint(s*6,0,1)
    const tip=f.joint(s*12,0,-.4)
    f.loft(abyss,'x',[[s*-1,0,0,3.9,9.81],[s*5,.44,-.45,2.65,8.62],[s*12,0,0,1.45,6.11]],10)
    tip.loft(orchid,'x',[[s*-1,0,0,1.87,6.45],[s*4,.5,.75,1.21,4.21],[s*8,1.6,1.83,.77,2.58,foam],[s*(evo?15:11),4,3.6,0,0]],9)
    for(let i=0;i<3;i++){
      f.tube(i===1?'sky':orchid,[s*(1+i*3),2.68-i*.38,5.94-i],[s*(6+i*2),1.63,-6],1.16,.22)
      tip.tube(abyss,[s*i*2,1.18,.55],[s*(i*2+2),.2,-8+i*2.6],1.18,.04)
    }
    f.tube(foam,[0,1.33,8.9],[s*12,.51,5.62],.79,.65)
    const eye=b.joint(s*5.87,1.42,8.96)
    eye.ball('ink',0,0,0,2.29,2.58,2.31)
    eye.ball('gold',s*.8,-.25,1.08,1.38,1.77,1.26)
    eye.ball('ink',s*.87,.25,1.39,1.19,1.34,1.18)
    eye.ball('shine',s*1.26,1,2.02,.58,.68,.59)
    b.tube(orchid,[s*3.5,1.64,9],[s*3.47,2.05,14],1.68,.78)
    b.tube(foam,[s*3.47,2.05,14],[s*4.12,3,16],.8,.08)
    for(let i=0;i<4;i++)b.gem(foam,s*(2.1+i*.84),4.85-i*.3,4-i*2.8,.63,.54,.91)
    return (m:Motion)=>{
      const q=m.phase
      f.rz=s*(.38*sin(q)-.1-.043*m.a.wing)
      tip.rz=s*(.52*sin(q-1.11)+.16+.037*m.a.spread)
      eye.sy=1-.93*max(m.hit,m.blink)
    }
  })
  b.gem('*gold',0,4.96,2,3.31,1.7,5.33)
  b.gem('+sky',0,6.08,2,2.36,1.15,3.89)
  if(evo){
    b.loft(orchid,'y',[[0,4,-4,1.34,5.52],[0,9,-7,.89,3.88,foam],[0,14,-13,0,0]],8)
    for(const s of sides)b.tube('gold',[0,4.1,-3],[s*5,7,-11],1.06,.08)
  }
  const tails=(evo?[-1,0,1]:[0]).map(s=>{
    let joint=b
    return Array.from({length:6},(_,i)=>{
      const part=joint.joint(i?0:s*2,0,i?-5:-9)
      part.tube(i%2?'violet':abyss,[0,0,1],[0,0,-5],1.49-i*.16,1.41-i*.16)
      part.tube(foam,[0,.86,0],[0,.8,-5],.39,.31)
      if(i===5){
        part.gem(orchid,0,0,-5,2.72,1.62,4.3)
        part.gem(foam,0,1.01,-5,1.53,.81,2.92)
      }
      joint=part
      return part
    })
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m
    b.dy=2.15*sin(q-.62)+a.height-2*hit
    b.dx=a.sway;b.dz=a.push
    b.rx=-.31+.093*sin(q)+.04*a.bow
    b.rz=.045*a.bank+.059*cos(q)
    for(const flap of fins)flap(m)
    tails.forEach((tail,j)=>tail.forEach((part,i)=>{
      part.rx=.17*cos(q-i*.78+j*.47)+.009*a.tail
      part.ry=.18*sin(q-i*.67)+(i===0?(j-1)*.52*+evo:0)
    }))
  }
}
