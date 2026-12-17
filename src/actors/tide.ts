import {ascend} from './ascend'
import type {Rig, Bone, Motion, V} from './rig'

const {sin,cos,PI,max}=Math
const sides=[-1,1]
const deep='111633 182456 1e3e7e 2d62ab 5598dc 94d4ff'
const wave='18194b 214690 2277be 35aedb 67e6ec d6fffa'
const crest='161e47 195791 099ec2 42dfec 98fff5 eafffc'
const pearl='3f5179 809dc0 b2d6e8 d3f2f3 f3fffb fffff0'
const frost='*1d2051 244c85 3a95bd 6de5ef cffff6 f5ffff'

// A blade has a dark leading spine, a narrow line of reflected light,
// and a much wider, lighter membrane trailing to its tip.
function blade(b:Bone,side:number,y:number,z:number,length:number,lift:number,
               sweep:number,width:number,material:string){
  const pt=(t:number):V=>[side*length*t,y+lift*t,z+sweep*t]
  const [x1,y1,z1]=pt(.33),[x2,y2,z2]=pt(.72),[x3,y3,z3]=pt(1)
  b.loft(material,'x',[[0,y,z,width*.55,1],[x1,y1-.45,z1,width,1.3],
    [x2,y2-.45,z2,width*.57,.72,crest],[x3,y3,z3,0,0]],8)
  const base:V=[0,y+.1,z+.7],mid:V=[x1,y1+width*.62,z1+.82]
  b.tube(deep,base,mid,.68,.76,6)
  b.tube(deep,mid,[x3,y3,z3],.8,.12,6)
  b.tube(frost,[x1,y1+width*.68,z1+1.24],[x3,y3,z3+.06],.38,.05,5)
}

function face(b:Bone,evo:boolean) {
  // Upper skull, curved brow, long nasal bridge and articulated lower jaw.
  b.loft(wave,'z',[[0,0,-7,0,0],[0,.2,-4.5,6.1,5],[0,.1,-1,8.05,6.7],
    [0,0,2.4,7.8,6.35],[0,.15,4.7,6.6,5.25],[0,.05,6.2,4.4,3.8],
    [0,-.8,7.3,3.85,2.5],[0,-1.2,9.3,3.6,1.8],[0,-1.5,10.45,2.75,1.25],
    [0,-1.6,10.95,0,0]],14)
  b.loft(pearl,'z',[[0,-2,-4.7,0,0],[0,-2.5,-1,7.6,3.8],[0,-2.8,2,7.5,3.35],
    [0,-3.15,4.5,6.2,2.45],[0,-3,6,4.85,1.3],[0,-2.9,7.4,2.6,.6]],12)
  b.loft('ink','z',[[0,-2.7,4.8,4.85,.45],[0,-2.85,7.8,3.9,.45],[0,-2.5,10.25,2.8,.28],[0,-2.25,10.7,0,0]],10)
  const jaw=b.joint(0,-2.9,3.05)
  jaw.loft(pearl,'z',[[0,-1.2,0,6.7,1.9],[0,-1,2.5,5.3,1.5],[0,-.92,4.75,3.95,1.2],
    [0,-.52,6.7,3.4,.95],[0,-.04,7.58,2,.52],[0,.03,7.72,0,0]],10)
  jaw.loft('92354f','z',[[0,0,1.5,4.4,.36],[0,.05,4.7,3.6,.36],[0,.2,6.8,2.6,.2]],8)
  const crown=evo?'*gold':frost
  b.gem(deep,0,4.38,4.95,2,2.85,1.48)
  b.gem(crown,0,4.52,5.32,1.55,2.5,1.4)
  b.gem('+a8ffff',0,4.9,6.36,.62,1,.48)
  // Recurved crest. The two higher outer vanes unfurl on evolution.
  b.loft(crest,'y',[[0,4,.1,2,3.6],[0,7,-.85,1.65,2.62],[0,10,-3,1.02,1.8,deep],[0,12,-7,0,0]],8)
  b.tube(frost,[0,6,2.55],[0,10.65,-2.2],.56,.2,6)
  const gills=sides.map(s=>{
    if(evo){
      b.loft(frost,'y',[[3.48*s,4,-.9,1.7,2.6],[4.12*s,7.4,-2,1.24,2.07],
        [4.5*s,10,-4,.71,1.47],[4.55*s,12.25,-8.6,0,0]],8)
    }
    const fan=b.joint(6*s,.5,-2.8)
    for(let i=2;i>=0;i--){
      blade(fan,s,.8-i*1.35,0,11.3-i*1.44+(evo?1.7:0),7.7-i*4.85,-6.8+i*1.35,2.2-i*.23,i===1?deep:wave)
    }
    b.tube(deep,[s*2.35,2.65,5.5],[s*7.7,3.4,.3],.62,.94,7)
    b.tube(crest,[s*2.68,3.14,5.4],[s*7.95,3.85,.24],.6,.65,7)
    b.tube(crest,[s*7.8,3.75,.31],[s*11.8,5.3,-4.5],.71,.12,6)
    b.ball(deep,s*1.94,.18,9.05,.51,.26,.56,8)
    b.tube(crest,[s*.85,.6,9.6],[s*1.18,2.1,6.94],.32,.56,6)
    // Set the eyes on tangents of the cranium so that the distant
    // eye is hidden by the bridge and brow as the head turns.
    const eye=b.joint(s*5.26,.62,4.98)
    eye.ry=s*.735;eye.rx=-.24;eye.rz=s*.18
    eye.ball('ink',0,0,.03,2.18,2.16,.94,12)
    eye.ball(evo?'+ff8424':'+16d5f9',-.09*s,-.41,.4,1.62,1.61,.71,10)
    eye.ball('10142d',-.23*s,.16,.64,1.22,1.54,.67,10)
    eye.ball('shine',-.67*s,.9,1.12,.6,.62,.32,8)
    eye.ball(evo?'+fff687':'+b7fffb',.68*s,-.92,1.05,.32,.31,.2,6)
    b.gem('+b4fffb',s*7.44,-1.4,2.3,.63,.64,.92)
    b.gem('+78f5ff',s*7.59,-1.67,.67,.55,.44,.47)
    return {fan,eye,s}
  })
  return (m:Motion)=>{
    jaw.rx=.42*m.a.jaw+.085*m.hit
    for(const {fan,s,eye} of gills){
      fan.rz=s*(.084*sin(m.phase+.43*s)+.21*m.a.charge-.13*m.hit)
      fan.ry=s*(.09*cos(m.phase-.35*s)+.08*m.a.jaw)
      eye.sy=max(.1,1-m.blink-.84*m.hit)
    }
  }
}

function flipper(b:Bone,s:number,evo:boolean){
  const fin=b.joint(s*4.25,-.98,3.95)
  // Separate leading edge and trailing sculls describe a continuous
  // silhouette with a split, articulated tip.
  fin.loft(deep,'x',[[0,0,0,1.6,2.7],[s*3,-1.45,-1,1.58,3.52],
    [s*7,-2.95,-3.05,1.3,4.93],[s*11,-3.2,-4.6,.7,5.2],
    [s*15.25,-2.8,-8,0,0]],10)
  fin.loft(wave,'x',[[s*1,.1,.4,1.37,2.4],[s*4,-.95,-.43,1.35,3.1],
    [s*8,-2.11,-2.25,.78,3.28],[s*11,-2.48,-4.48,.44,3.1],
    [s*15,-2.8,-7.9,0,0]],8)
  fin.tube(frost,[s*2,-.5,2.61],[s*10.8,-2.96,.28],.47,.37,6)
  fin.tube(frost,[s*10.8,-2.96,.28],[s*15,-2.73,-7.76],.44,.08,6)
  fin.tube(crest,[s*5.2,-1.14,-1],[s*12.6,-2.47,-5.9],.46,.13,6)
  fin.gem(deep,s*9.95,-1.88,-1.66,1.75,.81,1.61)
  fin.gem(evo?'*gold':frost,s*9.95,-1.37,-1.66,1.19,.67,1.12)
  fin.tube(deep,[s*5.2,-1.38,-2.4],[s*11.88,-2.31,-8.8],.58,.2,6)
  if(evo){
    fin.loft(crest,'x',[[s*5,-2,-4,1.3,2],[s*7,-3,-8,1,2.7],[s*10,-3,-13.6,0,0]],8)
  }
  return fin
}

function dorsal(b:Bone,y:number,z:number,size:number){
  b.loft(deep,'y',[[0,y-1,z,1.35,3.7],[0,y+1,z-.68,1.02,3.4,crest],
    [0,y+size*.7,z-2.25,.77,2.1],[0,y+size,z-5.8,0,0]],8)
}

export function ripple(r:Rig,evo:boolean) {
  const size=evo?1.13:1
  const body=r.root.joint(0,19,3)
  r.root.sx=r.root.sy=r.root.sz=size
  body.loft(wave,'z',[[0,-1.65,-13,1.3,1.8],[0,-1.5,-9,4.31,4.02],
    [0,-1.2,-5.75,5.21,5.3],[0,-.16,.8,6.35,6.05],[0,.02,5.73,6.95,7.12],
    [0,.5,9.35,5.3,5.53],[0,1.18,11.12,2.87,3.6]],12)
  body.loft(pearl,'z',[[0,-3.93,-10,1.74,1.35],[0,-4.26,-5,3.65,2.7],
    [0,-3.45,4.5,5.82,3.93],[0,-2.13,8.75,5.28,4.19],[0,-.7,11.2,3.26,3.84],[0,0,12.2,0,0]],12)
  const neck=body.joint(0,1.12,6.1)
  neck.loft(wave,'y',[[0,-3,1,5.37,5.1],[0,.45,1.45,6.16,5.62],
    [0,4.3,2.2,5.6,4.82],[0,9,4.28,5.53,4.65]],12)
  neck.loft(pearl,'y',[[0,-5,3.6,3.75,2.1],[0,-2.58,4.6,5.01,2.42],
    [0,2,5.1,4.41,2.46],[0,6.7,6.1,4.62,2.4]],10)
  neck.gem(deep,0,-.55,7.24,2.65,3.8,1.23)
  neck.gem(evo?'*gold':crest,0,-.58,7.57,2.06,3.1,1.18)
  neck.gem(evo?'+fff0a4':'+b5fff8',0,.23,8.42,.84,1.41,.52)
  const head=neck.joint(0,8.47,5.15)
  ascend(r,2,body,head)
  const animateFace=face(head,evo)
  const shoulders=sides.map(s=>flipper(body,s,evo))
  for(const s of sides){
    body.tube(deep,[s*2.7,5.98,2.8],[s*1.68,4.52,-3.6],.52,.34,6)
    body.tube(frost,[s*2.26,5.26,-1],[s*3.1,3.8,-4.19],.62,.12,6)
  }
  dorsal(body,5.05,.46,5.6)
  dorsal(body,3.6,-6.02,4.7)
  const loins=body.joint(0,-1.5,-8.5)
  loins.loft(wave,'z',[[0,.03,3,3.65,3.88],[0,0,0,4.68,4.33],
    [0,0,-4,4.2,3.87],[0,.61,-8,3.17,3.2],[0,1,-10,1.3,1.4]],12)
  dorsal(loins,3.25,-4.12,3.58)
  const keel=loins.joint(0,.65,-7.7)
  keel.loft(wave,'z',[[0,-.3,2.8,2.2,2.42],[0,0,.04,3.35,3.3],
    [0,1,-3.2,2.86,2.84],[0,2.74,-7.3,1.83,1.98],[0,3.25,-8.72,.88,.84]],10)
  const fluke=keel.joint(0,2.83,-7.22)
  fluke.ball(deep,0,0,-.43,2.32,2.22,2.8,10)
  for(const s of sides){
    loins.loft(deep,'x',[[s*2,-1.5,-1,1.42,2.9],[s*5,-2.31,-3,1.12,3.41,crest],[s*8,-2.2,-9.6,0,0]],8)
    for(let k=0;k<3;k++){
      body.gem('+89fffa',s*(5.87-.54*k),.36+k*.32,-1.4-2.33*k,.63,1.13-.17*k,1.18-.13*k)
      loins.ball('+5adbe7',s*(4.46-.31*k),.2+.22*k,-.8-2.09*k,.46,.74-.12*k,.97-.13*k,6)
    }
    for(let i=evo?2:1;i>=0;i--){
      blade(fluke,s,0,-.43,10.2-i*2.28,7.62-i*3.56,-8.52-i*1.67,2.55-i*.3,i===1?deep:wave)
    }
  }
  fluke.gem(evo?'*gold':frost,0,1.76,-1,1.74,1.28,2.3)
  return (m:Motion)=>{
    const {phase:t,a,state,hit}=m
    const swim=state==='walk',flow=swim?1.5:1
    // Travelling lateral wave from chest to fluke, with a much smaller
    // counter-rotation at the skull to steady the gaze during a stride.
    body.dy=sin(t)*1.44+a.height+hit*1.6
    body.dz=a.push-hit*3.2
    body.dx=a.sway+sin(t-.16)*.76*flow
    body.rx=-.073*cos(t)-a.chest*.055-.08*hit
    body.ry=.116*flow*sin(t+.87)+a.sway*.046
    body.rz=.064*flow*sin(t)+a.bank*.043+.2*hit
    neck.rx=(swim?.15:.04)+.072*sin(t+.42)+a.reach*.061
    neck.dy=a.chest*.33+.33*sin(t+.7)
    neck.dz=.28*a.reach
    head.rx=-.215-neck.rx*.74+.05*cos(t+.25)+.071*a.bow+.12*hit
    head.ry=-body.ry*.59+.067*sin(t-.76)
    head.rz=-body.rz*.48+.035*sin(t+.36)
    animateFace(m)
    loins.ry=.227*flow*sin(t-.71)+a.tail*.05
    loins.rx=.118*cos(t-.6)
    keel.ry=.304*flow*sin(t-2)+a.tail*.074
    keel.rx=.121*cos(t-2.14)+a.tail*.018
    fluke.ry=.362*flow*sin(t-3.1)+a.tail*.044
    fluke.rx=.174*cos(t-3.4)-.052
    fluke.rz=.21*sin(t-2.6)-a.bank*.052
    for(let i=0;i<2;i++){
      const s=sides[i],arm=shoulders[i]
      arm.rz=s*(.28*flow*sin(t-.6+s*.31)-.07+.05*a.fore)
      arm.ry=s*(.12*cos(t+.58)+.16*Number(swim)-a.kick*.062)
      arm.rx=.17*cos(t-.26)+a.fore*.04
    }
  }
}

const carapace='531837 962533 cb4127 f67829 ffb048 ffec9b'
const vermilion='4e1932 862038 af2535 ef503a ff8859 ffca85'
const shellBlue='172052 185789 039aae 15b8bc 60e5d6 c5fff4'

// The shell has two coiled, inset chambers and a crown of staghorn coral.
// Keep the whorls on the surface, even where the outer wall curves inward.
function nautilus(b:Bone,evo:boolean) {
  b.loft(shellBlue,'x',[[-9.65,0,0,.1,.1],[-9.28,0,0,4.2,4.2],[-8.26,0,0,7.83,7.83,deep],
    [-6.4,0,0,9.74,9.74,wave],[-3.4,0,0,10.64,10.64],[-1.42,0,0,10.97,10.97,deep],
    [1.42,0,0,10.97,10.97],[3.4,0,0,10.64,10.64,wave],[6.4,0,0,9.74,9.74,deep],
    [8.26,0,0,7.83,7.83],[9.28,0,0,4.2,4.2],[9.65,0,0,.1,.1]],24)
  for(const s of sides){
    const curve=(u:number):V=>{
      const a=u*PI*3.48-.45,r=.38+8.81*u
      const x=r<4.2?9.72-.085*r:r<7.83?9.35-.28*(r-4.2):8.32-.97*(r-7.83)
      return [x*s,r*sin(a),r*cos(a)]
    }
    const n=28
    let prev=curve(0)
    for(let i=1;i<=n;i++){
      const p=curve(i/n),w=.53+i*.018
      b.tube(deep,prev,p,w,w,5)
      const offset=s*(w-.08)
      b.tube('+46dfe5',[prev[0]+offset,prev[1],prev[2]],[p[0]+offset,p[1],p[2]],.33,.33,5)
      if(i>10&&i%3===0)b.ball('ivory',p[0]+s*w,p[1],p[2],.46,.56,.52,5)
      prev=p
    }
    b.ball('+e6ffff',s*10.15,0,0,.81,.91,.91,6)
    for(let i=0;i<4;i++){
      const k=i*.23-.75,w=1-.09*i
      b.ball('ivory',s*7.72,8.94*sin(k),8.94*cos(k),w*1.14,w,w,6)
    }
    // Twin fluted nacre bands beside the crown and over the shoulder.
    for(let i=0;i<5;i++){
      const a=i*.26+.4
      b.ball(i===4?'ivory':crest,s*4.96,9.96*sin(a),9.96*cos(a),1.31,1.06,1.08,6)
    }
    // Rear shell detail stays visible as the side whorl disappears.
    for(let j=0;j<4;j++){
      const a=-.77+.38*j
      b.gem(j%2?frost:crest,3.98*s,10.21*sin(a),-10.21*cos(a),1.85,1.66,1.2)
    }
    b.gem(crest,s*4.63,9.72,2.1,2.9,3.5,2.1)
    b.gem(wave,s*6.92,8.3,1.83,2,2.86,1.8)
    const base:V=[s*3.93,8.42,-.8],fork:V=[s*5.26,13.07,-1.4]
    const first:V=[s*4.52,16.3,-1.5],tip:V=[s*5.2,18.53+s,-2.62]
    const right:V=[s*8.46,14.48,-.4],end:V=[s*8.86,17.26,.2]
    b.tube(vermilion,base,fork,1.91,1.53,7)
    b.tube(vermilion,fork,first,1.53,1.2,7)
    b.tube(vermilion,first,tip,1.21,.86,6)
    b.tube(vermilion,fork,right,1.28,1.08,6)
    b.tube(vermilion,right,end,1.06,.83,6)
    b.ball('ivory',...tip,.91,.94,.87,6)
    b.ball('ivory',...end,.81,.93,.8,6)
    if(evo){
      b.tube(vermilion,base,[s*4.72,12.12,4.42],1.5,1.15,7)
      b.tube(vermilion,[s*4.72,12.12,4.42],[s*3.91,15,5.16],1.2,.68,6)
      b.tube(vermilion,right,[s*11.83,16.87,.1],1.2,.71,6)
      b.gem('+83ffeb',s*11.83,16.87,.1,.97,1.14,.94)
      b.tube(vermilion,[s*3,5,-8.25],[s*5.67,8.02,-10.51],1.5,1.28,7)
      b.tube(vermilion,[s*5.67,8.02,-10.51],[s*6.52,12.64,-11.52],1.32,.81,6)
      b.tube(vermilion,[s*5.67,8.02,-10.51],[s*9.47,10.13,-9.6],1.17,.77,6)
    }
  }
  b.gem(deep,0,5.34,9.38,3.58,4.35,2.21)
  b.gem(evo?'*gold':frost,0,5.81,10.05,2.8,3.41,2.22)
  b.gem('+bffff9',0,6.52,11.38,1.46,1.23,1.37)
  b.gem(deep,0,0,-10.62,3.68,5.04,1.33)
  b.gem(evo?'*gold':frost,0,0,-11.47,2.84,4.27,1.55)
  b.gem('+bffff9',0,.52,-12.52,1.3,1.91,.73)
}

// All connectors run down the local Y axis. Map their endpoints to the
// animated pivots, allowing the two parts of the shell to telescope.
function connect(b:Bone,x:number,y:number,z:number){
  b.ry=Math.atan2(x,z)
  b.rx=-Math.atan2(Math.hypot(x,z),-y)
  b.sy=Math.hypot(x,y,z)/8
}

function leg(body:Bone,s:number,index:number){
  const upper=body.joint(s*5,0,index*5.45)
  const lower=body.joint(s*5,0,index*5.45)
  upper.loft(carapace,'y',[[0,0,0,1.5,1.55],[0,-3.9,0,1.91,2.18],
    [0,-6.8,0,1.55,1.84,vermilion],[0,-8,0,1.25,1.25]],7)
  upper.ball(vermilion,0,-8,0,1.89,1.88,1.86,7)
  lower.loft(carapace,'y',[[0,0,0,1.49,1.54],[0,-1.9,0,1.82,1.8],
    [0,-5,0,1.34,1.3,vermilion],[0,-6.4,0,.88,.84,deep],[0,-8,.43,0,0]],8)
  return (m:Motion)=>{
    const cycle=(m.time+(index===0?.5:0)+(s<0?.5:0))%1
    const t=max(0,cycle*2-1)
    const stride=m.state==='walk'
    const step=!stride?0:cycle<.5?6.75-cycle*27:-6.75*cos(t*PI)
    const lift=stride?sin(t*PI)*3.95:0
    // Keep alternating tripods in contact as the thorax rocks above them.
    const x=(10.4-1.6*Math.abs(index))*s-body.dx
    const y=lift-9.76-body.dy
    const z=step+index*2.35
    const kx=x*.85+s*(2.2+lift*.28),ky=lift*.67-.42*body.dy-.35,kz=z*.49
    connect(upper,kx,ky,kz)
    lower.dx=kx;lower.dy=ky;lower.dz=kz
    connect(lower,x-kx,y-ky,z-kz)
  }
}

function claw(body:Bone,s:number,evo:boolean){
  const fore=body.joint(s*6,.3,4.76)
  fore.loft(vermilion,'y',[[0,0,0,2.45,2.21],[0,-2.25,0,2.76,2.64,carapace],
    [0,-5.27,0,2.44,2.33],[0,-8,0,1.88,1.83]],8)
  const palm=body.joint(s*6,.3,4.76)
  const size=s===1?1.06:.86
  palm.sx=palm.sy=palm.sz=size
  palm.loft(carapace,'z',[[0,.2,-3.42,0,0],[0,.1,-1.44,3.85,3.8],
    [0,0,1.96,5.06,5.25],[0,-.55,4.73,4.48,4.22],
    [s*.45,-1.97,6.45,3.82,2.35],[s*.08,-2.25,8.32,2.61,1.68,vermilion],
    [-s*1.62,-.51,11.56,0,0]],10)
  palm.tube('ivory',[0,-2.42,7.86],[0,.53,8.77],1.06,.23,5)
  palm.gem(vermilion,4.74*s,.11,1.93,1.03,2.87,2.56)
  palm.gem(evo?'+54e7eb':'ivory',5.49*s,.16,1.95,.74,1.91,1.73)
  palm.gem(vermilion,2.22*s,3.26,.1,1.53,2.78,1.46)
  const hook=palm.joint(0,2.47,3.49)
  hook.loft(carapace,'z',[[0,-.25,-2.45,2.84,2.63],[0,.26,.14,4.02,2.72],
    [s*.17,1.12,4.17,3.24,2.04],[-s*.03,.96,6.33,2.26,1.78,vermilion],
    [-s*1.63,-1.31,9.06,0,0]],10)
  hook.tube('ivory',[0,.54,4.86],[0,-1.82,5.23],1,.22,6)
  hook.tube('ivory',[s*1.73,2.48,1.2],[s*1.61,2.72,4.83],.51,.21,5)
  return (m:Motion)=>{
    const {phase:t,a}=m
    const power=m.skill===0&&s<0?.22:1
    const x=s*(7.04-a.guard*.92+a.spread*.46+sin(t+.6*s)*.56)
    const y=-.12+sin(t+s)*.67+a.raise*power+m.hit*1.36
    const z=4.33+cos(t+s)*.65+a.punch*power
    connect(fore,x,y,z)
    palm.dx=x;palm.dy=y;palm.dz=z
    palm.ry=s*(.49-.094*a.guard+.086*sin(t+.38*s))
    palm.rx=-.08-.04*a.raise*power+.1*cos(t+s)
    palm.rz=s*(-.23+.065*sin(t+.7*s)-a.guard*.03)
    hook.rx=-.147-.109*sin(t+s*.71)-a.jaw*.46*power
  }
}

export function reefling(r:Rig,evo:boolean){
  r.root.sx=r.root.sy=r.root.sz=evo?1.14:1
  const body=r.root.joint(0,9.76,0)
  body.loft(carapace,'z',[[0,.6,-9,2,2],[0,.2,-6.85,6.42,3.92],[0,.28,-1.2,8.18,4.85],
    [0,.24,5.76,8.76,5.24],[0,.55,9.73,6.42,4.04],[0,.42,11.4,2.63,2.76]],12)
  for(let i=0;i<3;i++){
    body.ball(i===1?'ivory':'flame',0,-2.69+i*1.21,8.75+i*.84,4.97-i*.49,1.33,2.22,8)
  }
  const shell=body.joint(0,10.54,-7.21)
  ascend(r,7,body,shell)
  shell.sx=shell.sy=shell.sz=evo?1.1:1
  nautilus(shell,evo)
  const legs=sides.flatMap(s=>[-1,0,1].map(i=>leg(body,s,i)))
  const hands=sides.map(s=>claw(body,s,evo))
  const stalks=sides.map(s=>{
    const stalk=body.joint(s*3.33,2.97,7.92)
    stalk.tube(vermilion,[0,0,0],[0,4.73,1.66],1.32,1.05,8)
    stalk.ball(carapace,0,4.36,1.32,2.92,2.94,2.58,10)
    const eye=stalk.joint(0,4.88,2.04)
    eye.rx=-.22
    eye.ball('ink',0,0,.42,2.51,2.49,2.24,10)
    eye.ball('+23569d',0,-.94,.72,2.13,1.62,1.94,8)
    eye.ball('ink',-.2*s,.06,1.44,1.75,1.89,1.46,8)
    eye.ball('shine',-.77*s,1.01,2.43,.72,.72,.62,8)
    eye.ball('+9affef',.84*s,-.94,2.42,.37,.31,.35,6)
    body.tube('ink',[0,.52,11.39],[s*1.68,1.17,11.12],.32,.26,6)
    body.gem('ivory',s*4.46,1.34,10.25,.78,.62,.65)
    return {s,stalk,eye}
  })
  return (m:Motion)=>{
    const {phase:t,a,hit}=m,walk=m.state==='walk'
    body.dy=(walk?-.09-.96*cos(2*t):.39*sin(t))+a.height+hit*1.52
    body.dz=a.push-hit*2.56
    body.dx=(walk?1.13:.41)*sin(t)+a.sway*.7
    shell.ry=.064*sin(t-.76)+a.sway*.047
    shell.rx=.041*cos(t)+.093*a.bow-.23*hit
    shell.rz=.06*sin(t-.28)+hit*.16
    shell.dy=.41*sin(t-.82)+a.spread*.47
    for(const animate of legs)animate(m)
    for(const animate of hands)animate(m)
    for(const {s,stalk,eye} of stalks){
      stalk.rx=.12*cos(t+.43*s)+.45*hit+.075*a.bow
      stalk.rz=-s*(.116+.09*sin(t-.58*s)+.125*a.charge)
      eye.sy=max(.12,1-.93*m.blink-.77*hit)
      eye.ry=.12*sin(t-.56)+s*.07
    }
  }
}
