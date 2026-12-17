import {ascend} from './ascend'
import type {Bone, Motion, Rig} from './rig'

const {sin,cos,PI,max,min,atan2,acos,hypot}=Math
const sides=[-1,1]
const lapis='19142f 202355 1d3874 2262a1 3caadc 97f5ff'
const glacier='*142b5f 165698 098ccd 18d6eb 8fffea fffff9'
const arctic='+8cfaff'

// A complete step, measured in ground distance. Zero vertical velocity at
// both ends of the swing and constant backwards velocity while planted.
function step(t:number,stance:number,distance:number,lift:number){
  t-=Math.floor(t)
  const span=stance*distance*.5
  if(t<stance)return [span-t*distance,0]
  const u=(t-stance)/(1-stance)
  return [span*(u*u*(6-4*u)-1)-distance*(1-stance)*u*(1-u)*(1-2*u),lift*sin(u*PI)**2]
}

// Two equal links pointing down at rest. The last joint keeps the sole
// level while the body leans into the stride. Allow modest tendon stretch.
function plant(upper:Bone,lower:Bone,paw:Bone,length:number,y:number,z:number,bend:number){
  const reach=hypot(y,z)
  const tilt=atan2(-z,y),fold=acos(min(1,reach/(length*2)))*bend
  upper.rx=tilt-fold
  lower.rx=2*fold
  const stretch=max(1,reach/(length*2))
  upper.sy=stretch
  lower.sy=1
  paw.rx=-tilt-fold
  paw.sy=1/stretch
}

const basalt='141627 222339 333552 505374 787e97 c2c4cd'
const slate='1b1b31 302f46 4e5068 696f88 9fa7ba dce3e4'
const strata='21233f 353556 575b7d 838c9c b6c1cb f2f0d7'

// Irregular two-stage beveled blocks. The exposed lip stays light even
// on the lower planes of the fists and the stacked plates on the back.
function slab(b:Bone,x:number,y:number,z:number,w:number,h:number,d:number,c=slate){
  b.loft(c,'y',[
    [x,y-h,z,w*.57,d*.64,basalt],
    [x,y-.45*h,z,w*.95,d*.92],
    [x,y+.39*h,z+.03*d,w,d,strata],
    [x+.13*w,y+.88*h,z,w*.75,d*.84],
    [x+.12*w,y+h,z-.13*d,w*.32,d*.42]
  ],7,true)
}

function quartz(b:Bone,x:number,y:number,z:number,dx:number,h:number,dz:number,w:number){
  b.loft(glacier,'y',[
    [x,y,z,w*.74,w*.75],
    [x+dx*.61,y+h*.63,z+dz*.61,w,w*.88],
    [x+dx,y+h,z+dz,0,0]
  ],5,true)
  b.tube(arctic,[x+w*.85,y+h*.22,z+w*.2],[x+w+dx*.61,y+h*.63,z+dz*.61],.15,.27,4)
}

export function crag(r:Rig,evo:boolean){
  const root=r.root,E=+evo
  root.sx=root.sy=root.sz=1+.14*E
  const chest=root.joint(0,16,0), head=chest.joint(0,8,4)
  ascend(r,5,chest,head)
  slab(chest,0,-5,0,8,5.7,6,basalt)
  slab(chest,0,-1,-1,12,5,7.8,basalt)
  slab(chest,0,3,-.4,13.3,5.5,8)
  // Suspended keystone and the inlaid split in the breastplate.
  chest.gem('ink',0,1.3,7,5.5,5.5,2.4)
  const core=chest.joint(0,1.3,8.35)
  core.gem(glacier,0,0,0,4.4,4.5,1.9)
  core.gem(arctic,0,.4,1.25,1.8,2.6,.92)
  slab(chest,0,3,-5,9,7,5.25)
  chest.gem(basalt,0,3,-10,5.3,6,2)
  chest.gem(glacier,0,3,-11,2.7,4.3,1.8)
  chest.gem(arctic,0,3.7,-12.52,1.14,2.64,.72)
  if(evo)quartz(chest,0,7,-6,.2,13,-4,3.8)
  // The face is carved into the visor. Its recessed slit and beveled
  // eyebrows continue around the temples to keep a readable profile.
  head.loft(basalt,'y',[
    [0,-5.1,1,4.6,4],[0,-3.6,.7,7,5.5],[0,.3,.2,7.9,6.6],
    [0,3.7,0,7.25,5.8,slate],[0,5.7,-1,5,4],[0,6.1,-1,3,2]
  ],8,true)
  slab(head,0,-3.4,4.4,5.3,2,2.4)
  const arms=sides.map(s=>{
    head.loft('ink','x',[
      [0,-.8,6.3,.8,.55],[s*3,.1,5.8,2.45,1.15],
      [s*6,1,3.65,2.4,1.45],[s*7.5,1.3,1.55,1.65,.9]
    ],6,true)
    const eye=head.joint(s*3,.25,6.25)
    eye.loft(arctic,'x',[
      [-s*2.35,-.84,.85,.25,.3],[-s*.4,-.49,.62,1.18,.54],
      [s*1.6,.28,-.48,1.38,.8],[s*3.1,1.3,-1.62,.16,.4]
    ],5,true)
    eye.gem('shine',0,-.35,.96,1.04,.89,.45)
    head.loft(slate,'x',[
      [0,1.8,6.15,1.85,1.57],[s*3,3,5.7,1.73,2.11],
      [s*6.7,3.9,3.05,1.2,1.65],[s*7.5,3.3,0,.57,.45]
    ],6,true)
    head.tube(basalt,[s*1.68,5.85,-2.8],[s*3.27,5.77,.68],.22,.44,5)
    head.tube(basalt,[s*3.27,5.77,.68],[s*5.97,4.69,.55],.45,.21,5)
    head.tube(strata,[s*2.16,4.37,5.32],[s*5.71,4.85,3.62],.32,.08,5)
    head.gem(slate,s*5.7,-2.05,3.5,1.67,2.8,1.88)
    quartz(chest,s*3.8,6,-6,s*(3+E),10+s-E,-3,3.3)
    chest.tube(glacier,[s*2.6,.3,7.5],[s*9,3.1,4.5],.55,.29,5)
    chest.tube(basalt,[s*2.6,-1.3,7.4],[s*9,1.9,4.1],1.24,.6,5,true)
    const shoulder=chest.joint(s*11.7,3.6,-.5)
    slab(shoulder,0,0,0,6.5,5.7,6.7)
    shoulder.tube(basalt,[s*1.6,.89,6.04],[s*3.48,-.41,5.29],.63,.43,5)
    shoulder.tube(basalt,[s*3.48,-.41,5.29],[s*4.86,.19,4.21],.48,.21,5)
    shoulder.gem(glacier,s*1.3,1.15,6.23,.83,1.48,.81)
    quartz(shoulder,s*.4,2,-1,s*4,9+E*3,-2,3.35)
    quartz(shoulder,s*3.2,-.55,2,s*4.3,6.55,1,2.6)
    if(evo)quartz(shoulder,-s*2.5,2,2,s*.6,9,1,2.3)
    const arm=shoulder.joint(0,-1,.3),elbow=arm.joint(0,-7.4,0)
    arm.tube(basalt,[0,0,0],[0,-8,0],4.6,3.5,7,true)
    arm.tube(basalt,[0,-5,0],[0,-11,0],3.24,2.93,7,true)
    arm.tube(glacier,[0,-5.3,0],[0,-6,0],4.14,4.15,7,true)
    slab(elbow,0,-1,0,4.1,3.9,4,basalt)
    const fist=elbow.joint(0,-4,0)
    slab(fist,0,0,0,6+E,6,5.8+E)
    for(let i=-1;i<=1;i++)slab(fist,i*2.68,-3.3,2.34,1.86,2.94,2.65,basalt)
    slab(fist,-s*3.9,-1.95,2.67,2,2.5,1.95)
    fist.gem(glacier,s*(5.2+E),.36,0,1.38,3,2.48)
    if(evo){
      fist.gem(glacier,0,.65,6,2.95,3.64,1.55)
      fist.gem(arctic,0,.85,7.23,1.02,1.74,.81)
    }
    fist.gem(arctic,s*(6.37+E),.48,.04,.45,1.54,1.22)
    fist.tube(basalt,[-s*3.6,-.54,-4.41],[s*.57,-2.12,-5.86-E*.64],.38,.54,5)
    fist.tube(basalt,[s*.57,-2.12,-5.86-E*.64],[s*4.51,.22,-3.85],.54,.33,5)
    fist.tube(glacier,[s*.19,-1.72,-5.88-E*.64],[s*2.28,-.83,-5.32-E*.57],.31,.16,5)
    const thigh=root.joint(s*5,10,0),shin=thigh.joint(0,-5,0),foot=shin.joint(0,-5,0)
    slab(thigh,0,-2.6,0,4.13,4.4,3.89,basalt)
    slab(shin,0,-1,0,4.2,3,4)
    slab(foot,0,0,1.4,5,2.67,6)
    for(let i=-1;i<=1;i++)slab(foot,i*2.6,-.71,5.38,1.66,1.66,2.07,basalt)
    return {s,eye,arm,elbow,fist,thigh,shin,foot,shoulder}
  })
  return (m:Motion)=>{
    const {phase:t,a,hit,skill}=m,walking=m.state==='walk'
    const sway=walking?sin(t):0,bob=walking?.82-1.08*cos(2*t-.7):.47*sin(t)
    const stepHeight=bob+a.height*.49
    root.dx=a.sway+1.35*sway
    root.dz=a.push-hit*2
    chest.dy=stepHeight
    chest.rx=.085+(walking?.08:0)+a.bow*.11-.24*hit
    chest.ry=.17*sway+(skill===0?a.punch*.017:0)
    chest.rz=.07*sway+.11*hit
    head.ry=-chest.ry*.74+.09*cos(t-.26)
    head.rx=-.16+.065*sin(t-.4)+.04*a.bow
    head.dy=.48*cos(t-.4)
    core.sx=core.sy=core.sz=.95+.05*sin(t)+a.charge*.31
    for(const {s,eye,arm,elbow,fist,thigh,shin,foot,shoulder} of arms){
      eye.sy=1-.92*m.blink
      const [reach,lift]=walking?step(t/(2*PI)+(s===1?.5:0),.43,36,3.7):[s*.69,0]
      thigh.dy=stepHeight
      thigh.dx=-1.35*sway/root.sx
      plant(thigh,shin,foot,5,7.28+stepHeight-lift,reach,1)
      const lead=skill===0&&s===1
      const swing=walking?-s*.76*cos(t-.1):.125*sin(t-.2+s*.44)
      shoulder.ry=-s*(skill===0?.002*a.punch:a.guard*.089+.036*a.punch)
      shoulder.dy=max(0,-a.height*.55)+1.08*hit+.88*a.charge
      arm.dy=skill===0?max(0,sin(.5*t))*.55*(m.state==='attack'?1:0)+a.charge*.69:0
      shoulder.rx=s*.045*sin(t)
      arm.rz=s*(.22+.12*cos(t-.32)+.03*a.guard+.22*hit)
      arm.rx=.31+swing-a.raise*(lead?.025:skill===1?.095:.065)-a.punch*(lead?-.015:skill===1?.196:.053)
      elbow.rx=-.69-.12*sin(t-.2)-a.guard*.042+(lead?0:.027*a.punch)
      elbow.dy=skill===0&&!lead?-a.charge*3.36:0
      fist.rx=.19+.13*sin(t+s*.3)-a.charge*.24
      fist.sx=fist.sy=fist.sz=1+a.charge*(lead?.025:.13)
    }
  }
}

const night='1c0c39 36135e 501b85 64279f 8134b7 a355df'
const umbra='1d0b32 241141 2c1455 42186f 5a278e 73439f'
const scale='371454 59258e 8441c8 b05cf1 cf90ff eed2ff'
const orchid='600f55 982579 d43a9f f95ac8 ffa4db fffbe1'
const lilac='532c77 955aaf c785e6 e1abff f2d0ff fff6ff'
const nova='+ff83cc'

// Inset stone, iris and crescent of reflected sky. The entire eye is
// parented to the brow so a blink closes the catchlight as well.
function eye(b:Bone,s:number,x:number,y:number,z:number,iris:string){
  const lid=b.joint(x*s,y,z)
  lid.ry=.57*s
  lid.rz=-.145*s
  lid.ball('ink',0,0,0,2.14,2.64,.94,12)
  lid.ball(iris,-.13*s,-.2,.23,1.87,2.29,1.04)
  lid.ball('ink',-.32*s,.14,.53,1.41,1.81,1.03)
  lid.ball('shine',-.35-.21*s,.94,1.365,.66,.72,.28,8)
  lid.ball('shine',.63,-.718,1.26,.31,.33,.32,6)
  return lid
}

// Moon moth. Front and back of the wings share one set of veins,
// eyespots and stardust. A second hinge drives the swallowtail streamers.
function mantle(b:Bone,s:number,evo:boolean){
  const fore=b.joint(s*2,.52,-1.7)
  const lower=b.joint(s*2,-.54,-2.05)
  const ribbon=lower.joint(s*12.7,-10.7,.04)
  const E=+evo
  // Scalloped upper lobes. The dark raised costa defines the leading edge.
  fore.loft(night,'x',[
    [0,0,0,1.54,.8],[5*s,2.36,0,4,.65,scale],[12*s,5.51,0,7.16,.68],
    [17*s,6.83,0,8.07,.58],[19.9*s,7.88,0,7.9,.45],
    [22.1*s,10.64,0,6.45,.29],[24.6*s,19.1,0,0,0]
  ],10)
  fore.loft(night,'x',[
    [0,.5,0,1.52,.9],[8*s,8.05,0,1.29,.94],[16*s,13.55,0,1,.95],
    [21*s,16,0,1.18,.71],[s*(24.6+E*3),19.1+E*3,0,0,0]
  ],7)
  for(let i=0;i<3;i++){
    const y=1+i*3.39
    fore.loft(scale,'x',[
      [16*s,4+y*.4,0,2.3,.52],[20*s,y+1.6,0,2.44,.55,night],
      [(22.65+i*.22)*s,y+1.4,0,1.69,.42],[s*(24-i*.26),y+3.57,0,0,0]
    ],7)
    fore.ball(i===1?'shine':nova,21.88*s,y+.85,0,.62,.65,.79,6)
  }
  lower.loft(night,'x',[
    [0,0,0,2,.55],[4*s,-2,0,4,.67,scale],[9*s,-4.96,0,6,.86],
    [14*s,-6.14,0,7.33,.75],[18*s,-4.43,0,5.5,.36],
    [20.7*s,-2.82,0,4,.26],[22*s,-1,0,.5,.18]
  ],10)
  lower.loft(night,'x',[
    [0,0,0,.35,.32],[7*s,-7.35,0,1.02,.58],[13.2*s,-12.1,0,1.18,.59],
    [15.8*s,-11.1,0,1.22,.61],[20.7*s,-6,0,.95,.48],[22*s,-.6,0,0,0]
  ],7)
  ribbon.loft(scale,'y',[
    [0,2,0,3.55,.57],[.5*s,-2,0,2.5,.67],[1.7*s,-5,-.4,1.31,.82,night],
    [1*s,-7.3,-1,1.15,.62],[5*s,-9-E*.36,-3.6,0,0]
  ],7)
  // Reinforce the slim tips where an oblique sweep can otherwise leave
  // a subpixel gap in the trailing edge at grazing angles.
  ribbon.tube(night,[s,-7,-1],[4.92*s,-9-E*.36,-3.56],.55,.29,7)
  lower.tube(night,[20*s,-3,0],[22*s,-.6,0],.72,.34,7)
  fore.tube(night,[21*s,16,0],[s*(24.6+E*3),19.1+E*3,0],.75,.34,7)
  // Concentric discs let the crescent read at face-on and grazing angles
  // alike. The carved-out dark side gets a four-point glint.
  const star=fore.joint(s*15.3,8.35,0)
  fore.ball(umbra,14.18*s,7.44,0,6.2,6.45,1.03,14)
  fore.ball('+'+orchid,14.18*s,7.44,0,5.27,5.32,1.24,14)
  fore.ball(umbra,15.2*s,8.37,0,4.27,4.57,1.62,14)
  for(const z of sides){
    fore.tube(lilac,[s*1.6,1.67,.66*z],[s*13.9,12.17,.7*z],.58,.22,5)
    fore.tube(orchid,[s*2,.17,.63*z],[s*19,-.17,.32*z],.45,.15,5)
    fore.tube(lilac,[s*2,1.25,z*.74],[s*9,4.25,z*.79],.33,.17,5)
    lower.tube(lilac,[s*1.4,-.79,z*.63],[s*17,-8.1,z*.52],.53,.27,5)
    lower.tube(orchid,[s*2,-1,z*.57],[s*18,-3.76,z*.56],.65,.18,5)
    lower.tube(orchid,[s*2,-1,z*.53],[s*12,-10.5,z*.48],.42,.24,5)
    ribbon.tube(nova,[s*.3,0,.61*z],[s*1.75,-5,.74*z-.35],.35,.17,5)
    star.gem(arctic,0,0,z*1.63,.81,2.57+E,.36)
    star.gem(evo?'shine':arctic,0,0,z*1.63,1.8+E,.54,.35)
    fore.ball('shine',17*s,10,z*1.3,.47,.49,.28,6)
    if(evo){
      fore.tube(nova,[20*s,16.3,z*.55],[27*s,21.7,0],.49,.12,6)
      lower.gem(orchid,18*s,-7.5,z*.43,1.52,2.47,.69)
    }
  }
  lower.gem(evo?nova:arctic,12.3*s,-7.58,0,1.38,2.53,1.54)
  lower.gem('shine',12.3*s,-7.02,0,.54,1.01,1.75)
  for(let i=0;i<4;i++)lower.ball(i===1?nova:'shine',(17.6+i)*s,-5+i*1.45,0,.37,.38,.77,6)
  return {fore,lower,ribbon,star}
}

export function gloam(r:Rig,evo:boolean){
  const body=r.root, E=+evo
  body.sx=body.sy=body.sz=1+.135*E
  body.ball(night,0,0,0,3.72,5,3.87)
  body.ball(lilac,0,1.55,0,5.4,3.72,4.74)
  body.gem(evo?glacier:orchid,0,-1.23,3.92,2.32,3.26,1.38)
  const abdomen=body.joint(0,-2.5,0)
  abdomen.loft(night,'y',[
    [0,0,0,3.2,3.33],[0,-3,-1,2.84,2.83,scale],[0,-5,-2,2.45,2.55],
    [0,-7,-3,1.74,2.13,scale],[0,-9,-4.2,1.13,1.62],[0,-12,-6.1,0,0]
  ],10)
  const head=body.joint(0,6.41,2.95)
  ascend(r,4,body,head)
  head.sx=head.sy=head.sz=1.09
  head.ball(scale,0,0,0,5.97,5.12,5.33,14)
  head.ball(umbra,0,-.8,2.65,5.65,3.86,3.44,14)
  head.gem(evo?glacier:orchid,0,2.7,4.38,1.29+E*.64,2.3,.74)
  head.gem(evo?glacier:orchid,0,.25,-5.22,1.92,2.69,.88)
  const wings=sides.map(s=>{
    const antenna=head.joint(s*2.7,3.52,-.64)
    antenna.loft(scale,'y',[
      [0,0,0,1.08,1.02],[s*1.65,4.45,0,.89,.73,lilac],
      [s*4.92,7.7,.46,.74,.66],[s*6.79,8.14,.91,.38,.4]
    ],7)
    antenna.ball(orchid,s*6.87,8.19,.9,1.62,1.41,1.52)
    antenna.ball('shine',s*6.87-.42,8.93,1.8,.51,.51,.44,6)
    const lid=eye(head,s,2.77,-.54,5.08,evo?'+40d0e7':nova)
    body.tube(lilac,[s*1.61,.3,1.67],[s*7.75,3.8,.8],2.08,0)
    body.tube('+fff4fe',[s*1.25,1.33,3.77],[s*6.96,2.38,1.61],1.26,0)
    body.tube(lilac,[s*1,-.38,1.68],[s*6.9,.36,1.62],2.25,0)
    body.tube(lilac,[s,-.5,-1.37],[s*5,-1.58,-4],1.61,0)
    return {s,antenna,lid,...mantle(body,s,evo)}
  })
  return (m:Motion)=>{
    const {phase:t,a,hit}=m,travel=m.state==='walk',attack=m.state==='attack'
    const lift=cos(t-.75),bank=sin(t-.45),flap=sin(t+cos(t)*.18)
    body.dx=a.sway+bank*.49
    body.dy=26.6+E*3.4+lift*1.42+a.height+2*hit+.42*Math.abs(a.bank)
    body.dz=a.push-hit*4
    body.rx=-.18+(travel?.31:0)+.07*sin(t)+a.bow*.08-hit*.33
    body.ry=.05*sin(t-.76)+a.bank*.095
    body.rz=.1*bank+a.bank*.041+.18*hit
    head.rx=-body.rx*.61-.21+lift*.09
    head.ry=-body.ry*.67
    head.dy=.29*sin(t)
    abdomen.rx=.57+.28*sin(t-.87)-a.tail*.107+(travel?.32:0)
    for(const {fore,lower,ribbon,star,antenna,lid,s} of wings){
      lid.sy=1-.91*m.blink
      antenna.rz=s*(.11*cos(t+s*.4)+hit*.25+a.charge*.12)
      antenna.rx=.14*bank-.2
      const fold=attack?.44:.64
      fore.ry=s*(.37+(travel?.13:0)+fold*flap-a.spread*.079+a.wing*.059+hit*.38)
      fore.rz=s*(.086*lift+.34*hit-a.wing*.025)
      lower.ry=s*(.53+(travel?.16:0)+fold*sin(t-.49)-a.spread*.069+a.wing*.06)
      lower.rz=s*(.075*sin(t-.48)+a.wing*.019)
      ribbon.rx=.39+.33*sin(t-.87)+(travel?.44:0)+a.tail*.12
      ribbon.rz=s*(.23*sin(t-.34+s*.27)+a.charge*.31)
      star.sx=star.sy=1+.18*sin(t)+a.charge*.6
    }
  }
}

const saffron='6a2638 b84a2a e6801b ffa722 ffda54 fff8b5'
const sunlit='972f33 c45027 f29a20 ffc432 ffe46a fff9b0'
const silk='89453c c5734a f4ba7f ffdca6 fff1c0 fffff2'
const apricot='742433 9f442f c86233 ef9961 ffc889 fffbd7'
const indigo='151333 1b1b42 202756 303780 3554a5 638bfa'

function ears(head:Bone,s:number,evo:boolean){
  const ear=head.joint(3.54*s,3.54,-1.59)
  // Hollow ochre auricle with a split navy rim and a notched, swept tip.
  ear.loft(saffron,'y',[
    [0,0,0,1.67,1.16],[.41*s,4,-.79,2.63,1.55],[s,8,-1.32,3.22,1.54],
    [1.71*s,10.64,-1.8,2.91,1.34,indigo],[2.67*s,14.55,-2.61,1.95,.99,indigo],
    [3.99*s,17+(evo?2:0),-4.4,0,0]
  ])
  ear.loft(apricot,'y',[
    [0,1,.75,.19,.28],[s*.64,5,.36,1.51,.64],[s*1.1,8,.09,1.86,.55],
    [s*1.47,10,-.27,1.38,.55],[s*2.39,12.7,-1.12,0,0]
  ],8)
  ear.tube(silk,[s*1.15,3,.59],[s*2.61,8.52,-.1],.41,.14,6)
  ear.tube(indigo,[-s*.16,12,-2],[s*.35,9.43,-1.86],1.22,0,6)
  ear.tube(glacier,[-s*.51,11.42,-.8],[s*2.69,10.36,-.59],.52,.23,5)
  ear.tube(glacier,[s*2.81,10.3,-.56],[s*1.95,12.51,-.98],.24,.47,5)
  ear.tube(glacier,[s*3.92,12.77,-2.76],[s*.67,10.45,-2.95],.26,.53,5)
  if(evo){
    ear.tube(sunlit,[2.1*s,6,-1.4],[5.3*s,10.47,-2.8],1.27,0)
    ear.tube(indigo,[-.5*s,9.47,-2.27],[-1.21*s,15.51,-3.18],1.28,0)
  }
  return ear
}

function pads(upper:Bone,s:number,hind:boolean,evo:boolean){
  const len=hind?5.8:6.14
  const lower=upper.joint(0,-len,0)
  const paw=lower.joint(0,-len,0)
  if(hind){
    upper.loft(saffron,'y',[
      [0,4,.34,1.91,2.4],[0,2,.61,3.68,4.48],[0,-1,.42,4.37,5.51],
      [0,-4,.71,3.58,4.22],[0,-6,0,2.54,2.73,apricot],[0,-7.84,.22,.52,.71]
    ],12)
    // A lightning-shaped stripe wraps over the drum muscle.
    upper.loft('ink','z',[
      [s*3.78,-2.56,-2.34,.17,.33],[s*4.56,-1.17,.72,.56,1.04],[s*3.39,.17,3.65,0,0]
    ],6)
    upper.loft('ink','z',[
      [s*4.68,-.82,-1,.55,1.17],[s*4.64,-2.07,.17,.58,1.18],[s*3.97,-3.63,2.49,0,0]
    ],6)
    upper.tube(arctic,[s*5.13,-1.28,.04],[s*3.97,-.44,2.61],.25,.25,5)
    lower.loft(apricot,'y',[
      [0,1,0,2.15,2.31],[0,-1,-.38,1.95,2.04,silk],[0,-4.8,-.4,1.31,1.82],[0,-6,0,1.27,1.47]
    ],8)
    if(evo)upper.tube(glacier,[s*3,1,-1.32],[s*3.34,1.81,-6.14],.99,0)
  }else{
    upper.loft(silk,'y',[
      [0,2,0,1.85,2.11,saffron],[0,-1,0,2.4,2.65,silk],[0,-3,.41,1.83,2.03],[0,-6.8,0,1.77,1.58]
    ],8)
    lower.loft(silk,'y',[
      [0,1.28,.29,1.58,1.61],[0,-2.3,.44,1.29,1.43],[0,-4.46,.17,1.58,1.61,evo?indigo:saffron],
      [0,-5.5,.1,1.61,1.58],[0,-6.54,0,1.26,1.37]
    ],8)
  }
  paw.ball(silk,0,0,hind?1.31:.87,1.97,1.56,hind?3.47:2.33)
  for(const toe of [-1,0,1])paw.ball('ivory',toe*1.03,-.31,(hind?3.76:2.61)-toe*toe*.3,.81,1.06,1.06,6)
  return {s,hind,upper,lower,paw,len}
}

export function sparkfoot(r:Rig,evo:boolean){
  const root=r.root,E=+evo
  root.sx=root.sy=root.sz=1+.113*E
  const spine=root.joint(0,10.7,0)
  spine.loft(saffron,'z',[
    [0,-1.07,-10.9,.7,1],[0,-1.23,-9.6,4.16,4.61],[0,-1,-5.61,5.68,6.52],
    [0,-.72,.1,4.63,5.67],[0,1.19,4.89,5,6.13],[0,2.08,8.92,3.44,4],[0,2.21,10,.63,1]
  ],12)
  spine.ball(silk,0,-1.24,2.43,4.58,4.86,5.63)
  spine.loft(silk,'y',[
    [0,-.55,5.25,4,3.72],[0,2.5,6.72,5.51,5.57],[0,6.1,7.23,5.12,4.94],
    [0,9.8,7.5,3.72,3.37]
  ])
  spine.tube('ivory',[0,4.38,9.71],[0,-.89,11.32],2.65,0)
  const tail=spine.joint(0,-.4,-9.82)
  tail.loft(silk,'z',[
    [0,0,1,2.51,2.34],[0,1,-2,3.7,3.88],[0,1.74,-4.4,3.42,3.3,'ivory'],
    [0,2.73,-6.32,2.33,2.16],[0,5.22,-8.13,0,0]
  ])
  const head=spine.joint(0,10.23,7.59)
  ascend(r,6,spine,head)
  head.loft(saffron,'y',[
    [0,-5.8,1.37,2.35,3.77,silk],[0,-4.61,.71,6,5.81,silk],[0,-1.94,.13,7.74,7.23],
    [0,1.63,.02,7.48,6.84],[0,4.81,-.14,5.83,5.36,sunlit],
    [0,6.42,-.33,3.54,3.59],[0,6.91,-.56,.74,.97]
  ],16)
  head.ball(silk,0,-2.61,5.85,4.56,2.72,3.72,12)
  head.loft('672939','y',[
    [0,-.77,9.11,1.14,.65],[0,-1.22,9.52,1.34,.72],[0,-2.25,9.61,.15,.29]
  ],8)
  head.ball('ivory',-.47,-.96,9.93,.36,.19,.19,6)
  head.tube('672939',[0,-2.19,9.66],[0,-2.82,9.63],.21,.13,5)
  head.loft(sunlit,'z',[
    [0,3.38,6.18,1.82,.9],[0,5.47,3.76,3.17,1.7],
    [.15,6.71,.89,2.49,1.47],[-.83,9.29,-3.77,0,0]
  ],9)
  const crest=head.joint(0,4.21,5.74)
  crest.gem(glacier,0,0,0,1.42+E*.33,2.17+E*.63,1.12)
  const face=sides.map(s=>{
    head.tube('672939',[0,-2.71,9.56],[s*1.61,-2.94,9.09],.19,.13,5)
    head.tube(silk,[s*4,-1.92,1.1],[s*10.67,-1.85,-1.68],2.61,0)
    head.tube(silk,[s*4.14,-2.84,.85],[s*9.39,-5.24,-2.42],2.38,0)
    head.tube(sunlit,[s*2.72,.51,-4],[s*4.72,-4.17,-6.42],2.08,0)
    head.tube(silk,[s*3.17,2.86,6.02],[s*6.37,3.62,3.09],.61,0)
    head.ball(silk,s*4.58,-.34,4.12,2.87,3.16,1.91)
    const lid=eye(head,s,4.39,.41,5.67,'+'+lapis)
    lid.ry=.724*s
    lid.sx=1.13
    const ear=ears(head,s,evo)
    spine.tube('ivory',[s*3.17,4.14,7.24],[s*7.61,1.26,6.1],2.52,0)
    spine.tube(silk,[s*3.44,4.08,6.59],[s*6.41,4.33,1.41],2.27,0)
    tail.tube(evo?glacier:'ivory',[s*1.51,1.44,-3.43],[s*3.17,1.16,-7.46],1.65,0)
    if(evo){
      head.tube(indigo,[.55*s,3.43,5.57],[s*5.96,6.84,1.25],1.28,.27)
      head.tube(glacier,[s*2.66,5.18,4.29],[s*5.63,6.92,1.38],.74,0)
      spine.tube(glacier,[s*3.23,4.81,4.48],[s*6.95,4.3,-1.11],1.71,0)
      spine.tube(indigo,[s*2.92,5.47,4],[s*6.24,6.36,-2.74],1.93,0)
    }
    return {s,lid,ear}
  })
  const legs=sides.flatMap(s=>[false,true].map(hind=>
    pads(root.joint(s*(hind?4.26:3.18),hind?9.46:12,hind?-5.62:5.25),s,hind,evo)
  ))
  return (m:Motion)=>{
    const {phase:t,a,hit,skill}=m,walking=m.state==='walk'
    const gather=walking?cos(t-1.47):0,flight=max(0,-gather)
    const bounce=walking?flight*4-gather*1.6:.39*sin(t)
    const lift=bounce+a.height-hit*.47
    const lean=walking?.27*sin(t-1.47):0
    root.dx=a.sway
    root.dz=a.push-hit*3
    spine.rx=lean-a.chest*.072+hit*.3
    spine.dy=lift+a.chest*.45
    spine.sz=1+flight*.16
    head.rx=-.13-spine.rx*.68+.041*sin(t-.76)+a.bow*.093
    head.ry=.095*sin(t-.64)+hit*.14
    head.dy=(walking?-.24*bounce:.41*cos(t-.65))-a.bow*.42
    head.dz=a.reach*.67
    tail.rx=.19*sin(t-.83)+a.tail*.057
    tail.ry=.29*cos(t-.41)
    crest.sx=crest.sy=crest.sz=1+a.charge*.44
    for(const {ear,s,lid} of face){
      ear.rx=-(walking?.56:.19)-flight*.28-a.tail*.05+.154*cos(t+.99*s)+.21*hit
      ear.ry=s*(.21+.079*sin(t-.43))
      ear.rz=s*(-.245-.096*cos(t-.71*s)+.14*a.charge)
      lid.sy=1-.92*m.blink
    }
    for(const {s,hind,upper,lower,paw,len} of legs){
      // The leading forefoot touches first, then the hind pair pass underneath.
      const offset=hind?-.26:0
      const [reach,rise]=walking?step(t/(2*PI)+offset+s*.022,.279,56,hind?7.53:5.67):[s*.53,0]
      const push=hind?a.trail+(skill===0&&s===-1?a.kick:0):a.reach
      const elevation=hind?a.hind:a.fore
      const base=hind?9.46:12
      upper.dy=lift+(hind?lean*5:a.chest-lean*5)
      upper.dz=(hind?-1:1)*flight*1.14
      plant(upper,lower,paw,len,max(1.81,base+upper.dy-1.54-rise-elevation-max(0,a.height)),
        reach+push-upper.dz,hind?1:-1)
      paw.rx+=walking?(hind?.58:.34)*rise*.12:0
    }
  }
}
