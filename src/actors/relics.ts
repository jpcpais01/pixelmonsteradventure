import {ascend} from './ascend'
import type {Bone,Motion,Rig,V} from './rig'

const {sin,cos,PI,max,min,acos,atan2,hypot}=Math
const sides=[-1,1]
const china='*493e75 8185c3 b9c6eb f5ecdd fff8de ffffff'
const iris='*201953 343486 5651ca 828afa babdff efefff'
const silk='6a2157 9a2866 d64284 ff80a1 ffb9b5 fff6d9'
const brass='*gold',sun='+gold'
const steel='*121537 1e2550 36447b 546cb1 8db7e4 c1faff'
const navy='0c0e1e 141333 191d3c 252a50 414b72 6578a6'
const spark='+be4112 e0760a ffb816 ffdf36 fff790 fffff6'
const aqua='*071c3d 114169 077187 08adb5 36ded2 b3ffed'
const mirror='*272066 4157a2 487ece 6ecbea b2faff fffaff'
const coral='602250 b9305b ef575c ff8a63 ffc482 fff0cd'
const pearl='+sky'

function star(b:Bone,x:number,y:number,z:number,r:number){
  b.gem(brass,x,y,z,r*.65,r*1.35,r*.44)
  b.gem(sun,x,y,z+.08,r,r*.44,r*.41)
  b.gem('shine',x,y,z+r*.31,r*.27,r*.59,r*.19)
}

// The clapper and chimes lag behind the shell. The paired sashes pick up
// the same swing one joint at a time, then stream back during travel.
function bellume(r:Rig,evo:boolean){
  const b=r.root.joint(0,23,0)
  ascend(r,19,b)
  b.loft(china,'y',[
    [0,-8,0,12,12,brass],[0,-6.8,0,12.1,12.1,iris],[0,-5,0,10.6,10.6,brass],
    [0,-4,0,10.1,10.1],[0,-1,0,8.9,8.9],[0,4,0,8.2,8.2],
    [0,7,0,7,7],[0,9,0,4.6,4.6,iris],[0,10,0,3.8,3.8,brass],[0,11,0,3.4,3.4]
  ],16)
  const loop=b.joint(0,14,0)
  loop.hoop(brass,0,0,0,3.95,1.04,10)
  star(loop,0,evo?5:3.75,0,evo?4.8:2.6)
  const clapper=b.joint(0,-7.3,0)
  clapper.tube(brass,[0,0,0],[0,-7,0],.78)
  clapper.ball(iris,0,-6,0,3.65,3.34,3.65,10)
  star(clapper,0,-7,3,2.4)
  for(let i=0;i<10;i++){
    const a=PI*i/5
    b.gem(i%2?sun:china,11*sin(a),-5.7,11*cos(a),1.3,1.46,1.3)
    const petal=b.joint(0,0,0)
    petal.ry=a
    petal.gem(iris,0,7,6.6,2.16,3.5,1.03)
    petal.gem(brass,0,7.23,7.24,.77,1.9,.63)
  }
  star(b,0,5.1,8.02,2.36)
  star(b,0,.7,-8.51,3.45)
  const eyes=sides.map(s=>{
    const eye=b.joint(3.64*s,.56,7.95)
    eye.ry=s*.44
    eye.ball('ink',0,0,0,1.5,2.76,.94,9)
    eye.gem(pearl,0,.3,.78,.62,1.55,.47)
    return eye
  })
  const streamers=sides.map(s=>{
    b.ball(iris,s*8,3.5,-1,2.5,2.75,2.65,8)
    b.ball(brass,s*9,4,-.23,1.97,1.97,1.97,7)
    const arm=b.joint(s*9,4,-1)
    arm.tube(brass,[0,0,0],[s*7,1,-1],1.18,.81)
    const drop=arm.joint(s*7,1,-1)
    drop.tube(sun,[0,0,0],[0,-6,0],.62)
    if(evo){
      drop.loft(china,'y',[[0,-11,0,4.6,4.6,brass],[0,-9.6,0,4,4],[0,-6,0,2.7,2.7,iris],[0,-4.7,0,1,1]],9)
      star(drop,0,-12,0,2.24)
    }else star(drop,0,-6,0,2.85)
    let parent=arm
    const sash=Array.from({length:6},(_,i)=>{
      const seg=parent.joint(i?0:s*3,0,i?-4.5:0)
      const width=1.95+.58*cos(i*1.3)
      seg.loft(silk,'z',[[0,0,.76,width,.77],[0,0,-3.3,width+.3,.7,i===4?brass:silk],
        [0,0,i===5?-7:-5.1,i===5?0:width,.54]],6)
      parent=seg
      return seg
    })
    return (q:number,flare:number,run:number)=>{
      arm.rz=s*(.22+.25*sin(q-.42)+flare*.48)
      drop.rz=-arm.rz+.29*cos(q-.74)
      drop.rx=.27*cos(q)-.52*run
      sash.forEach((p,i)=>{
        p.rx=i===0?-.91+.48*run:.145*cos(q-i*.94)+.016
        p.ry=-s*(i===0?.55:.082*sin(q-i*.87))
        p.rz=s*(i===0?.51:.16*cos(q-i*.72))
      })
    }
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,run=+(m.state==='walk'),attack=+(m.state==='attack')
    const ring=attack*sin(q)*(m.skill+1)
    b.dy=2.1*cos(q)+a.height-2*hit+.92*ring;b.dz=a.push;b.dx=a.sway
    b.rz=.14*sin(q)+.04*a.bank+.2*ring
    b.rx=.19*run+.061*a.bow+.12*hit-.14*ring
    loop.ry=.57*sin(q-.77)+ring*.43
    clapper.rz=.46*sin(q-1.6)-b.rz+.019*a.tail
    clapper.rx=.28*cos(q)-run*.43+ring*.24
    for(const eye of eyes)eye.sy=1-.92*max(hit,m.blink)
    for(const sway of streamers)sway(q,a.charge*.72+a.spread*.04+ring*.26,run)
  }
}

// The wheel and the dynamo rotate independently around a shared axle.
// Copper spokes always cross the gap between the hub and the rim.
function voltgear(r:Rig,evo:boolean){
  const b=r.root.joint(0,22,0),wheel=b.joint(0,0,0),core=b.joint(0,0,0)
  ascend(r,20,b,wheel)
  wheel.hoop(steel,0,0,0,13.55,3.04,16)
  wheel.hoop(brass,0,0,2.61,13.72,.92,16)
  wheel.hoop(brass,0,0,-2.61,13.72,.92,16)
  for(let i=0;i<12;i++){
    const tooth=wheel.joint(0,0,0)
    tooth.rz=i*PI/6
    tooth.loft(navy,'y',[[0,13.5,0,3.7,4.62],[0,16.3,0,3.86,4.51,steel],
      [0,19,0,2.9,3.54]],6,true)
    tooth.tube(i%3?brass:spark,[0,17,-3.57],[0,17,3.57],1.22,1.22,6)
    if(!(i%2)){
      tooth.tube(brass,[0,5,0],[0,12,0],1.35,1.8,7)
      tooth.tube(spark,[0,5,1],[0,11,1.5],.64)
    }
  }
  b.loft(navy,'z',[[0,0,-8,4,4,steel],[0,0,-5,7.7,7.7,brass],
    [0,0,-3.7,7.9,7.9],[0,0,3.3,7.9,7.9,brass],[0,0,5,7.6,7.6],[0,0,7,6,6]],12,true)
  b.ball(spark,0,0,-8,2.4,2.4,1.7)
  core.ball(spark,0,0,6.48,5.09,5.09,3.9,12)
  // Lightning-shaped dark aperture set over the incandescent heart.
  core.loft(navy,'y',[[ -2,-5.7,9,0,0],[1,.81,10.4,2.35,.8]],4,true)
  core.loft(navy,'y',[[ -1,-.74,10.41,2.36,.8],[2,5.68,9,0,0]],4,true)
  const arms=sides.map(s=>{
    const arm=b.joint(4*s,0,4.36)
    arm.tube(steel,[0,0,0],[s*12,0,2],1.73,2.2,7,true)
    arm.tube(sun,[s*2,.55,1.4],[s*12,.55,3.86],.6)
    const gear=arm.joint(s*12,0,2.6)
    gear.tube(brass,[0,0,-2],[0,0,2],4.24,4.24,10,true)
    for(let i=0;i<7;i++){
      const a=i*PI*2/7
      gear.tube(brass,[3.2*cos(a),3.2*sin(a),0],[5.16*cos(a),5.16*sin(a),0],1.43,1.32,5,true)
    }
    gear.tube(navy,[0,0,1.8],[0,0,3],2.7,2.7)
    gear.gem(spark,0,0,3,1.55,2.22,1.18)
    if(evo){
      arm.loft(steel,'x',[[s*11,0,2,2.76,3.2],[s*16,3,1,3.61,3.73,brass],[s*21,11,-2,0,0]],6,true)
      arm.tube(spark,[s*14,0,1.2],[s*19,-6,-2],1.86,.13)
    }
    return (q:number,pulse:number)=>{
      arm.rz=s*(.21+.22*sin(q-.87)+.59*pulse)
      arm.ry=-s*(.14+.26*pulse)
      gear.rz=-q*s
    }
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,run=+(m.state==='walk'),attack=+(m.state==='attack')
    const charge=attack*sin(q*.5)**2*.54+.46*a.charge
    b.dy=1.67*cos(q)+a.height-1.3*hit;b.dz=a.push;b.dx=a.sway
    b.ry=.12*sin(q)+attack*.26*m.skill*sin(q)
    b.rx=.12+.21*run+.045*a.bow-.34*hit+.24*charge
    b.rz=.12*cos(q)+.055*a.bank
    wheel.rz=q*(run?1:attack?1:.5)+a.roll
    core.rz=.14*sin(q)+charge*(m.skill-1)*PI*.62
    core.sx=core.sy=1+.088*sin(q)+.23*charge
    core.dz=charge*1.35
    for(const spin of arms)spin(q,charge)
  }
}

// Rough coral antlers contrast with the clean, reflective facets.
function reef(b:Bone,s:number,x:number,y:number,z:number){
  const pt=(u:number,v:number,w:number):V=>[s*(u+x),v+y,w+z]
  const fork=pt(2,5,-1)
  b.tube(coral,pt(0,0,0),fork,1.67,1.27,6)
  for(const [u,v,w] of [[4,10,-1],[-1,8,-3],[6,6,1]]){
    const tip=pt(u,v,w)
    b.tube(coral,fork,tip,1.21,.85,6)
    b.ball('ivory',...tip,.94,.93,.97,6)
  }
}

function tideglass(r:Rig,evo:boolean){
  const b=r.root.joint(0,13,0)
  b.loft(aqua,'y',[[0,-4,0,4,4],[0,2,0,8.2,6.1,mirror],[0,4,0,9,7],
    [0,11,-1,12,8],[0,15,-2,8,6],[0,17,-2,4,4]],7,true)
  b.gem(iris,0,7,-7,5,7,3)
  b.gem(pearl,0,7,-8.6,3,5,2)
  b.gem(mirror,0,6,6.25,4.78,5,2.1)
  b.gem(pearl,0,6,7.99,2.36,3.54,1.08)
  const head=b.joint(0,14,2)
  ascend(r,21,b,head)
  head.loft(mirror,'y',[[0,-4,1,6,5],[0,1.6,1,7.33,6.5,aqua],[0,6,0,6.87,6,mirror],
    [0,10,-2,4.75,4.58],[0,13,-3,0,0]],6,true)
  head.loft(navy,'z',[[0,2,3,6.6,4.8],[0,2.34,6,5.64,4.31],[0,2.5,7.42,4,2.86]],6,true)
  const lens=head.joint(0,2.44,7.5)
  lens.gem(pearl,0,0,0,3.21,2.91,1.46)
  lens.gem('ink',0,0,.98,.89,2.29,.74)
  lens.gem('shine',-.76,.77,1.31,.86,.96,.53)
  head.gem(iris,0,7,4.9,1.71,2.57,.96)
  const limbs=sides.map(s=>{
    const shoulder=b.joint(s*9.15,10,0),hand=shoulder.joint(s*5,-7,2)
    shoulder.ball(iris,s*1.1,-.28,0,4.46,4.9,5.02,8)
    shoulder.tube(pearl,[0,0,0],[s*5,-7,2],1.9,1.23)
    shoulder.loft(aqua,'y',[[s*3,-4.3,1,3.28,3.5],[s*3,1,0,5.59,6.48,mirror],
      [s*4,5,-1,4.17,4.66],[s*6,7.45,-2,0,0]],6,true)
    reef(shoulder,s,4,4,-1)
    if(evo){
      reef(head,s,3,6,-3)
      shoulder.loft(iris,'x',[[s*3,1,-1,3.8,4.23],[s*8,3,-2,3.36,3.28,mirror],
        [s*15,9,-3,0,0]],6,true)
      hand.gem(mirror,s*7,-3.4,2,3.6,6.1,3.5)
      hand.gem(pearl,s*8,-3.3,4,1.44,3.49,1.8)
    }
    hand.loft(mirror,'y',[[s*2,-10,2,4,4],[s*2,-7,2,6.25,6.72,aqua],
      [s*2,-2,1.4,6.32,6.12,iris],[s*.5,1.8,0,3.22,4]],6,true)
    hand.gem(pearl,s*2,-4.5,7.27,2.22,3.33,1.34)
    for(let i=-1;i<=1;i++)hand.gem(i===0?iris:mirror,s*(2+3*i),-8.6,5,2.18,3.62,2.67)
    const hip=b.joint(s*4.38,0,0),knee=hip.joint(0,-6,0),foot=knee.joint(0,-6,0)
    hip.tube(iris,[0,0,0],[0,-6,0],3.64,2.75,6,true)
    knee.loft(aqua,'y',[[0,-6,0,3,3],[0,-2,0,4.44,4.32,mirror],[0,1,0,3.14,3.22]],6,true)
    foot.loft(mirror,'y',[[0,-3,1.2,4.7,6,navy],[0,-2,1,4.63,5.9],[0,1,0,3.23,3.45]],6,true)
    return (m:Motion,run:number)=>{
      const {a,phase:q}=m
      // A 29-unit gait with a linear planted interval. The moving foot
      // clears the terrain and returns before the next weight transfer.
      const t=q+(s<0?PI:0),cycle=t/(2*PI)%1,stance=.405
      const u=max(0,(cycle-stance)/(1-stance))
      const swing=run*(cycle<stance?.5-cycle/stance:u*u*(3-2*u)-.5)
      const lift=run*3.58*sin(u*PI)**2
      const reach=+(m.state==='attack')*sin(q*.5)**2*(m.skill===0&&s===1?1.27:m.skill===1?.71:.33)
      shoulder.rx=.74*swing-.17-.062*a.raise-reach*.85-.045*a.punch
      shoulder.rz=s*(.11+.13*sin(q)+.04*a.spread)
      hand.rx=-.33+.14*sin(t)-reach*.37
      hand.sx=hand.sy=hand.sz=1+.1*a.charge
      hand.sy+=.039*a.punch
      hand.ry=-s*(.18+.08*a.guard)
      shoulder.ry=-s*(.082*a.guard+(s===1&&m.skill===0?.085*a.punch:0))
      hand.rz=s*(.24+.063*a.guard)
      const z=29*stance*swing,down=max(3,10+b.dy-lift)
      const bend=acos(min(1,hypot(down,z)/12))
      hip.rx=-atan2(z,down)-bend
      knee.rx=2*bend
      foot.rx=-hip.rx-knee.rx
    }
  })
  return (m:Motion)=>{
    const {a,phase:q,hit}=m,run=+(m.state==='walk')
    b.dy=(run?-.86*cos(2*q+.55):.41*sin(q))+a.height-hit*1.8
    b.dz=a.push;b.dx=a.sway+run*1.04*sin(q)
    b.ry=.17*run*cos(q)+.04*a.bank
    head.ry=-b.ry+.11*sin(q)
    head.rx=.05*cos(q)+.045*a.bow-.24*hit
    lens.sy=1-.86*max(hit,m.blink)
    for(const move of limbs)move(m,run)
  }
}

export function relics(r:Rig,id:number,evolved:boolean){
  r.root.sx=r.root.sy=r.root.sz=evolved?1.12:1
  return id===19?bellume(r,evolved):id===20?voltgear(r,evolved):tideglass(r,evolved)
}
