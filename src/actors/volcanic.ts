import {ascend} from './ascend'
import type {Bone,Motion,Rig,V} from './rig'

const {sin,cos,PI,max,min,hypot,atan2,acos}=Math
const sides=[-1,1]
const obsidian='100f25 1a1930 282844 41405c 615e76 9392ab'
const coal='211933 382535 58333d 915451 b87153 f9ac72'
const magma='+712039 b7261d e84718 ff7e17 ffbe43 fff1a0'
const brass='*gold',warm='+gold'
const scarlet='401534 76132f bd1f28 e74121 ff6b23 ff9e44'
const shell='15182f 1b2855 20457b 2771ac 52aee5 98eaff'
const sea='0e1e35 0c404f 0a6f78 14a29b 44dbbd b0fff1'
const smoke='211931 42304a 62485a 88605c b58a62 e8b386'
const amber='532330 873330 b55722 ea8924 ffc348 fff29b'
const salt='573643 966250 c78a5d e6b478 f5de98 fffbd5'

function scale(r:Rig,evo:boolean){
  r.root.sx=r.root.sy=r.root.sz=evo?1.1:1
}
function eyes(head:Bone,x:number,y:number,z:number,r:number,color:string){
  const pair=sides.map(s=>{
    const eye=head.joint(s*x,y,z)
    eye.ball('ink',0,0,0,r,r*1.17,r,8)
    eye.ball(color,s*r*.34,-.16*r,r*.37,r*.81,r*.91,r*.81,8)
    eye.ball('ink',s*r*.57,.04*r,r*.51,r*.51,r*.72,r*.57,8)
    eye.ball('shine',s*r*.62,r*.48,r*.92,r*.29,r*.31,r*.29,6)
    return eye
  })
  return (m:Motion)=>{for(const eye of pair)eye.sy=1-.92*max(m.hit,m.blink)}
}

// Both walkers plant the foot along a constant-speed section of the
// stride. Bend the hock back and knee forward on the paired leg.
function legs(body:Bone,heavy:boolean){
  const stride=heavy?39:28,L=heavy?7:4.7
  const steps=sides.flatMap(s=>sides.map(f=>{
    const hip=body.joint(s*(heavy?5:4.8),0,f*(heavy?8:6.3))
    const knee=hip.joint(0,-L,0),foot=knee.joint(0,-L,0)
    const w=heavy?3:2
    hip.loft(heavy?obsidian:smoke,'y',[
      [0,4,0,w,w],[0,0,0,w*1.23,w*1.69],[0,-L*.75,0,w*.84,w],[0,-L,0,w*.7,w*.74]
    ],8)
    knee.loft(obsidian,'y',[
      [0,1.3,0,w*.55,w*.68],[0,-.7,0,w*.72,w*.8],[0,-L*.52,0,w*.61,w*.68,heavy?magma:amber],
      [0,-L*.66,0,w*.65,w*.7],[0,-L,0,w*.58,w*.58]
    ],8)
    foot.ball('ink',0,-.4,.51,w*.81,1.48,w*.91,8)
    for(const i of [-1,1])foot.tube(heavy?coal:salt,[w*i*.27,-.45,1.2],[w*i*.32,-1,w*1.22],.83,heavy?.68:0,6)
    return (m:Motion,rise:number,run:number)=>{
      const phase=(m.phase/(2*PI)+1+(f===s?0:.5))%1
      const stance=heavy?.38:.35
      const u=max(0,(phase-stance)/(1-stance)),swing=sin(PI*u)**2
      const reach=phase<stance?.5-phase/stance:u*u*(3-2*u)-.5
      const z=reach*stance*stride*run+(f===1?m.a.fore:-m.a.hind)
      const down=max(3,(heavy?10.95:7.03)+rise-swing*run*(heavy?4.8:3.24)-(f===1?m.a.raise:0))
      const bend=-f*acos(min(1,hypot(z,down)/(2*L)))
      hip.rx=atan2(-z,down)+bend
      knee.rx=-2*bend
      foot.rx=-hip.rx-knee.rx+.32*swing*run
    }
  }))
  return (m:Motion,rise:number,run:number)=>{for(const step of steps)step(m,rise,run)}
}

export function kilnox(r:Rig,evo:boolean){
  scale(r,evo)
  const b=r.root.joint(0,12.8,0)
  b.loft(obsidian,'z',[[0,2,-15,0,0],[0,1,-11,6,6],[0,2,-5,7.4,8.2],
    [0,5,4,9.3,11.8],[0,3,9,10.2,10.8],[0,2,14,7,8],[0,1,16,0,0]],12)
  const step=legs(b,true)
  const tail=b.joint(0,4,-12)
  tail.tube(coal,[0,0,0],[0,-7,-4],1.22,.84)
  tail.loft(scarlet,'y',[[0,-5,-3,.65,.65],[0,-8,-4,2,2,magma],[0,-11,-6,0,0]],7)
  const h=b.joint(0,5.25,12.8)
  ascend(r,11,b,h)
  h.ball(coal,0,.2,0,8.5,9.3,7.83)
  h.loft(obsidian,'z',[[0,0,0,7,8],[0,0,5,6.85,6.54],[0,-1.7,8,4.35,4],
    [0,-3.3,11,4.62,3.22],[0,-3.62,12.3,3.5,2.1]],10)
  const blink=eyes(h,4.62,-.03,6.33,1.56,warm)
  for(const s of sides){
    h.ball('ink',s*2.35,-3.45,12.1,.96,.8,.67,7)
    h.tube(scarlet,[s*2.45,.95,7.17],[s*7.31,2.8,4.12],.85,1.11,7)
    h.tube(coal,[s*6,1,0],[s*12,-1,-3],2.65,.3,7)
    // An open crescent around each ear, grading from basalt to molten gold.
    const tip=evo?18:14.5
    const points:V[]=[[s*5,3.7,2],[s*10,3.4,2],[s*tip,6,1],[s*(tip+1),10,1],[s*(tip-2),14,3],[s*(tip-5.8),15,5.3]]
    for(let i=0;i<5;i++){
      const radius=3.63-.56*i
      h.tube([obsidian,'flame',magma,magma,warm][i],points[i],points[i+1],radius,i===4?0:radius-.4,9)
      if(i)h.ball(i===1?'flame':magma,...points[i],radius,radius,radius,7)
    }
    for(let i=0;i<4;i++){
      const x=s*(7.6-i*.32),z=5-i*3.1
      b.loft(i%2?obsidian:coal,'y',[
        [x,0,z,2.24,2.8],[x,6,z,3.16,4.21],[x,10,z-1,2.78,3.48,i%2?scarlet:magma],
        [x+s*(evo?5:2),evo?18-i:14-i,z-5,0,0]],6,true)
      h.tube(i%2?obsidian:coal,[s*(3+i),0,3],[s*(4+i*1.51),-10+i*.91,2-i],3.2,0,7)
    }
    if(evo)h.tube(salt,[s*3,-5,9],[s*6.86,-1.23,11.89],1.42,.12)
  }
  for(let i=0;i<4;i++){
    const z=7-i*4
    b.loft(obsidian,'y',[[0,8,z,4,4],[0,16-i*.6,z-1,3.48,3.83,magma],[0,(evo?24:20)-i,z-5,0,0]],7,true)
  }
  h.gem(brass,0,4.56,6.57,2.2,3.41,1.21)
  h.gem(magma,0,4.35,7.21,1.25,2.33,1.07)
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,run=+(m.state==='walk')
    const rise=a.height-1.6*hit+(run?1.12*cos(2*q):.51*sin(q))
    b.dy=rise;b.dz=a.push-2*hit;b.dx=a.sway
    b.rz=.039*a.bank+.051*run*sin(q)
    h.rx=.085+.055*a.bow+.079*sin(q*(1+run)-.6)-.12*hit
    h.dz=a.reach;h.ry=.11*sin(q)*(1-run)
    tail.rx=.25+.5*run;tail.rz=.37*cos(q-.74)
    step(m,rise,run);blink(m)
  }
}

export function flitash(r:Rig,evo:boolean){
  scale(r,evo)
  const b=r.root.joint(0,26,0)
  b.loft(scarlet,'z',[[0,1,-12,0,0],[0,0,-6,4.34,4.84],[0,0,2,5.81,6.82],[0,1,7,4.37,5.36],[0,3,11,0,0]],10)
  b.ball('flame',0,-1.5,4,4.9,5.38,4.45)
  const h=b.joint(0,5.8,7.2)
  ascend(r,12,b,h)
  h.ball('gold',0,0,0,4.97,5.19,5.68)
  h.loft('ink','z',[[0,-.28,3.11,2.97,2.2],[0,-.45,6.74,2.15,1.8],[0,-2.61,8.75,0,0]],8)
  const blink=eyes(h,3.44,.15,3.56,1.49,'sky')
  const wings=sides.map(s=>{
    h.tube(scarlet,[s*2.23,1.01,4.32],[s*5.12,2.9,-1.68],.66,1.08)
    for(let i=0;i<3;i++)h.loft(i===0?warm:'flame','z',[
      [s*i*1.43,2.4,.2,1.69,2.34],[s*i*2.13,5.21-i,-5,1.42,1.92,magma],
      [s*(2+i*2.42),(evo?13:10)-i*2.8,-13+i,0,0]],7)
    b.tube(brass,[s*2,-3,0],[s*2.54,-8,-3.52],1.2,.7)
    for(let i=-1;i<=1;i++)b.tube('ink',[s*2.54,-8,-3.52],[s*(2.5+i),-9,-.91],.61,0,6)
    const arm=b.joint(s*4,2,1),w=arm.joint(s*10,.3,0)
    arm.loft('flame','x',[[0,0,-1,3.6,8.4],[s*5,.25,0,2.7,7],[s*11,0,.5,1.74,5.8]],10)
    w.loft(scarlet,'x',[[0,0,0,1.81,6.1],[s*6,0,0,1.41,4.66],[s*14,.37,4,0,0]],8)
    for(let i=0;i<7;i++){
      const u=s*(10-i*2.83),z=5.1-i*1.15
      const len=(evo?13:10)-i*.81
      const o=i<4?w:arm,x=i<4?u:u+s*10
      o.loft(scarlet,'z',[[x,0,z,1.3,.73],[x+s*2,-.25,z-4,2.66,1.43,i%2?'ruby':scarlet],
        [x+s*len*.62,-.8,z-8,2.27,1.32,i%3?magma:obsidian],
        [x+s*len,-.44,z-10-i*1.23,0,0]],7)
      o.tube(i%2?brass:'flame',[x,1.1,z+.78],[x+s*2.26,1,z-6],1.39,.24,7)
    }
    arm.tube(warm,[0,1.1,6.67],[s*10,1.01,5.13],1.19,.7)
    return (m:Motion)=>{
      const q=m.phase
      arm.rz=s*(.57*sin(q)+.12-.046*m.a.wing)
      arm.ry=s*(.13-.033*m.a.spread)
      w.rz=s*(.61*sin(q-1.11)+.092)
      w.ry=s*(.08-.032*m.a.spread+.13*cos(q))
    }
  })
  const streamers=(evo?[-2,-1,0,1,2]:[-1,0,1]).map(s=>{
    let parent=b
    return Array.from({length:5},(_,i)=>{
      const segment=parent.joint(i?0:s*1.33,0,i?-5:-7)
      const width=1.1+.83*cos(i*1.53)
      segment.loft(i===4?magma:s===0?'gold':scarlet,'z',[[0,0,1.2,width+.42,.97],
        [0,0,-3,i===4?1.6:width,.78],[0,0,i===4?-8:-5.5,i===4?0:1,.34]],8)
      segment.tube(warm,[0,.86,0],[0,.66,-5.1],.48,.29)
      parent=segment;return segment
    })
  })
  return (m:Motion)=>{
    const {a,phase:q,hit}=m
    b.dy=2.62*cos(q)+a.height*.8-hit;b.dz=a.push;b.dx=a.sway
    b.rx=-.21+.12*cos(q)+a.bow*.044;b.rz=.034*a.bank+.082*sin(q)
    h.rx=.13+.067*sin(q-.65);h.ry=.09*cos(q)
    for(const flap of wings)flap(m)
    streamers.forEach((parts,j)=>parts.forEach((p,i)=>{
      p.rx=.14*cos(q-i*.83+j*.56)-.043
      p.ry=(i===0?(j-(evo?2:1))*.29:0)+.064*sin(q-i*.82)+a.tail*.009
    }))
    blink(m)
  }
}

export function glasscoil(r:Rig,evo:boolean){
  scale(r,evo)
  const b=r.root.joint(0,4,0)
  const neck=b.joint(0,.5,2)
  neck.loft(sea,'y',[[0,-4,0,3.8,4.52],[0,2,0,5.7,5.58],[0,10,-3,4.19,3.91],
    [0,19,-2,4.23,4.52],[0,24,1,5,4.3]],10)
  neck.loft('ivory','y',[[0,0,3,3.63,2.52],[0,10,-.3,2.82,1.92],[0,19,1,3.42,2],[0,24,4,3.2,1.1]],9)
  const h=neck.joint(0,23,2)
  ascend(r,13,neck,h)
  h.loft(sea,'z',[[0,0,-6,0,0],[0,1,-1,6.64,5.16],[0,0,4,6.2,4.42],
    [0,-1.03,8.48,3.84,2.44],[0,-1.66,10,2.61,1.55]],10)
  const jaw=h.joint(0,-2.14,1)
  jaw.ball('ivory',0,-1,3.9,4.15,1.41,4.74)
  const blink=eyes(h,4.47,.69,5.57,1.76,warm)
  const fins=sides.map(s=>{
    h.ball('ink',s*1.66,-.69,9.42,.46,.39,.61,6)
    h.tube('teal',[s*3,2.35,5.76],[s*7,3.33,-1],.69,1.21)
    h.tube('ivory',[s*2.7,-2.6,7.4],[s*2.7,-5.7,7.7],.75,.13)
    h.tube('*violet',[s*3.1,3.08,-1.5],[s*6.8,evo?13:8,-6.8],1.74,0,6,true)
    const hood=neck.joint(s*2,15,-3)
    const w=evo?14.6:11.1
    hood.loft('teal','y',[[0,-13,2,0,0],[s*4,-7,.41,4.53,1.83],[s*6.4,1,-.33,w*.56,2.82],
      [s*6.53,8,-.4,w*.61,2.87],[s*6.13,13,-1,w*.38,1.93],[s*5,15,-2,0,0]],10)
    // Eye-spots ornament both sides of the hood.
    for(const z of [-1,1]){
      const x=s*7.42
      hood.gem(brass,x,6,z*2.6,5.04,7.03,1.13)
      hood.gem('*violet',x,6,z*3.26,4.12,5.81,.94)
      hood.gem(obsidian,x,6,z*3.78,2.42,4.27,.64)
      hood.gem('+sky',x,6,z*4.12,1,2.2,.53)
      for(let j=0;j<3;j++)hood.gem('+teal',s*(4+j*2),-4+j*1.41,z*2.12,.93,1.53,.61)
    }
    for(let i=0;i<4;i++){
      hood.tube(i%2?'*violet':'*sky',[s*(w*.64),i*3.17-2,-.55],[s*(w+3.46),i*4.62,-3.6],1.77,0,5,true)
    }
    return hood
  })
  h.gem(brass,0,4.31,2,2.35,2.08,4.1)
  h.gem('+sky',0,5.14,2.34,1.52,1.83,2.86)
  const tail=Array.from({length:15},(_,i)=>{
    const part=b.joint(0,0,0),d=4.64-i*.243
    part.ball(i%4===0?'teal':sea,0,0,-1.9,d,d*.87,3.61,9)
    part.gem(i%3===0?brass:'+sky',0,d*.8,-1.92,d*.67,.74,2.16)
    if(i===14)part.gem('*violet',0,.67,-4,2.82,2.36,5)
    return part
  })
  return (m:Motion)=>{
    const {phase:q,a,hit}=m,run=+(m.state==='walk')
    b.dx=a.sway;b.dz=a.push
    neck.rz=.127*sin(q)+.036*a.bank
    neck.rx=(run?.31:.07)+a.reach*.036+a.bow*.039+.067*cos(q)
    neck.sy=1+.031*sin(q)+.029*a.height-.14*hit
    h.rx=-neck.rx*.75+.13+.047*sin(q-.6);h.ry=.17*sin(q)
    jaw.rx=.27*a.jaw
    for(let i=0;i<2;i++)fins[i].ry=sides[i]*(.22+.073*cos(q)-a.spread*.036)
    // Travel as a sinusoid. At rest wrap the same chain into a rising coil.
    let x=0,z=.7
    tail.forEach((part,i)=>{
      const yaw=run?.68*sin(q-i*.63):.38*i+.11*sin(q-i*.47)+a.tail*.019
      part.dx=x;part.dz=z;part.dy=-i*.19+.22*sin(q-i*.51)
      part.ry=yaw
      x-=sin(yaw)*3.44;z-=cos(yaw)*3.44
    })
    blink(m)
  }
}

export function brinicle(r:Rig,evo:boolean){
  scale(r,evo)
  const b=r.root.joint(0,10.4,0)
  ascend(r,14,b)
  b.loft(shell,'y',[[0,-5,0,6.2,5.9],[0,-2,0,10.8,9.41],[0,2,0,12.1,10.8],
    [0,7,-.94,8.66,7.21],[0,8,-1,4.34,4.62]],12,true)
  b.ball('steel',0,-2.36,3.62,8.9,3.81,6.21)
  b.gem('*sky',0,4.26,8.9,3.16,4.7,1.42)
  const blink=eyes(b,5.76,3.15,7.94,2.25,warm)
  // Hollow thermal chimneys, basalt collars and incandescent rims.
  for(const [x,z,height] of [[0,-3,21],[-6,1,15],[6,1,15],...(evo?[[-7,-6,18],[7,-6,18]]:[])]){
    b.loft(obsidian,'y',[[x,2,z,4.64,4.4],[x,8,z,4.14,4.08,coal],[x,height-7,z,3.55,3.61,magma],
      [x,height-6,z,3.48,3.48,obsidian],[x,height-3,z,3.12,3.13],[x,height-2,z,3.91,3.91,'steel'],
      [x,height,z,3.8,3.8]],7,true)
    b.ball(magma,x,height+.13,z,2.93,.36,2.93,8)
    b.ball(warm,x,height+.39,z,1.65,.21,1.65,7)
  }
  const limbs=sides.map(s=>{
    const legs=Array.from({length:3},(_,i)=>{
      const hip=b.joint(s*8,-1,3-i*4),knee=hip.joint(s*6.34,1.52,0)
      hip.tube(shell,[0,0,0],[s*6.34,1.52,0],2.42,1.42,7)
      knee.ball('steel',0,0,0,2.13,2.16,2.26,7)
      knee.tube(shell,[0,0,0],[s*2.52,-6.21,0],1.92,1.12,7,true)
      knee.tube('sky',[s*2.52,-6.21,0],[s*3.42,-11,0],1.29,.21,7,true)
      return hip
    })
    const arm=b.joint(s*8,-.81,5.33),claw=arm.joint(s*6,1,7)
    arm.tube(obsidian,[0,0,0],[s*6,1,7],2.76,2.5,8)
    claw.ball(shell,0,0,0,5.22,5.33,5.37,9)
    claw.loft('*sky','z',[[0,.54,1,4.61,4.06],[s*1.26,1.72,5,3.11,2.85],[0,1.12,9.4,1.8,1.4],[0,-1,12,0,0]],6,true)
    const hinge=claw.joint(0,-2.47,2)
    hinge.tube('steel',[0,0,0],[0,1.25,8.44],2.53,.27,7)
    for(let i=0;i<3;i++)b.gem(i===1?'*sky':'steel',s*(2.5+i*2.7),2,-9.9+i*.84,1.51,2.95,1.31)
    for(let i=0;i<3;i++)claw.gem('+sky',s*(3+i),3-i,-2+i,1,2.55,1.87)
    return (m:Motion)=>{
      const {phase:q,a}=m
      legs.forEach((l,i)=>{
        const t=q+PI*(i+(s===1?1:0)),run=+(m.state==='walk')
        l.ry=s*((i-1)*.52+run*.48*cos(t));l.rz=s*(.35*max(0,sin(t))*run-.09*b.dy)-b.rz
      })
      arm.ry=s*(.11-.052*a.guard)
      arm.rx=-.24-.084*a.raise+.12*cos(q*s)
      arm.sz=1+.11*a.punch
      hinge.rx=.22+.29*a.jaw+.11*sin(q)
      claw.rz=s*(.49+.15*cos(q))
    }
  })
  return (m:Motion)=>{
    const {a,phase:q,hit}=m
    b.dy=.44*sin(q)+a.height-1.42*hit;b.dz=a.push;b.dx=a.sway
    b.rx=.035*a.bow;b.rz=.041*a.bank+.023*sin(q)
    for(const leg of limbs)leg(m)
    blink(m)
  }
}

export function sootling(r:Rig,evo:boolean){
  scale(r,evo)
  const b=r.root.joint(0,8.9,0)
  b.ball(smoke,0,2.62,-.52,8.21,9.31,12.13,11)
  const step=legs(b,false)
  const h=b.joint(0,3.02,9)
  ascend(r,15,b,h)
  h.loft(smoke,'z',[[0,1,-4,3.74,3.62],[0,1,.62,6.08,6.44],[0,0,4.12,5.81,5],
    [0,-1.22,7,3.62,3.62,salt],[0,-2.33,11.27,2.05,1.92],[0,-2.62,12.21,0,0]],10)
  h.ball('ink',0,-1.88,11.4,1.86,1.52,1.37)
  const blink=eyes(h,4.43,.44,5.17,1.52,'gold')
  for(const s of sides){
    h.ball(obsidian,s*5.25,3.92,.1,1.68,2.25,1.52)
    h.ball(amber,s*5.51,4,1.21,1.03,1.39,.63)
    h.tube(salt,[s*2.53,-2.35,7],[s*5.65,-1.45,3.44],1.12,1.4)
    h.gem(brass,s*3.71,2.72,4.17,1.63,.88,1.18)
  }
  h.gem(amber,0,5.63,2.37,3.13,2.48,4.71)
  // Lamellae overlap with their tips always facing down the back.
  for(let i=0;i<5;i++){
    const z=8-i*4,y=2.2+8.66*Math.sqrt(1-(z/12)**2)
    for(let j=-2;j<=2;j++){
      const angle=j*.56,x=sin(angle)*(6.41+(y-8)*.32),u=y-(1-cos(angle))*9
      const high=evo&&j===0
      b.loft((i+j)%2===0?amber:coal,'z',[[x,u,z+3.52,1.12,1.12],
        [x,u+.45,z,3.51,3.72,(i+j)%2===0?'flame':amber],
        [x*1.15,u+(high?6:1.75),z-3,2.11,high?4.12:2.66,high?magma:brass],
        [x*1.25,u+(high?10:1),z-6,0,0]],6,true)
    }
  }
  let parent=b
  const tail=Array.from({length:5},(_,i)=>{
    const p=parent.joint(0,i?0:1,i?-4.46:-9),w=4.5-i*.76
    p.loft(smoke,'z',[[0,0,2,w,w],[0,0,-4,w-.37,w-.48],[0,0,-6,0,0]],8)
    p.gem(i%2?brass:amber,0,w*.7,-2,w*1.12,w*.76,4.66)
    parent=p
    return p
  })
  return (m:Motion)=>{
    const {a,phase:q,hit}=m,run=+(m.state==='walk')
    const rise=(run?.79*cos(2*q):.41*sin(q))+a.height-1.38*hit
    b.dy=rise;b.dx=a.sway;b.dz=a.push
    b.rz=.037*a.bank+.069*sin(q)*run
    const curl=m.state==='attack'&&m.skill===1?min(1,m.time*10,max(0,(.39-m.time)*12)):0
    b.rx=-.054*a.chest+a.roll
    b.dy+=curl*(3.1+(evo?6.4*sin(a.roll*.5):0)+4.8*sin(curl*PI))
    b.sz=1-.23*curl
    h.rx=.091*sin(q-.5)+.063*a.bow+curl*1.84;h.dz=a.reach-1.6*curl;h.ry=.13*sin(q)
    h.dy=-curl*3
    tail.forEach((t,i)=>{
      t.ry=(.21*sin(q-.88*i)+.025*a.tail)*(1-curl)
      t.rx=((i===0?-.44:.123)+.079*cos(q-i*.42)+.026*a.chest)*(1-curl)-curl*(i===0?1.32:.55)
      t.sz=1-.29*min(1,curl*1.8)
    })
    step(m,rise,run);blink(m)
  }
}
