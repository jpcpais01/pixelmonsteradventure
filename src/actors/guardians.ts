import {ascend} from './ascend'
import type {Bone,Motion,Rig,V} from './rig'

const {PI,sin,cos,max,min,asin,hypot,atan2,acos}=Math
const sides=[-1,1]
const brass='*462037 814536 b66f38 de9a48 ffd77a fff7ce'
const iron='*151528 202035 383650 50506c 88869a bfced2'
const copper='*341a30 66263a 98372b bd5330 f09243 ffe083'
const fire='+b42111 f0370a ff6a0a ffa32b fff39d ffffe9'
const whiteHot='+ff8314 ffb428 ffd65a fffd9c ffffee ffffff'
const ash='171426 201b38 302949 493c69 625486 9581ae'
const silk='261838 49305d 6c4687 95619d bf93c7 f2c8e5'
const bone='412b44 8c5c61 be9688 e8cfae fff3d8 fffffa'
const cinnabar='+931631 c2182c ec2221 ff4924 ff7836 fffdca'
const forest='122234 113939 145644 1c7852 48a457 93d653'
const moss='173038 29523a 428038 7fb33b b9d948 e8f898'
const oak='251934 452733 6e4030 966239 c58543 f8c477'
const sap='+046d63 18ad84 43e8a4 97ffcd e2fff0 fffff2'

function core(r:Rig,evo:boolean,y:number){
  r.root.sx=r.root.sy=r.root.sz=evo?1.09:1
  return r.root.joint(0,y,0)
}

export function forgeheart(r:Rig,evo:boolean){
  const b=core(r,evo,22)
  ascend(r,16,b)
  b.loft(iron,'y',[[0,-11,0,3.8,4,brass],[0,-9,0,6.6,6.8],[0,-5,0,9.3,8],
    [0,2,0,10.1,8.5,copper],[0,6,0,9.6,7.9],[0,9.1,0,7.2,6.3,brass],
    [0,10.3,0,7.3,6.34],[0,12,0,4.6,4.2]],12,true)
  const jet=b.joint(0,-10,0)
  jet.loft(fire,'y',[[0,0,0,3.3,3.3],[0,-3.3,0,2.1,2.1,'flame'],[0,-7,-1,0,0]],8)
  // Protective ring and iris rotate independently of the cast iron drum.
  const lens=b.joint(0,1.3,6.4)
  lens.rx=-.23
  lens.tube('ink',[0,0,-1.7],[0,0,3.2],8.6,7.5,12,true)
  lens.hoop(brass,0,0,3.21,6.52,1.18)
  lens.hoop(copper,0,0,4,5.25,.78)
  const iris=lens.joint(0,0,3)
  iris.ball(fire,0,0,0,4.9,4.9,2.94,12)
  iris.gem(whiteHot,0,0,2.42,2.1,4,1.04)
  for(let i=0;i<8;i++){
    const a=PI*i/4
    lens.ball(i%2?iron:'*gold',6.6*cos(a),6.6*sin(a),4.1,.78,.78,.65,6)
  }
  // Heat exchanger at the back, with glowing slots between the dark fins.
  b.tube(brass,[0,0,-5],[0,0,-9.6],7.2,6.4,10,true)
  b.ball(fire,0,0,-9.55,5.2,5.2,.89)
  for(let i=-1;i<=1;i++)b.tube(iron,[-5,i*2.7,-10.3],[5,i*2.7,-10.3],.8,.8,6)
  const helm=b.joint(0,11,3.8)
  helm.rx=-.18
  helm.loft(iron,'y',[[0,-2,0,5.1,4],[0,.5,0,6.6,5.1,'ink'],[0,3.7,0,6.93,5.22],
    [0,5.23,0,6.2,5.2],[0,7.42,0,3.76,3.72]],10,true)
  helm.gem(brass,0,5.21,4.7,1.8,2.77,1.21)
  const hands=sides.map(s=>{
    helm.tube(fire,[0,1.74,5.19],[s*5.31,2.61,3.5],.53,.81,6)
    helm.tube(iron,[s*.62,3.35,5.21],[s*5.91,4.52,3.1],.86,1.26,6,true)
    if(evo)helm.tube(brass,[s*4,4.41,1],[s*6,10.22,-1.34],1.66,.08,6,true)
    const x=s*7.4,top=evo?20:16
    b.loft(iron,'y',[[x,2,-4,3.3,3.3],[x,top-5,-5,2.6,2.6,brass],[x,top-4,-5,2.9,2.9],
      [x,top-2,-5,2.6,2.6,copper],[x,top,-5,3.3,3.3],[x,top,-5,2.4,2.4,'ink'],[x,top-2,-5,2.3,2.3]],8,true)
    b.ball(fire,x,top-1.6,-5,2.19,.51,2.19,8)
    const flame=b.joint(x,top-1.42,-5)
    flame.loft(fire,'y',[[0,0,0,1.41,1.41],[0,2.4,0,2,2,'flame'],[s,6.4,-1.81,0,0]],7)
    flame.tube(whiteHot,[0,0,0],[0,4,.83],1.21,0,6)
    b.tube(copper,[s*7,4,0],[s*11.4,4,0],4.7,3.3,8,true)
    b.tube(brass,[s*10.8,4,0],[s*12,4,0],3.7,3.7,8,true)
    // Telescoping filament between the shoulder socket and hovering fist.
    const wire=b.joint(s*11,4,0),hand=wire.joint(s*6,0,0)
    wire.tube(fire,[0,0,0],[s*6,0,0],1.18,.88,7)
    const wrist=hand.joint(0,0,0),glove=wrist.joint(0,0,0)
    glove.loft(iron,'z',[[0,0,-5,3.2,3.5,brass],[0,0,-3,5.8,6.1],[0,0,-2,6,6.3],
      [0,0,1,5.4,5.5,copper],[0,0,4,5.1,5.2],[0,0,5,4.2,4.3]],8,true)
    for(let i=-1;i<=1;i++){
      glove.tube(brass,[i*2.71,2.7,3.63],[i*2.71,2.1,6],1.75,1.45,6,true)
      glove.tube(iron,[i*2.71,2.1,6],[i*2.71,-1.55,5.51],1.48,1.34,6,true)
    }
    glove.tube(copper,[-s*4,-1,1],[-s*2,-2.61,5.5],2.42,1.71,7,true)
    glove.gem(fire,0,5.62,0,1.92,.93,2.54)
    if(evo){
      for(const i of [-1,1])glove.tube(brass,[s*3.97,i*2,-3],[s*7.33,i*3,-9.5],1.87,.15,6,true)
      b.tube(copper,[s*7,5,-3],[s*12.1,14,-3],3.3,1.44,6,true)
    }
    return (m:Motion)=>{
      const {phase:q,a}=m
      const x=max(2.6,6-a.guard*.49),y=-7.8+s*1.17*cos(q)+a.raise,z=5+.96*sin(q)+a.punch*(s===1||m.skill===1?1.72:.48)
      const length=hypot(x,y,z)
      flame.sy=1+.22*sin(3*q+s)+.21*a.charge
      flame.rx=-.12+.27*cos(2*q+s)
      wire.rz=s*asin(y/length);wire.ry=-s*atan2(z,x)
      wire.sx=length/6;hand.sx=1/wire.sx
      // Undo the two arm rotations in reverse order to isolate wrist twist.
      wrist.rz=-wire.rz
      glove.ry=-wire.ry-s*(.11+.028*a.guard)
      glove.rz=s*(.39+.21*sin(q)+.077*a.punch)
      glove.rx=.16-.054*a.raise
    }
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,move=+(m.state==='walk')
    b.dy=1.42*sin(q)+a.height-2*hit;b.dz=a.push;b.dx=a.sway
    b.rx=.19*move+.047*a.bow-.22*hit;b.rz=.04*cos(q)+.04*a.bank
    lens.rz=.41*sin(q)+1.54*a.charge
    iris.sy=1-.29*m.blink;iris.sz=1+.14*sin(2*q)+a.charge*.45
    jet.sy=1+.15*sin(3*q)+.25*move+.4*a.charge
    jet.rx=.42*move+.17*cos(q)
    for(const hand of hands)hand(m)
  }
}

// The inner robe ends in a taper of smoke, with separate streamers drifting
// out from the sleeves and the split hem. Each joint lags the previous one.
export function ashveil(r:Rig,evo:boolean){
  const b=core(r,evo,22)
  b.loft(ash,'y',[[0,-15,-6,0,0],[0,-10,-3,6.51,4.7],[0,-5,0,5.1,4.4],
    [0,0,0,4.5,4.3],[0,5,0,8.4,5.1],[0,8,0,5.4,4]],10)
  const head=b.joint(0,10.5,1.2)
  ascend(r,17,b,head)
  head.loft(ash,'y',[[0,-5,0,6,6],[0,-1,0,8.38,7],[0,4,-1,7.7,7],
    [0,8,-2,5.7,5.7,silk],[0,10,-4,3.8,4],[0,12,-10,0,0]],12)
  // Smooth porcelain over the folded cowl. The short red tears sit on the
  // surface of the mask itself, never in the shadow of the hood.
  const mask=head.joint(0,.8,5.27)
  mask.rx=-.24
  mask.loft(bone,'y',[[0,-7.2,1.5,.4,.7],[0,-3.3,1,3.92,2.52],[0,.44,0,5.61,3.8],
    [0,3.7,-.31,5.28,3.22],[0,6.4,-1,1.92,2.51]],10)
  mask.gem(copper,0,3.31,3,1.4,2.32,.68)
  mask.gem(cinnabar,0,3.31,3.42,.82,1.68,.52)
  b.gem(brass,0,1.37,5,2.71,4,1.33)
  b.gem(cinnabar,0,1.37,5.71,1.31,2.54,1.25)
  const panels=sides.map(s=>{
    mask.tube('ink',[s*.89,-.27,3.78],[s*4.77,1.45,2.26],.79,.58,8)
    mask.gem(cinnabar,s*2.52,-.41,3.45,.65,1.42,.55)
    mask.tube(cinnabar,[s*2.52,-.5,3.51],[s*1.35,-4.8,3.11],.57,.14,6)
    head.tube(silk,[s*5.5,-3,3],[s*7,4.6,1.92],1.61,1.82)
    head.tube(brass,[s*7,4,2],[s*9.7,evo?14:9,-1.7],1.71,0,6,true)
    if(evo){
      if(s>0)head.hoop(brass,0,3,-7.41,11.27,.62)
      for(let i=0;i<3;i++)head.gem(cinnabar,s*11.2*sin(1+i*.7),3+11.2*cos(1+i*.7),-7.41,1.44,2.73,1.1)
    }
    const arm=b.joint(s*6,5.1,0)
    arm.loft(silk,'x',[[0,0,0,3.1,3.6],[s*4,.41,0,3.6,3.1,ash],
      [s*8,-.81,1.71,4.62,3.88],[s*10,-1,3,5.15,4.12,brass],[s*11,-1,3.3,5,4.11,'ink']],8)
    arm.ball('ink',s*11,-1,3.3,1,4.22,3.6)
    arm.gem(cinnabar,s*12.2,-1,3.3,2.8,2.3,1.61)
    return (m:Motion)=>{
      const {phase:q,a}=m
      arm.rz=s*(-.53+.18*sin(q+s*.73)+.08*a.raise+.039*a.spread)
      arm.ry=-s*(.47+.12*cos(q)+.071*a.punch-.035*a.spread+(s>0?.14*a.bow:0))
    }
  })
  const trains=[-2,-1,0,1,2].map(j=>{
    let parent=b
    return Array.from({length:5},(_,i)=>{
      const w=2.61+.84*sin(i*1.41),p=parent.joint(i?0:j*2.4,i?-4.15:2,i?0:Math.abs(j)*2.21-4)
      p.loft(j%2?ash:silk,'y',[[0,.61,0,w,1.74],[0,-3,0,w+.34,1.34,i===4?cinnabar:undefined],
        [0,i===4?-7:-5,0,i===4?0:2,i===4?0:1.04]],7)
      if(i===2)p.gem(brass,0,-1,1.46,1.33,2.21,.4)
      parent=p
      return p
    })
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,move=+(m.state==='walk')
    b.dy=1.84*cos(q)+a.height-2*hit;b.dz=a.push;b.dx=a.sway
    b.rx=.19*move+.047*a.bow-.22*hit;b.rz=.06*sin(q)+.04*a.bank
    head.ry=.17*sin(q);head.rx=.12*cos(q)-b.rx*.4;head.rz=-.14*cos(q)+.21*hit+.037*a.bank
    mask.rz=m.skill===1?.061*a.bank:0
    mask.sz=1+.22*a.charge
    for(const panel of panels)panel(m)
    trains.forEach((train,j)=>train.forEach((p,i)=>{
      p.rx=(i===0?.24+move*.37:.163)+.19*sin(q-.8*i+j)+.024*a.tail
      p.rz=(i===0?(j-2)*(.29+.018*a.spread):0)+.13*cos(q-.74*i+j*.66)+a.bank*.008
    }))
  }
}

function sprig(p:Bone,s:number,x:number,y:number,z:number){
  for(const i of [-1,0,1])p.loft(i===0?forest:moss,'y',[
    [x,y,z,1.3,1.3],[x+s*(1+i*2),y+2,z-i,1.86,1.34],[x+s*(2+i*4),y+5-i,z-i*2,0,0]
  ],5,true)
}

export function mosshelm(r:Rig,evo:boolean){
  const hips=core(r,evo,13.3)
  const b=hips.joint(0,0,0)
  b.loft(oak,'y',[[0,-2,0,6,5],[0,2,0,7.3,5.3,brass],[0,3.21,0,7.3,5.3,forest],
    [0,8,0,9.81,6.6],[0,13,-1,10.43,7.42],[0,16,-1,6.72,6.4]],10,true)
  b.gem(brass,0,7,6,3.4,4.6,1.24)
  b.gem(sap,0,7,6.88,1.74,2.7,.74)
  const h=b.joint(0,16,2)
  ascend(r,18,b,h)
  h.loft(oak,'y',[[0,-5,0,4.5,4.1],[0,-3.3,0,6.5,6.4],[0,1.8,0,7.7,7.6,brass],
    [0,3,0,7.83,7.8,forest],[0,6,0,6.6,6.3],[0,7.81,-.6,4.5,4.66]],10,true)
  h.ball('ink',0,-.7,5.4,6.2,3.63,3.16,12)
  const slit=h.joint(0,-.43,7.88)
  slit.ball(sap,0,0,0,4.83,.77,1.03)
  h.gem(brass,0,4.53,7.03,2.6,4.3,1.5)
  h.gem(moss,0,4.62,8.14,1.42,2.61,.71)
  sprig(h,1,1,6,-.84)
  const limbs=sides.map(s=>{
    const a:V=[s*5,3.35,1.21],fork:V=[s*11,5.2,.34],tip:V=[s*14.15,10.7,-1]
    h.tube(bone,a,fork,2.42,1.83,7,true)
    h.tube(bone,fork,tip,1.88,1.28,7,true)
    h.tube(bone,tip,[s*13.4,evo?18:14.5,-2.61],1.43,.05,6,true)
    h.tube(bone,fork,[s*10.4,11.49,1.21],1.64,.11,6,true)
    if(evo){
      h.tube(bone,tip,[s*19,15,1],1.51,.05,6,true)
      sprig(h,s,s*14,10,-1)
    }
    for(let i=0;i<3;i++){
      const x=s*(2.87+i*2.85)
      b.loft(i===1?moss:forest,'y',[[x,1+i,-4,0,0],[x,9,-5,3.7,3.5],[x,15,-3,3.5,3.2],[x,17,-1,0,0]],7,true)
    }
    const arm=b.joint(s*9.41,11,0),elbow=arm.joint(s*2,-8,0)
    arm.tube(oak,[0,0,0],[s*2,-9,0],4.13,3.11,7,true)
    arm.loft(forest,'y',[[s*2,-3,0,6.91,6.1,brass],[s*2,-2,0,7,6.21],
      [s,2,-1,6,6.3,moss],[0,4,-1,4.71,4.71],[0,6,-1,1.21,1.21]],8,true)
    sprig(arm,s,s*2,3,-2)
    elbow.loft(oak,'y',[[0,1,0,3.21,3.13],[0,-2,0,4.5,4.51,brass],[0,-3,0,4.52,4.53],
      [0,-7,0,4.13,4.71,forest],[0,-10,0,3.76,3.82]],8,true)
    elbow.gem(evo?sap:moss,0,-5,4.61,1.42,2.41,.63)
    for(const i of [-1,0,1])elbow.tube(oak,[i*1.93,-8,1],[i*1.83,-12.1,2.21],1.67,1,6,true)
    const hip=hips.joint(s*4.68,0,0),knee=hip.joint(0,-7,0),foot=knee.joint(0,-7,0)
    hip.tube(oak,[0,1.2,0],[0,-7,0],3.7,2.6,8,true)
    knee.loft(forest,'y',[[0,1,0,3.6,3.6,brass],[0,0,0,3.7,3.7],[0,-5,0,3,3],[0,-7,0,3.41,3.4]],8,true)
    foot.loft(oak,'y',[[0,1,0,3,3.2],[0,-.5,1.1,4.2,5.42],[0,-2,1.2,4.21,5.6]],8,true)
    return (m:Motion,run:number)=>{
      const {phase:q,a}=m,t=q+(s>0?PI:0)
      arm.rx=-.26+.54*run*sin(t)-.11*a.raise-a.punch*(s===1?.12:.044)
      arm.rz=s*(.11-.071*a.guard+.05*cos(q))
      elbow.rx=-.44+.16*sin(t)-.051*a.punch
      const u=t/(2*PI)%1,step=max(0,(u-.4)/.6)
      const z=run*(u<.4?.5-u/.4:step*step*(3-2*step)-.5)*13
      const stomp=m.state==='attack'&&m.skill===1&&s>0?max(0,a.raise)*.59:0
      const down=max(3,11.3+hips.dy-4.1*sin(PI*step)**2*run-stomp)
      const bend=acos(min(1,hypot(z,down)/14))
      hip.rx=atan2(-z,down)-bend
      knee.rx=2*bend
      foot.rx=-hip.rx-knee.rx
    }
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,run=+(m.state==='walk')
    hips.dy=(run?.78*cos(2*q):.33*sin(q))+a.height-1.6*hit
    hips.dz=a.push;hips.dx=a.sway
    b.ry=.17*cos(q)*run+.061*a.bank;b.rx=.08+.15*run+.043*a.bow-.21*hit
    h.rx=-b.rx*.73+.04*cos(q);h.ry=-b.ry*.67+.11*sin(q)
    slit.sy=1-.78*m.blink+.74*a.charge
    for(const limb of limbs)limb(m,run)
  }
}
