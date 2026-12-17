import {ascend} from './ascend'
import type {Bone, Rig, Motion} from './rig'

const {sin,cos,atan2,acos,hypot,max,min,PI} = Math
const sides = [-1,1]
const copper='612338 99332e ce4724 f57731 ffb452 ffe594'
const russet='471d31 752436 ad352a da4520 f77726 ffad49'
const maroon='29162d 451829 632131 8d2b37 bd4a30 ec7546'
const honey='68233e b34628 e97d31 f9ac40 ffdf73 fff7bb'
const mint='11323c 195451 208069 3caf7c 79dd8e d4f8a6'
const fir='111e34 15333e 15454c 16615a 249273 49b487'
const lime='153736 166047 288d4c 61bf52 bbf15d f2ffad'
const petal='591951 a83166 dc4482 ff76a6 ffb9ca fffce3'
const flax='743848 bc7555 ecc08a ffdba4 fff3ca fffff0'
const plume='7c4c5c d69a77 f2cd99 ffe6b8 fff4d7 fffff7'
const cyan='+47fbff', citron='+ffed88', spark='+fff8c0'

// The upper and lower legs form a two-link chain. The ankle follows a
// measured stance arc, with the paw counter-rotated to land sole first.
function limb(spine:Bone,stag:boolean,front:boolean,s:number) {
  const x = s*(stag?3.48:3.62)
  const z = front ? 7.95 : -8
  const pivot=front?(stag?1.06:1.55):0
  const upper=spine.joint(x,pivot,z)
  const l1=stag?9:7.3, l2=stag?9.8:7.4
  const lower=upper.joint(0,-l1,0)
  const foot=lower.joint(0,-l2,0)
  const sock=stag?fir:maroon
  const coat=stag?mint:copper
  const width=front?2.45:3.1
  upper.loft(coat,'y',[
    [0,4,.2,.1,.1],[0,2,0,width*.8,width],[0,0,0,width,width*1.35],
    [0,-l1*.45,front?0:.45,width*.84,width*1.05,stag?fir:russet],
    [0,-l1*.9,.1,1.43,1.7],[0,-l1-.8,0,.8,.9]
  ])
  if(stag&&!front){
    for(const [dy,dz] of [[1,-1.7],[1.6,.6],[.1,2],[-.65,-.4]])
      upper.ball(flax,2.77*s,dy,dz,.48,.66,.68,6)
  }
  lower.loft(sock,'y',[
    [0,1.1,0,1.2,1.2,stag?fir:russet],[0,-.8,0,1.55,1.67],
    [0,-l2*.47,front?0:-1.04,1.26,1.32],
    [0,-l2*.62,front?.12:-1.28,1.16,1.22],
    [0,-l2+.85,0,1,1.1,stag?'gold':maroon],[0,-l2+.14,0,1.13,1.24],[0,-l2-.5,0,.85,.85]
  ],8)
  if(stag){
    foot.loft('ink','y',[[0,.7,0,1,.95],[0,-.5,.38,1.23,1.45],[0,-1.6,.67,1.3,1.55]],8,true)
    foot.gem('gold',0,-.8,2,.34,.72,.24)
  }else{
    foot.loft(maroon,'z',[[0,-.13,-1.28,.6,.78],[0,-.36,0,1.6,1.25],[0,-.64,1.47,1.89,1.04],[0,-.72,2.78,1.04,.7]],8)
    for(const i of [-1,1])foot.ball(russet,i*.83,-.63,2.22,.73,.75,.9,6)
  }

  return (m:Motion,height:number)=>{
    const {state,time,a}=m
    let rise = front?a.fore*(s<0?.93:.78):a.hind
    let reach = front?a.kick:a.trail
    let roll=0
    if(state==='walk'){
      // Stagger contact on each diagonal, rather than hopping in pairs.
      const t=(time+(front?0:.5)+(s<0?(stag?.16:.11):0))%1
      const stance=stag?.305:.29, distance=stag?56:53
      const reachMax=distance*stance*.5
      if(t<stance)reach=reachMax-t*distance
      else{
        const u=(t-stance)/(1-stance)
        const lift=sin(PI*u)
        reach=reachMax*(2*u*u*(3-2*u)-1) - (1-stance)*distance*u*(1-u)*(1-2*u)
        rise=lift*lift*(stag?7.2:5.5)*(front?1:.86)
        roll=sin(2*PI*u)*lift*.84
      }
    }else reach+=s*.95+(front?.4:-.65)
    const drop=max(3.2,height+pivot-1.6-rise)
    // Let the scapula slide with a planted forepaw at the limits of reach.
    const stretch=max(0,hypot(reach,drop)-l1-l2)
    upper.dz=reach*.04
    upper.dy=-min(pivot,stretch*.9)
    const d=min(l1+l2-.001,hypot(reach-upper.dz,drop+upper.dy))
    const turn=(front?1:-1)*acos((d*d+l1*l1-l2*l2)/(2*d*l1))
    upper.rx=turn-atan2(reach-upper.dz,drop+upper.dy)-spine.rx
    lower.rx=-(front?1:-1)*acos((d*d-l1*l1-l2*l2)/(2*l1*l2))
    foot.rx=roll-lower.rx-upper.rx-spine.rx
  }
}

// A socket is a shallow relief tangent to the skull. The tear line, iris,
// dark pupil and glint close around one pivot as the upper lid drops.
function eye(head:Bone,stag:boolean,evo:boolean,s:number) {
  const socket=head.joint(4.09*s,.66,4.93)
  socket.ry=s*.69
  socket.sx=1.13
  socket.sy=1.12
  socket.rx=-.18
  const lid=socket.joint(0,0,0)
  const iris=evo?cyan:stag?'+ad5925':'+ffb533'
  const w=stag?2.17:2
  lid.loft('ink','x',[
    [-s*w,-.52,.04,.05,.1],[-s*1.15,-.04,.14,1.58,.6],
    [s*.25,.08,.23,1.93,.62],[s*1.52,.29,.12,1.36,.5],[s*2.7,1.47,-.12,0,0]
  ])
  lid.ball(iris,-.13*s,-.2,.72,1.27,1.44,.38)
  lid.ball('ink',-.25*s,.23,.97,.99,1.18,.34,8)
  lid.ball('shine',-.28-.23*s,.74,1.29,.56,.56,.23,8)
  lid.ball(spark,.34*s,-.89,1,.28,.24,.14,6)
  socket.loft(stag?flax:honey,'x',[
    [-1.76*s,1.68,-.06,.08,.08],[-.48*s,2.26,.04,.57,.45],
    [1.32*s,2.43,-.17,.49,.39],[2.5*s,2.23,-.52,0,0]
  ],7)
  return (m:Motion)=>{
    lid.sy=max(.095,1-m.blink-.84*m.hit)
    lid.rz=s*(.02+.1*m.a.charge)
  }
}

function visage(neck:Bone,stag:boolean,evo:boolean) {
  const coat=stag?mint:copper
  const head=neck.joint(0,stag?12.14:10,stag?4.7:5.25)
  if(stag){head.sx=.96;head.sy=1.04;head.sz=1.13}
  head.loft(coat,'z',[
    [0,.5,-6.8,.4,.42],[0,.6,-5.7,4.5,4.5],[0,.57,-3.3,6.6,6.2],
    [0,.36,0,7.26,6.68],[0,.15,3.55,6.39,5.45],
    [0,-.31,5.54,4.38,3.69],[0,-1.12,6.8,1.94,1.82],[0,-1.4,7.18,.54,.67]
  ],14)
  // Wide cheek patches meet the light underside of the muzzle.
  head.loft(flax,'z',[
    [0,-2.16,-2,4.76,3.1],[0,-2.06,1.5,6.96,3.58],[0,-2.28,4.53,5.39,3.23],
    [0,-2.47,7.34,3.65,2.07],[0,-2.56,9.52,2.08,1.3],[0,-2.54,10,.88,.67]
  ],12)
  head.loft(coat,'z',[
    [0,1.15,3.35,3.23,3.98],[0,.38,5.48,2.39,2.81],
    [0,-.67,7.57,1.57,1.04],[0,-1.68,9.71,1,.52]
  ])
  head.loft('ink','y',[
    [0,-.85,9.88,.8,.54],[0,-1.13,9.93,1.79,1.19],[0,-1.94,10.05,1.55,1.05],[0,-2.87,10.05,.26,.52]
  ],8)
  head.ball('steel',-.59,-1.02,10.58,.57,.24,.39,6)
  const jaw=head.joint(0,-3.54,4.47)
  jaw.loft('ink','z',[[0,-.35,0,3.56,.36],[0,-.26,3.4,2.81,.44],[0,-.21,5.37,1.49,.21]],8)
  jaw.loft(flax,'z',[[0,-.83,-2,4.2,1.29],[0,-.72,2.07,3.56,1.23],[0,-.55,4.68,2.03,.69],[0,-.53,5.15,1.56,.37]],8)
  const eyes=sides.map(s=>eye(head,stag,evo,s))
  const jewel=evo?(stag?citron:cyan):stag?'+a3fc97':citron
  head.gem(stag?'*gold':russet,0,3.44,5.26,1.69,2.72,1.27)
  head.gem(jewel,0,3.5,5.79,1.17,2.1,1.1)
  head.gem('shine',-.11,4.12,6.61,.34,.61,.29)
  for(const s of sides){
    // Sloping swept locks tie the crown to the nape.
    head.loft(stag?mint:honey,'z',[
      [0,4.9,3.4,.15,.1],[1.47*s,6.09,.77,1.51,1.42],
      [2*s,6.75,-1.54,1.66,1.36],[2.74*s,7.2,-4.48,0,0]
    ],7)
    if(stag){
      head.loft(flax,'x',[
        [s*1.83,4.39,3.45,.49,.42],[s*3.23,3.87,4.43,.54,.73],
        [s*4.68,2.88,4.61,.37,.45],[s*5.79,1.98,3.32,0,0]
      ],7)
    }else{
      for(const [y,z,d,c] of [[-.15,1.4,9.6,copper],[-2.25,1.1,10.53,flax],[-3.4,-.78,9.07,flax]] as const){
        head.loft(c,'x',[[s*3.6,y,z,1.78,3.26],[s*6.6,y+.37,z-.67,1.77,2.47],[s*d,y+1.6,z-3.68,0,0]],7)
      }
    }
  }
  const ears=sides.map(s=>stag?hartsEar(head,evo,s):foxEar(head,evo,s))
  return (m:Motion)=>{
    const {a,phase:p,hit,state}=m,walk=state==='walk'
    head.rx=(walk?-.11:stag?-.095:-.18)+a.bow*.057+.043*sin(p-.5)-.22*hit
    head.ry=(walk?.037:.115)*sin(p-.8)+.09*a.sway
    head.rz=(walk?.04:.056)*cos(p)+.1*hit
    jaw.rx=.535*a.jaw
    for(const eye of eyes)eye(m)
    for(const ear of ears)ear(m)
  }
}

function foxEar(head:Bone,evo:boolean,s:number){
  const ear=head.joint(4.5*s,3.54,-1.7)
  const tip=evo?11.2:10
  ear.loft(copper,'y',[
    [0,-1.85,0,3.57,2.4],[.57*s,1.4,0,3.26,2.15],
    [1.73*s,4,-.17,2.24,1.63,russet],[3.77*s,7.88,-1.27,1.24,.93,'ink'],
    [5.1*s,tip,-2.36,0,0]
  ])
  ear.loft(maroon,'y',[
    [0,.5,1.79,2.02,.7],[1*s,2.47,1.78,2.12,.73],[3.85*s,7.78,-.18,0,0]
  ],8)
  for(const i of [0,1])ear.loft(flax,'y',[
    [i*s,-.5,2.15,1.43,.95],[s*(i+.24),1.52,2.42,.97,.56],[s*(i*2+.23),3.7-i*.59,2.21,0,0]
  ],6)
  if(evo){
    ear.tube('*gold',[s*3.35,6.8,-1.05],[s*3.81,7.56,-1.27],1.47,1.29)
    ear.gem(cyan,s*.64,.65,-2.24,1.19,1.71,.56)
  }
  return (m:Motion)=>{
    ear.rx=-.08-.105*sin(m.phase+.5*s)-m.hit*.58-.22*m.a.charge-(m.state==='walk'?.36:0)
    ear.rz=s*(.02+.079*cos(m.phase*2+s)-.15*m.hit)
    ear.ry=.26*s
  }
}

// A calyx, five overlapping facets and a luminous seed.
function blossom(b:Bone,x:number,y:number,z:number,r:number){
  for(let i=0;i<5;i++){
    const a=2*PI*i/5
    b.ball(petal,x+r*.59*sin(a),y+r*.59*cos(a),z,.54*r,.55*r,.48*r,6)
  }
  b.ball(citron,x,y,z+.44*r,.48*r,.49*r,.36*r,6)
  b.ball(flax,x,y,z-.32*r,.42*r,.46*r,.34*r,6)
}

function hartsEar(head:Bone,evo:boolean,s:number){
  const ear=head.joint(5*s,1.9,-1.45)
  ear.loft(mint,'x',[
    [0,0,0,1.85,1.32],[3*s,.96,0,2.03,1.69],[5*s,1.82,-.39,1.76,1.34],[9*s,3.45,-1.85,0,0]
  ])
  ear.loft(flax,'x',[
    [s,.07,1.16,.5,.5],[3.46*s,1.13,1.38,1.09,.53],[7.54*s,2.93,-.62,0,0]
  ],7)
  const antler=head.joint(s*3.62,4.14,-1.88)
  const gold='*gold'
  antler.loft(gold,'y',[
    [0,0,0,1.3,1.24],[s*1.41,3,-.93,1.14,1.03],[s*5.25,5.67,-1.36,.98,.89],
    [s*4.76,8.17,-2.02,.58,.68],[s*3.93,11.06,-2.73,0,0]
  ],7,true)
  antler.tube(gold,[4.94*s,5.4,-1.4],[8.65*s,6.62,-.28],.86,.66,7)
  antler.tube(gold,[8.43*s,6.43,-.29],[9.84*s,10.38,.63],.73,.12,7)
  antler.loft(lime,'x',[
    [9.07*s,8.25,.04,.45,.37],[11.3*s,9.52,.45,1.4,.74],[14.61*s,11.71,-.79,0,0]
  ],6,true)
  antler.tube(citron,[9.36*s,8.31,.77],[12.25*s,10.1,.98],.28,.09,5)
  if(evo){
    antler.tube(gold,[4.69*s,7.22,-1.85],[1.75*s,9.76,-.44],.65,.23,7)
    antler.gem('+75eb96',4.2*s,10.87,-2.64,1.45,2.46,1.23)
    antler.sy=1.2
    blossom(antler,5.26*s,5.74,-.82,2.15)
    blossom(antler,5.29*s,5.7,-1.88,1.66)
  }
  return (m:Motion)=>{
    ear.rx=-.09-.12*sin(m.phase+.5*s)-m.hit*.5
    ear.rz=s*(.06*cos(m.phase+s)-.21*m.hit+.14*m.a.charge)
    ear.ry=s*(.17+.15*sin(m.phase+s)-(m.state==='walk'?-.32:0))
    antler.rz=s*.016*sin(m.phase)
  }
}

const tips=new WeakMap<Rig,Bone>()
export function emberTip(r:Rig){return tips.get(r)}

function brush(r:Rig,spine:Bone,evo:boolean){
  const base=spine.joint(0,1.45,-11)
  const fan=base.joint(0,-1.33,-7.8)
  const flame=fan.joint(0,2.77,-7)
  tips.set(r,flame.joint(0,4.24,-3.22))
  base.loft(russet,'z',[
    [0,0,1,1.8,1.53],[0,-1.1,-3,3.37,3.41],[0,-1.4,-6.8,4.31,4.78],[0,-1.3,-9.17,3.77,4.52]
  ])
  fan.loft(copper,'z',[
    [0,0,3.27,2.88,3.29],[0,.1,.63,4.57,5.05],[0,1.41,-3.39,5.11,5.92],
    [0,2.57,-6.47,4.75,5.38,honey],[0,5.63,-10,2.75,4.59],[0,7.35,-12.56,.74,1.48]
  ],12)
  flame.loft('+ffbb35','y',[
    [0,-2.37,1.36,3.1,2.87],[0,2.15,-1.61,4.11,4.85],[0,5.49,-3.46,2.49,3.14,citron],
    [0,8.9,-6.38,1.15,1.76],[0,12.41,-7.6,0,0]
  ])
  for(const s of sides){
    fan.loft(russet,'z',[
      [1.83*s,-.71,2.48,1.36,1.18],[3.66*s,-.52,-2.83,1.52,2.07],[3.94*s,2.78,-9.17,0,0]
    ],7)
    flame.loft(spark,'y',[
      [3.02*s,-.58,2,0,0],[4*s,1.37,.32,.6,1.22],[3.56*s,3.83,-2.55,.65,1.64],[1.64*s,7.85,-5.24,0,0]
    ],7)
    flame.loft('+ffa337','y',[
      [s*2.35,.61,.77,.58,1.06],[s*3.24,2.24,1.34,.92,1.76],
      [s*3.26,4.76,.08,.51,1.23],[s*3.57,7.31,-.27,0,0]
    ],7)
    if(evo){
      fan.loft('+ff7f29','y',[
        [s*2,.24,-1.44,2.33,2.04],[s*3.73,5.12,-1.7,2.52,3.87,honey],
        [s*5.8,10.2,-4.29,1.24,2.13,citron],[s*7.89,14.4,-5.41,0,0]
      ],7)
      fan.loft(citron,'y',[
        [s*4.4,2.84,-1.84,.77,1.23],[s*5.58,6.78,-2.95,1.21,1.97],[s*7.32,11.63,-4.64,0,0]
      ],6)
    }
  }
  fan.loft('+ff8b1c','z',[
    [0,2.72,.41,1.67,1.68],[0,5.83,-2.72,3.23,1.83],
    [0,5.94,-4.47,2.67,1.48],[0,7.81,-7.42,0,0]
  ],7)
  fan.loft(honey,'y',[
    [0,0,0,2.1,3.61],[0,6,-.83,2.39,2.64,citron],[.84,10,-3.25,0,0]
  ],8)
  return ({phase:p,a,state,hit}:Motion)=>{
    const run=state==='walk'
    base.rx=-.026+.116*sin(p-.48)+a.tail*.03-hit*.2-(run?.15:0)
    base.ry=(run?.075:.17)*cos(p-.7)+.34-.04*a.sway
    fan.rx=.082*sin(p-1.08)+a.tail*.015
    fan.ry=.18*cos(p-1.09)+.055
    flame.rx=.131*sin(p-1.64)
    flame.rz=.132*sin(2*p-1.42)
    flame.sy=1+.09*sin(p*3-.32)+a.charge*.37
  }
}

function foliage(spine:Bone,neck:Bone,evo:boolean){
  const tail=spine.joint(0,1.1,-11.83)
  tail.ball(flax,0,0,-1.6,2.68,2.51,2.46)
  const crown=neck.joint(0,0,0)
  for(const s of sides){
    tail.loft(mint,'z',[
      [0,.7,-1,.87,.87],[1.5*s,1.7,-4.24,1.83,1.46,lime],[3.25*s,4.95,-9.41,0,0]
    ],7,true)
    // Swept leaves overlap at the withers, then flare on Briar Bloom.
    for(let i=0;i<(evo?3:2);i++){
      const x=4.83*s,y=i*3-.65,z=2.92-2*i
      crown.loft(i===0?mint:lime,'x',[
        [s*2,y,4.14,1.26,1.69],[x,y+1,z,2.2,3.18],[7*s,y+2,z-2.52,1.55,3.12],
        [(9.62+i)*s,y+4.05,z-7.25,0,0]
      ],7,true)
      crown.tube(citron,[s*4.24,y+1,5.1],[s*8.01,y+3,z-3.1],.36,.11,5)
    }
    if(evo)blossom(crown,4.85*s,5.67,-2.33,1.49)
    spine.loft(lime,'z',[
      [1.42*s,3.86,5,1.74,2.06],[2.84*s,5.21,1.83,2.13,1.98],[3.98*s,7.8,-5.11,0,0]
    ],7,true)
  }
  tail.loft(lime,'z',[[0,1,0,1.28,1],[0,3.24,-3,2.37,1.35],[0,6.81,-7.25,0,0]],7,true)
  if(evo)blossom(spine,0,5.21,-.8,1.58)
  crown.gem('*gold',0,-1.92,7.63,2.66,3.54,1.74)
  crown.gem(evo?'+ff9235':'+37dc92',0,-1.92,8.38,1.84,2.76,1.37)
  crown.gem('shine',-.19,-1.26,9.52,.37,.71,.24)
  return ({phase:p,state,a}:Motion)=>{
    tail.rx=.24*sin(p-.43)+a.tail*.047+(state==='walk'?.21:0)
    tail.ry=.4*cos(p-1.1)
    crown.rx=.12*sin(p-.37)+a.charge*.2
    crown.sx=1+.24*a.charge
    crown.rz=.042*sin(p+.2)
  }
}

function woodland(r:Rig,evo:boolean,stag:boolean){
  const root=r.root
  const rest=stag?18.69:14.26
  const coat=stag?mint:copper
  root.sx=root.sy=root.sz=evo?1.1:1
  const spine=root.joint(0,rest,0)
  spine.loft(coat,'z',[
    [0,0,-13.6,1.56,1.66],[0,.04,-11.28,4.76,4.28],
    [0,.16,-8,5.32,5.44],[0,.48,-4.73,5.1,4.63],[0,.54,-1.7,4.26,4.13],
    [0,.38,3.54,5.36,5.06],[0,.23,7.88,5.93,6.45],[0,.76,11.67,4.28,4.92],
    [0,.98,13.21,1.02,1.37]
  ],12)
  spine.loft(stag?fir:russet,'z',[
    [0,-1.38,-9,2.1,1.74],[0,-2.16,-5.24,3.88,2.09],
    [0,-1.85,-1.31,4.13,2.23],[0,-2.38,4,4.56,2.83],[0,-2.54,8.52,4.1,2.66]
  ],10)
  const neck=spine.joint(0,1.07,8.19)
  ascend(r,stag?1:0,spine,neck)
  neck.loft(coat,'y',[
    [0,-5,1.41,3.68,3.04],[0,.86,1.24,5.95,5.35],[0,4.28,2.08,5.24,5.58],
    [0,7.91,3.5,4.36,4.76],[0,11.08,5.4,4.19,3.27]
  ],12)
  neck.loft(plume,'y',[
    [0,-7.07,3.83,.24,.31],[0,-3.18,4.73,3.72,2.3],[0,1.58,4.4,5.65,4.28],
    [0,4.85,5.68,5.18,3.55],[0,7.85,6.07,4.23,2.66]
  ],10)
  if(!stag){
    for(const s of sides){
      for(const i of [0,1]){
        neck.loft(plume,'y',[
          [(4.72-i)*s,-4.84+i*3.4,4.69,.13,.16],[3.58*s,-1+i*3.25,4.52,2.74,2.89],[3.34*s,3.28+i*3.25,3,1.79,1.36]
        ],7)
      }
      neck.loft(copper,'z',[
        [3.71*s,4.34,2,1.55,2.81],[4.92*s,4.91,-2,1.65,2.49],[5.87*s,7.27,-5.56,0,0]
      ],7)
      if(evo){
        neck.loft(russet,'x',[
          [3.4*s,1.04,3,1.43,2.05],[6.62*s,1.79,-.67,2.72,3.34,honey],
          [8.14*s,4.73,-3.03,1.72,1.72,citron],[9.24*s,8.61,-6.8,0,0]
        ],7)
        neck.gem(cyan,7.01*s,2.78,1.42,.84,1.62,.92)
      }
      spine.loft(honey,'z',[
        [1.32*s,4.59,1.85,1.13,.53],[2.28*s,4.37,-2.6,.76,.53],[3.86*s,3.16,-6.11,0,0]
      ],6)
    }
  }
  const face=visage(neck,stag,evo)
  const train=stag?foliage(spine,neck,evo):brush(r,spine,evo)
  const fore=sides.map(s=>limb(spine,stag,true,s))
  const hind=sides.map(s=>limb(spine,stag,false,s))
  return (m:Motion)=>{
    const {phase:p,state,a,hit}=m
    const run=state==='walk'
    const lift=run?(stag?-.14:-.44)-.93*cos(2*p-1.42):.29*sin(p)
    const pitch=run?(stag?.156:.124)*cos(p-.48):.028*sin(p-.2)
    spine.dy=lift+a.height+a.chest*.39+hit*1.63
    spine.rx=pitch-a.chest*.056-.17*hit
    spine.dz=a.push-hit*4
    spine.dx=a.sway
    spine.ry=.027*cos(p)+.044*a.sway
    spine.rz=.011*sin(p)+.132*hit
    neck.rx=(run?.28:stag?-.04:.03)+a.reach*.092+a.bow*.039-a.chest*.013-.21*hit+.037*sin(p-.13)
    neck.ry=.049*sin(p-.1)+.058*a.sway
    neck.dz=a.reach*.31
    neck.dy=a.chest*.14+.31*sin(p+.32)
    face(m)
    train(m)
    const height=rest+spine.dy-a.air
    for(const leg of fore)leg(m,height-sin(spine.rx)*7.95)
    for(const leg of hind)leg(m,height+sin(spine.rx)*8)
  }
}

export function cinder(r:Rig,evo:boolean){return woodland(r,evo,false)}
export function bramble(r:Rig,evo:boolean){return woodland(r,evo,true)}
