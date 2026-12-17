import {ascend} from './ascend'
import type {Bone, Motion, Rig, Ring, V} from './rig'
import {wingJoints} from '../flightArt'

const {sin,cos,max,abs,hypot}=Math
const cloud='69405b a46a57 d58d57 eeb769 ffdf8a fff6d2'
const snow='80576c c29481 eec290 ffe0ad fff4d7 fffff4'
const pearl='584a7a 977398 cfb5cc e8dcea fff6ec fffff9'
const ochre='482134 7b3735 be6333 ee9f42 ffd266 ffefac'
const brass='*gold'
const cobalt='191532 2a2260 383c94 3966c5 64bafb b7ecff'
const indigo='151333 2e1f58 463693 7552cf ab8dff cbbaff'
const ink='ink'
const sea='192256 163e77 0d83bb 07c7e1 7eeaff f5ffff'
const crystal='*'+sea
const sky='+'+sea
const goldLight='+'+ochre
const amber='+782e2a ae411e d64c19 ee7728 ffa83c ffee8d'
const sides=[-1,1]

// A curved flight feather. Cross-sections are taken perpendicular to the
// dominant span axis. Use the same curl on both sides of the vane so the
// patterned undersides become visible on an upstroke.
function plume(b:Bone,base:V,tip:V,width:number,c:string,band?:string,end?:string,arch=.8){
  const [x,y,z]=base,dx=tip[0]-x,dy=tip[1]-y,dz=tip[2]-z
  const side=abs(dx)>abs(dz)
  const span=width*hypot(dx,dz)/max(abs(dx),abs(dz))
  function ring(t:number,w:number,h:number,tone?:string):Ring{
    return [x+t*dx,y+t*dy+arch*4*t*(1-t),z+t*dz,side?h:w*span,side?w*span:h,tone]
  }
  const rings=[ring(0,.47,.44),ring(.37,1,.85),ring(.68,.87,.66,band)]
  if(band)rings.push(ring(.79,.71,.55,end??c))
  rings.push(ring(.93,.38,.32),ring(1,0,0))
  b.loft(c,side?'x':'z',rings,6)
}

// The two wings share a planform, with separate joints at the shoulder,
// carpus and alula. The wrist leads the primaries out of each downstroke.
function wing(body:Bone,s:number,aster:boolean,evo:boolean,travel:boolean){
  const arm=body.joint(s*(travel?6:4.7),2,travel?3:1.6)
  const wrist=arm.joint(10*s,1.9,1.6)
  const fan=wrist.joint(0,0,0)
  const mantle=aster?cobalt:cloud
  const cover=aster?indigo:snow
  const line=aster?sky:goldLight
  const gem=aster||evo?crystal:brass
  arm.loft(mantle,'x',[
    [-s,0,-1.7,2.4,4],[s*3,1,-1.7,2.5,5],[s*8,1.7,-.6,2,4.7],[s*11,1.8,.1,1.4,2.8],[s*13,1.6,1.6,0,0]
  ],8)
  for(let i=0;i<5;i++){
    // The short secondaries tuck behind the elbow on the recovery.
    const tip:V=[s*(2+i*2.7),-4.2+i*.34,-13-i*.3]
    plume(arm,[s*i*2.23,i*.26,-.5],tip,2.15,aster?indigo:cloud,aster?cobalt:ochre,aster?sea:snow,.4)
    plume(arm,[s*i*1.94,1+i*.36,.6],[tip[0],tip[1]+1.4,tip[2]+4],2,cover,undefined,undefined,1.8)
  }
  // Sickle-shaped primary fan, bar across each feather, then light tips.
  for(let i=0;i<7;i++){
    const u=13.7+.3*i-.335*i*i
    const base:V=[s*(1-i*.43),-.27*i,-i*.58]
    const tip:V=[s*u,.65-.76*i,.4-3.18*i+.043*i*i]
    const color=aster?(i<3?cobalt:indigo):ochre
    plume(fan,base,tip,2.13,color,aster?'35256d':'88392b',aster?sea:cloud,1.06)
    const cap:V=[tip[0]*.61,tip[1]*.67+.55,tip[2]*.61]
    plume(fan,[s*(.55-i*.46),.68-.24*i,-i*.59],cap,1.93,cover,undefined,undefined,1.25)
    if(i%2===0)fan.tube(line,[cap[0],cap[1]-.22,cap[2]],[tip[0]*.93,tip[1]+.48,tip[2]*.93],.31,.07,5)
  }
  // Leading edge and thumb plumes fold independently of the trailing fan.
  arm.tube(brass,[s,1.64,2],[9.9*s,2.5,3.54],.68,.64,7)
  arm.tube(aster?goldLight:snow,[s,2.2,1.8],[10*s,3.22,3.2],.58,.39,6)
  for(let i=0;i<3;i++){
    const x=1+i*3
    plume(arm,[x*s,2.8+.28*i,1.4],[s*(x+4.4),.47*i,-5],1.88,mantle)
  }
  wrist.loft(cover,'x',[
    [-s,.6,0,1.5,1.7],[s*2,.72,.24,1.51,2.25],[s*6,1.36,-.16,.93,1.86],[s*10,1.7,-.84,0,0]
  ],7)
  if(aster||evo||travel){
    wrist.gem(brass,0,.94,1,1.92,2.12,2.25)
    wrist.gem(gem,0,1.57,1.78,1.35,1.92,1.87)
    wrist.gem('shine',-.28,2.63,2.53,.39,.62,.49)
    plume(wrist,[s,.88,.86],[s*13.8,2.02,.42],.93,brass)
  }
  if(evo){
    plume(wrist,[s*1.8,1.5,1.1],[s*15.3,3.7,2.36],.94,aster?sky:goldLight)
    plume(wrist,[s*1.2,1.4,.2],[s*11.8,3.2,1.26],.84,aster?goldLight:sky)
  }
  if(travel){
    // Solve the outer wing's extension against the same physical wingtip
    // path used by the condensation trails in the travel camera.
    arm.sx=arm.sy=arm.sz=1.79
    return (m:Motion)=>{
      const q=m.phase
      const {flex,recover,reach}=wingJoints(q)
      const x=48*reach-6
      const y=-3-18*flex+4*cos(q-.3)
      arm.rz=s*((3-9*sin(q))*.05-.17)
      const wx=x-1.79*(10*cos(arm.rz)-1.9*s*sin(arm.rz))
      const wy=y-1.79*(10*s*sin(arm.rz)+1.9*cos(arm.rz))
      wrist.rz=s*(Math.atan2(wy,wx)-.045)-arm.rz
      wrist.ry=s*(.11+.28*recover)
      wrist.sx=hypot(wx,wy)/24.5
      fan.ry=-s*.12*recover
      fan.rx=.12*cos(q)
      const fold=m.travel?.fold??0
      // Sweep the elbows back before folding the primaries along the flank.
      arm.ry=s*fold*1.14
      arm.rz=arm.rz*(1-fold)+s*.26*fold
      arm.rx=-.18*fold
      wrist.ry+=s*.44*fold
      wrist.rz=wrist.rz*(1-fold)-s*.41*fold
      wrist.sx=wrist.sx*(1-.38*fold)
      fan.ry-=s*.29*fold
    }
  }
  return (m:Motion)=>{
    const {a,phase:q,hit,state}=m,move=state==='walk'
    const stroke=q+(aster?.65:0)
    const up=max(0,-cos(stroke))
    const fold=max(0,up-a.spread*.095+hit*.48)
    const force=m.skill===0&&!aster?1+s*.63:1
    const effort=a.wing*force
    const sweep=move?.62:.52
    const flap=m.state==='attack'?.24:.98
    arm.rz=s*(.29+flap*sweep*cos(stroke+.76)-effort*.037+.27*hit)
    arm.ry=s*((move?.21:.07)+.25*fold-.025*a.spread)
    arm.rx=-.38+.09*sin(stroke)-.17*fold
    wrist.rz=s*(-.23+flap*(.48*cos(stroke-.84)-.21*up)-.023*effort)
    wrist.ry=s*(.05+.43*fold-.035*a.spread)
    wrist.rx=.09*sin(stroke-.55)
    fan.rz=s*(.07*flap*cos(stroke-1.5)-.12*fold)
    fan.ry=s*(-.14+.09*fold)
    fan.rx=.18*cos(stroke-1)
  }
}

// Ocelli are inset through both faces of the tail, so even from below a
// sharp-edged gold ring and four-point star remain visible.
function ocellus(b:Bone,x:number,y:number,z:number,r:number){
  // A single carved medallion. Both faces share the outer rim.
  const row=(dy:number,width:number,color:string):Ring=>
    [x,y+dy,z,r*width,r*width*1.18,color]
  const pupil='24215b'
  b.loft(brass,'y',[
    row(-1.77,0,pupil), row(-1.7,.45,sky), row(-1.54,.66,cobalt),
    row(-1.27,.83,brass), row(0,1,brass), row(1.27,.83,cobalt),
    row(1.54,.66,sky), row(1.7,.45,pupil), row(1.77,0,pupil)
  ],8)
  b.gem('shine',x,y,z,r*.35,2.14,r*.81)
  b.gem('shine',x,y,z,r*.67,2.14,r*.38)
}

function train(body:Bone,evo:boolean){
  const f=body.joint(0,-.7,-6)
  const n=evo?3:2
  const feathers:{vane:Bone,k:number}[]=[]
  for(let i=-n;i<=n;i++){
    const vane=f.joint(i*.71,.4*abs(i),-.08*abs(i))
    const k=i/n
    const l=27-abs(k)*3+(evo?3:0)
    const w=evo?3.87:4.08
    // S-curved train. The deep purple shafts carry a trailing blue flare.
    vane.loft(indigo,'z',[
      [0,0,0,1.6,1.5],[0,-2,-l*.31,2.32,1.09],[0,-3.3,-l*.61,w*.92,.94],
      [0,-2.2,-l*.82,w,.86,cobalt],[0,-1,-l,w*1.13,.77,sea],[0,.8,-l-3,w*.68,.48],[0,2,-l-6,0,0]
    ],8)
    vane.tube(brass,[0,1,0],[0,-2.4,-l*.56],.65,.39,5)
    vane.tube(sky,[0,-2.4,-l*.56],[0,-.42,-l],.48,.21,5)
    for(const s of sides){
      vane.tube(sea,[s*.3,-2.68,-l*.61],[s*w*.86,-2.04,-l*.83],.42,.13,5)
      vane.tube('9667ee',[0,-2.04,-l*.43],[s*w*.85,-2.98,-l*.61],.41,.2,5)
    }
    const tip=vane.joint(0,-.35,-l)
    tip.rx=.09
    ocellus(tip,0,0,0,w*.96)
    feathers.push({vane,k})
  }
  return (m:Motion)=>{
    const {a,phase:q}=m
    const flying=m.state==='walk'
    const choir=m.state==='attack'&&m.skill===2
    const lift=choir?1:.22
    f.ry=.078*sin(q-1.24)+a.tail*.045
    f.rx=-(flying?.446:.475)+.064*cos(q-.37)+lift*.047*a.tail
    f.rz=-.059*cos(q)+.025*a.bank
    for(const {vane,k} of feathers){
      vane.ry=-k*((flying?.66:.91)+.032*a.tail+.048*sin(q-1.23))
      vane.rx=.18*k*k+.071*sin(q-1.5+k*1.3)+.04*abs(k)
      vane.rz=.13*k-.038*cos(q-.45)
    }
  }
}

function tail(body:Bone,evo:boolean,travel:boolean){
  const f=body.joint(0,-.46,travel?-8:-4)
  const count=travel?4:2
  for(let i=-count;i<=count;i++){
    const length=(travel?28:15)+(evo?3:0)-abs(i)*1.6
    const end:V=[i*(travel?3.48:4.03),abs(i)*.08,-length]
    plume(f,[i*.84,0,0],end,travel?3.1:2.85,abs(i)%2?cloud:snow,ochre,snow,.52)
    plume(f,[i*.72,1.4,0],[end[0]*.71,.76,end[2]*.68],2.08,cloud,evo&&abs(i)===count?sea:ochre)
  }
  return (m:Motion)=>{
    const {a,phase:q}=m
    f.rx=(travel?-.13:m.state==='walk'?-.32:-.58)+.14*sin(q-.92)+.045*a.tail
    f.ry=.11*cos(q-.46)+.049*a.bank
    f.rz=.085*sin(q+.6)
  }
}


function visage(head:Bone,aster:boolean,evo:boolean){
  const mask=aster?pearl:snow
  const mantle=aster?'373065':cloud
  const iris=aster||evo?sky:amber
  const blink:Bone[]=[]
  const tufts:Bone[]=[]
  // Skull and nape are one tapered sweep. Smaller tufts follow the rim
  // of the heart-shaped facial discs into a scalloped collar at the back.
  head.loft(mask,'y',[
    [0,-7,.6,0,0],[0,-5.7,.1,5,4.35],[0,-3.3,0,7.7,6.53],
    [0,.16,0,8.35,7.48],[0,2.7,-.1,7.68,6.92],[0,5,-.4,6,5.4],
    [0,6.6,-.6,3,2.77],[0,7,-.65,0,0]
  ],14)
  for(const s of sides){
    const cheek=head.joint(s*3.79,.05,5.37)
    cheek.ry=s*(aster?.64:.52)
    cheek.rx=-.04
    cheek.rz=s*.07
    if(!aster){
      cheek.ball(ochre,0,-.17,-.53,4.42,5.17,1.94)
      cheek.ball(snow,0,0,-.21,4.24,4.86,1.88)
    }else{
      cheek.loft(mantle,'x',[
        [-s*3.1,-.25,.4,0,0],[-s*1.1,0,.94,2.17,.92],[s,.46,1.1,2.5,1.2],
        [s*2.7,1.35,.76,1.41,.84],[s*5,3.54,-1,0,0]
      ],7)
    }
    const eye=cheek.joint(-.19*s,.33,1.52)
    blink.push(eye)
    if(aster){
      eye.sx=.93
      eye.rz=.09*s
    }
    eye.ball(ink,0,0,.1,2.79,2.91,1.07,10)
    eye.ball(iris,-.07*s,-.23,.47,2.37,2.39,.97,10)
    eye.ball(ink,-.22*s,.26,.88,1.64,1.8,.73,10)
    eye.ball('shine',-.76,.97,1.46,.76,.76,.39,7)
    eye.ball(aster||evo?'9affff':'fff0ac',.72,-.99,1.33,.35,.32,.19,6)
    // Swept brow ridge, highest towards the outer edge.
    cheek.loft(aster?brass:snow,'x',[
      [-s*4,2,1.7,0,0],[-s*1.45,2.88,2,.61,.53],[s*1.48,3.24,1.69,.99,.96],
      [s*3.2,3.6,.65,.71,.72],[s*5.2,5,-.95,0,0]
    ],7)
    for(let i=0;i<3;i++){
      const y=-.31-1.42*i
      head.loft(i===0?mask:cloud,'x',[
        [s*4,y-.91,1.15,1.47,2],[s*6.79,y-.53,1.06,1.17,2.71],
        [s*(9.41-i),y,-.13,.77,1.76],[s*(11-i),y+.77,-1.27,0,0]
      ],6)
      const x=(i+1)*1.6*s
      head.loft(i===0?cloud:mask,'y',[
        [x,2.98,-4.47,1.61,1.26],[x,.71,-6.12+i*.54,2.09,1.44],
        [x*1.1,-2.16,-6.27+i*.47,1.88,.97],[x*1.27,-6+i,-6.33+i*.58,0,0]
      ],6)
    }
    // Long plume ears are independent of the skull. The pale inner
    // stripe begins at the brow and sweeps back into the crown.
    const tip=head.joint(s*4.86,2.59,-.34)
    tufts.push(tip)
    const h=(aster?4.7:8)+(evo?1.64:0)
    const sweep=aster?-10:-3.41
    tip.loft(aster?indigo:ochre,'y',[
      [0,-2.2,0,3.11,4.51],[s*1.19,.95,.18,3.48,4.27],
      [s*3,h*.52,sweep*.4,2.15,3.19],[s*4.36,h*.77,sweep*.71,1.4,2.15],[s*6,h,sweep,0,0]
    ],8)
    tip.loft(aster?brass:snow,'y',[
      [-s*2,0,3.34,1.7,1.54],[s*.76,2,2.79,2.51,1.63],
      [s*3,h*.61,sweep*.43+1.79,1.54,1.24],[s*5.7,h*.97,sweep+.35,0,0]
    ],7)
    if(evo){
      tip.loft(aster?sky:snow,'x',[
        [0,0,0,1.27,3],[s*3,.82,-1.72,1.53,2.22],[s*7,3.8,sweep,0,0]
      ],6)
    }
    head.tube(brass,[.19*s,4.36,5.43],[s*4.57,5,3.97],.61,.39,6)
  }
  // Upper and lower mandibles share a dark cutting edge.
  const length=aster?12.42:10.45
  head.loft('a34829','z',[
    [0,-1.2,5,2.27,1.7],[0,-2.19,7.8,2.18,1.46],
    [0,-2.73,length-.99,1.22,1],[0,-3.61,length,0,0]
  ],7)
  head.loft(ochre,'z',[
    [0,-.76,5.91,2.18,2.01],[0,-1.15,8.33,1.98,1.84],
    [0,-1.98,length-.68,1.39,1.39],[0,-2.69,length,.86,.75],[0,-4.49,length+.17,0,0]
  ],7,true)
  head.tube(goldLight,[0,.36,7.94],[0,-1.33,length-.35],.45,.12,6)
  const r=evo?2.45:1.88
  head.gem(ochre,0,4.55,5.92,r+.51,r*1.4+.41,1.24)
  head.gem(brass,0,4.72,6.12,r+.31,r*1.48+.29,1.51)
  head.gem(aster||evo?crystal:goldLight,0,4.79,6.48,r*.86,r*1.26,1.64)
  head.gem('shine',-.44,5.61,7.48,.41,.69,.4)
  const crest=head.joint(0,5.66,-1.04)
  if(aster){
    for(const i of evo?[-1,0,1]:[0]){
      const x=i*3.45,y=8.1-abs(i)*2.34,z=-4.5+abs(i)
      crest.tube(brass,[0,0,0],[x,y,z],.81,.46,7)
      const eye=crest.joint(x,y,z)
      eye.rx=1.28
      eye.ry=.4*i
      ocellus(eye,0,0,0,i===0?2.29:1.69)
    }
  }
  return (m:Motion)=>{
    for(const eye of blink)eye.sy=1-.91*max(m.blink,m.hit)
    for(const [i,t] of tufts.entries())t.rx=-.1+.074*sin(m.phase+i*.42)-.31*m.hit-.12*m.a.charge
    crest.rx=-.056+.091*cos(m.phase)
    crest.rz=.14*sin(m.phase-1.12)
  }
}

function feet(body:Bone,s:number,aster:boolean,travel:boolean){
  const hock=body.joint(s*(travel?4.7:3.32),-4.42,travel?-6.34:-.6)
  hock.loft(aster?cobalt:cloud,'y',[
    [0,2.3,-.67,1.95,2.73],[0,-.88,0,2.47,2.76],
    [0,-3.56,.55,2.16,1.93],[0,-5,.93,.95,1.18]
  ],8)
  const foot=hock.joint(0,-4,1.15)
  foot.tube(ochre,[0,0,0],[0,-1.8,.61],1.29,.94,7)
  for(let i=-1;i<=1;i++){
    const toe:V=[i*1.56,-2.19,2.03+.63*(1-abs(i))]
    foot.tube(brass,[i*.44,-1.11,.26],toe,.75,.49,6)
    foot.tube('57303a',toe,[toe[0]*.91,-3.28,toe[2]+.16],.59,0,6)
  }
  return (m:Motion)=>{
    if(travel&&m.travel){
      const {extension,crouch,remaining}=m.travel
      const lift=1-extension
      const reach=remaining>0?Math.min(1,remaining*3)*extension:0
      hock.rx=.92*lift-.58*reach+.71*crouch+.1*lift*sin(m.phase+s*.4)
      foot.rx=.43*lift+.36*reach-1.18*crouch
      hock.dy=-extension*(1.9-1.6*crouch)
      return
    }
    const tucked=travel||m.state==='walk'
    hock.rx=(tucked?.97:.41)+.13*sin(m.phase+s*.39)-.176*m.a.kick
    foot.rx=(tucked?.36:.18)-.21*cos(m.phase+s*.67)-.14*m.a.kick
  }
}


function saddle(body:Bone,evo:boolean){
  body.ball(brass,0,6,0,9.37,3.54,8.35)
  body.ball(cobalt,0,6.53,0,9.01,3.58,7.88)
  body.ball('643435',0,8.07,0,6.66,2.52,6.71)
  for(const s of sides){
    body.tube('6b3029',[s*5,9,0],[s*9,2,0],.86,.93,6)
    body.gem(brass,s*8.46,5.67,0,1.4,2.61,2.06)
    body.gem(evo?sky:goldLight,s*9.01,5.61,0,1.19,2.06,1.53)
    body.tube(brass,[s*4,9,-3],[s*8.35,7.09,-2.16],.58,.44,6)
  }
}

function bird(r:Rig,evo:boolean,aster:boolean,travel:boolean,link?:(seat:Bone)=>void){
  const scale=evo&&!travel?1.13:1
  const root=r.root
  root.sx=root.sy=root.sz=scale
  const body=root.joint(0,travel?21:aster?23:21.5,0)
  const neck=body.joint(0,2.64,travel?7:2.99)
  const head=neck.joint(0,travel?6.31:aster?9:5.21,travel?9:aster?7.34:3.72)
  ascend(r,aster?8:3,body,head)
  if(aster){head.sx=.81;head.sy=head.sz=.89}
  if(travel)head.sx=head.sy=head.sz=1.09
  const face=visage(head,aster,evo)
  const fan=aster?train(body,evo):tail(body,evo,travel)
  const wings=sides.map(s=>wing(body,s,aster,evo,travel))
  const legs=sides.map(s=>feet(body,s,aster,travel))

  const coat=aster?cobalt:cloud
  const collar=aster?pearl:snow
  const back=travel?17:10
  const front=travel?12:8.51
  body.loft(coat,'z',[
    [0,-1,-back,0,0],[0,-1.7,-back*.65,5.23,5.62],[0,-.7,-back*.22,7.39,7.97],
    [0,.16,front*.37,7.44,8.18],[0,.54,front*.84,4.62,5.77],[0,2,front,0,0]
  ],12)
  neck.loft(aster?indigo:cloud,'y',[
    [0,-6,0,3.31,4],[0,-2.29,1,6.34,6.65],[0,1.46,2.8,5.61,5.37],
    [0,5,travel?6:4,4.24,4.38,collar],[0,aster?10:7.55,travel?8:aster?7:4,4.28,5.67]
  ],10)
  for(const s of sides){
    // Scalloped breast plates around the gorget.
    for(let i=0;i<3;i++){
      const x=1.61*s*(i+1),y=1.22*i
      neck.loft(aster?cobalt:snow,'y',[
        [x,y+.56,6-i*.91,1.74,2.31],[x,y-2.77,6.23-i*.63,2.21,1.93],
        [x*.71,y-4.81,5.89-i*.59,1.41,1.35],[x*.36,y-7.85,5.22-i*.47,0,0]
      ],7)
      neck.tube(brass,[x*.8,y-4.1,7.44-i*.61],[x*.29,y-5.73,6.56-i*.56],.46,.17,6)
    }
    for(let i=0;i<3;i++){
      const x=(i+.35)*1.84*s
      plume(body,[x,6.78-i*.54,1.52],[x*1.41,1.14,-back-.67+i*.71],2.08,aster?indigo:snow,aster?sea:ochre)
    }
  }
  if(aster||evo){
    neck.gem(brass,0,-3.3,7.45,3.49,4.42,1.58)
    neck.gem(crystal,0,-3.23,8,2.69,3.39,1.72)
    neck.gem('shine',-.44,-2.58,9.19,.47,.86,.54)
  }
  if(travel){
    // A trained Gale has kingfisher plumage and a lacquered courier saddle.
    // Tint only the bird, before the seat rig receives its keeper and gear.
    const jade='13254a 174866 117582 16a49d 5be4c0 d7fff4'
    const marine='101b3c 122c5a 195384 277eb2 69bde4 bcffff'
    r.colors=r.colors.map(c=>c===cloud?jade:c===ochre?marine:c===snow?pearl:
      c==='88392b'?indigo:c===goldLight?sky:c)
    for(const s of sides){
      for(let i=0;i<3;i++){
        plume(head,[s*(3+i),4-i,-1],[s*(6+i*3),10-i*3,-12+i*2],1.89,marine,jade,brass)
      }
      head.tube(brass,[s*.3,4.7,5.51],[s*7,4.4,1],.68,.64,6)
      neck.tube('6c383b',[s*5,2,2],[s*2,-4.5,6.91],.89,1.03,7)
      neck.gem(brass,s*4.41,-1.7,6.68,1.63,2.52,1.13)
      body.loft('6c383b','y',[[s*6,7,-5,2.1,3.8,brass],[s*7,5,-5,2.43,4.09,'6c383b'],
        [s*7,1,-5,2.49,4.07],[s*7,0,-5,1.61,3.33]],8,true)
      body.gem(brass,s*9.23,3.81,-5,1.44,2.4,1.81)
    }
    head.gem(brass,0,5.22,5.39,2.26,3.2,1.33)
    head.gem(sky,0,5.2,6.16,1.34,2.3,.97)
    saddle(body,evo)
    link?.(body.joint(0,9,0))
  }
  return (m:Motion)=>{
    const {phase:q,a,hit,state}=m
    const moving=state==='walk'
    const bob=sin(q-(aster?1.27:.66))*(travel?.41:state==='attack'?.66:1.75)
    const lean=travel?.021:moving?.18:.051
    body.dy=bob+a.height-1.42*hit
    body.dz=a.push-3.8*hit
    body.dx=a.sway+sin(q-.38)*(travel?0:.67)
    body.rx=lean+.045*cos(q-.41)+a.bow*.031-.13*hit
    body.rz=sin(q-.72)*(moving?.1:travel?.016:.044)+a.bank*.043+.19*hit
    if(travel&&m.travel){
      const {extension,crouch,pitch}=m.travel
      body.dy=bob*(1-extension)-extension*7.6-2.25*crouch
      body.rx=body.rx*(1-extension)+pitch
      body.rz*=1-extension
      body.dz+=crouch*1.65
    }
    neck.rx=(moving?.17:.032)+a.bow*.041
    neck.dy=-bob*.39
    head.ry=(.059*sin(q+.38)-.038*a.bank)*(moving?.51:1)
    head.rx=-.31-body.rx-neck.rx+.038*cos(q-.23)+.087*a.bow+.29*hit
    head.rz=-body.rz*.72+.028*sin(q)
    face(m)
    fan(m)
    for(const beat of wings)beat(m)
    for(const step of legs)step(m)
  }
}

export const gale=(r:Rig,evo:boolean)=>bird(r,evo,false,false)
export const aster=(r:Rig,evo:boolean)=>bird(r,evo,true,false)
export const mount=(r:Rig,evo:boolean,link?:(seat:Bone)=>void)=>bird(r,evo,false,true,link)
