import {runningBody,runningLeg,solveLeg} from '../runner'
import type {Gear} from '../gear'
import {defaultCharacter, type Character} from '../progression'
import {HAIR_RAMPS, SKIN_RAMPS, SCARF_RAMPS} from '../characterArt'
import {castPose} from '../casting'
import type {Rig,Bone,Motion,Transition} from './rig'
import {wardrobe} from './keeperGear'

const sides=[-1,1]
const {sin,cos,PI,min,max,hypot,atan2,acos}=Math
const TAU=2*PI
const edge='*gold',cloth='373952'
// The broad fringe, wide brims and scarf surround most of the face.
// Lift its midtones one stop while keeping the darkest seam shade.
const complexions=SKIN_RAMPS.map(r=>[0,2,3,4,4,5].map(i=>r.split(' ')[i]).join(' '))
const gestureAtRest=castPose(0,0,0)

/** A sculpted jaw, rounded temples and overlapping locks keep the profile
 * readable all the way through a turn. Eyes hinge with the upper eyelids. */
function features(head:Bone,c:Character,helmet:boolean){
  const skin=complexions[c.skin],hair=HAIR_RAMPS[c.hair],dark=hair.split(' ')[0]
  const style=c.style
  head.loft(skin,'y',[[0,0,2,1.55,2],[0,1.1,1.3,3.8,4.2],[0,3.4,.15,5.6,5.76],
    [0,6.8,-.25,5.95,6.14],[0,9,-.35,5.65,5.6],[0,11,-.5,4.5,4.8],[0,12,-.5,2,2]],16)
  head.gem(skin,0,3.6,5.92,.65,.79,.69)
  const lips=skin.split(' ')[0]
  head.tube(lips,[-1.24,2.1,5.55],[.55,2.03,5.73],.16,.19,5)
  head.tube(lips,[.55,2.03,5.73],[1.28,2.34,5.66],.18,.09,5)
  const eyes=sides.map(s=>{
    head.ball(skin,5.6*s,4.05,-.2,1.15,1.67,1.13,8)
    head.gem(edge,6*s,2.77,.25,.47,.77,.48)
    const eye=head.joint(2.54*s,5.04,5.01)
    eye.ry=s*.42
    eye.rz=s*.07
    eye.ball('ivory',0,0,0,1.84,1.21,.48)
    eye.ball('ink',-.17*s,-.02,.31,1.18,1.36,.5)
    eye.ball('+teal',-.17*s,-.55,.61,.83,.69,.27,8)
    eye.ball('ink',-.17*s,.17,.68,.63,.88,.23,8)
    eye.ball('shine',-.35*s,.53,.88,.38,.4,.16,6)
    eye.tube('ink',[-1.57*s,.6,.35],[.36*s,1.23,.54],.19,.4,6)
    eye.tube('ink',[.36*s,1.23,.54],[2*s,1.16,.11],.4,.16,6)
    head.tube(dark,[1.26*s,6.79,5.8],[3.32*s,7.53,4.94],.3,.44,6)
    head.tube(dark,[3.32*s,7.53,4.94],[4.57*s,7.15,3.82],.44,.14,6)
    return eye
  })

  const locks=head.joint(0,9,0)
  locks.loft(hair,'y',[[0,-6.8,-4,4.12,2],[0,-4.5,-3.3,5.86,3.53],[0,-.8,-1.7,6.55,5.24],
    [0,.5,-.4,6.45,6.13],[0,2,-.4,5.64,5.68],[0,3.66,-.55,4,4.22],[0,4.55,-.56,.95,1.22]],14)
  if(!helmet&&style===0){
    // Layered tufts, changing pitch down the back of the skull.
    for(let i=-2;i<=2;i++){
      const x=i*1.94,z=i*i*.35-5.7
      locks.loft(hair,'y',[[x*.68,2.1,z+2,1.46,1.17],[x,-1.7,z+.65,2.13,2.24],
        [x*1.17,-3.87,z,1.87,1.7],[x*1.32,-7.4+i*i*.74,z-.92,0,0]],8)
      locks.loft(hair,'z',[[x*.64,2.46,0,1.71,1.34],[x,1.45,z+.79,2.12,2.48],
        [x*1.42,.22,z-2.67,0,0]],8)
    }
  }
  for(const s of sides){
    locks.loft(hair,'y',[[s*5.39,-5.22,2.76,0,0],[s*5.29,-1.78,2.42,1.19,1.7],
      [s*4.74,.35,1.39,1.96,2.21],[s*3.86,2.3,.79,1.16,1.93]],8)
    if(!helmet&&style===0){
      for(let j=0;j<3;j++){
        const x=s*(4.5+j*.7),y=-5+j*3
        locks.loft(hair,'z',[[x*.67,y+1.85,.85,1.8,1.14],[x*.86,y+1.61,-2.63,2.36,2.1],
          [s*(6.5+j*.64),y,-5.8+j,0,0]],7)
      }
    }
  }
  if(helmet&&c.job===2){locks.sx=.92;locks.sz=.91}
  if(!helmet){
    // Off-centre part and a long tapered forelock.
    const short=style===1
    locks.loft(hair,'x',[[4.93,1.72,1.88,1.02,1],[2,2.36,3.4,2.32,2.51],
      [-1,1.39,4.66,2.58,2.17],[-4,.16,4.61,1.72,1.88],[-6.59,-2,4.1,0,0]],9)
    locks.loft(hair,'x',[[3,2,2.73,1.4,2],[1.86,.85,5.33,1.6,1.6],
      [.24,-.12,6,1.74,1.36],[-1.23,short?-1.35:-2.98,6.07,0,0]],8)
    locks.loft(hair,'x',[[1.54,1.18,3.4,1.65,2.6],[3.76,.12,4,1.91,2.01],[6.79,-2.75,3,0,0]],8)
    if(style<=1){
      for(let j=-2;j<=2;j++){
        const h=3-j*j*.45,x=j*2
        locks.loft(hair,'y',[[x*.8,h-1,0,2,3.14],[x,h,-.5,2.05,2.45],
          [x+(j<0?-1.7:1.75),h+(short?1.88:3.34),-2+sin(j*3),0,0]],7)
      }
    }else if(style===2){
      locks.tube(edge,[0,1,-4],[0,2,-5.44],2.96,3.24)
      locks.ball(hair,0,3.7,-6.1,4,4.35,3.94,12)
      locks.tube(edge,[-4.8,2.2,-4.8],[4.8,4.4,-5.12],.31,.25)
      locks.gem('+teal',4.98,4.4,-5.12,.8,1.23,.83)
    }
  }
  const tresses=head.joint(0,6,-5)
  if(style===3){
    for(let i=-2;i<=2;i++){
      const len=12-1.11*i*i+sin(i*1.72)
      tresses.loft(hair,'y',[[i*1.88,2.8,1,1.62,1.13],[i*2.39,-1,.3,2.19,2.53],
        [i*2.44,-len*.62,-1.56,1.77,2.34],[i*2.8,-len,-3.36,0,0]],8)
    }
  }
  return (m:Motion,run:boolean,wind:number)=>{
    for(const eye of eyes)eye.sy=max(.11,1-m.blink-.8*m.hit)
    locks.rx=run?.042*sin(2*m.phase-.52):.016*sin(m.phase)
    tresses.rx=.11+wind*.62+.1*sin(m.phase+.83)
    tresses.rz=.1*sin(m.phase-.26)
  }
}

export function keeper(r:Rig,c:Character=defaultCharacter(),gear?:Gear,root:Bone=r.root){
  const kit=wardrobe(c.job,gear)
  const skin=complexions[c.skin],scarf=SCARF_RAMPS[c.job]
  const waist=root.joint(0,16.3,0),chest=waist.joint(0,0,0)
  const head=chest.joint(0,14.4,.72)
  const face=features(head,c,kit.tier(1)>=0)
  head.tube(skin,[0,-3.4,-.54],[0,2,0],2.8,2.66)
  kit.helm(head)
  kit.harness(chest)
  kit.weapon(chest)
  waist.ball(cloth,0,.1,0,4.6,3,3.35)
  waist.tube('leather',[0,1.67,0],[0,3.73,0],4.7,4.67,12)
  waist.gem(edge,0,2.74,4.72,1.73,1.48,.65)
  waist.gem('ink',0,2.74,5.1,.94,.85,.67)
  for(let i=-1;i<=1;i+=2){
    waist.tube(edge,[i*2.7,1.88,3.8],[i*2.7,3.46,3.8],.32,.37,5)
    waist.tube(edge,[i*2.7,1.88,-3.8],[i*2.7,3.46,-3.8],.32,.37,5)
  }
  const pouch=waist.joint(4.01,2.5,1.86)
  pouch.ry=1.1
  pouch.loft('leather','y',[[0,-2.38,0,1.72,1.03],[0,.12,0,2.26,1.54,'ink'],[0,.62,0,2.32,1.64],[0,2,0,1.81,1.27]],8)
  pouch.gem(edge,0,.03,1.47,.66,.72,.44)
  const cape=chest.joint(0,12,-3.23)
  kit.mantle(cape)
  const ribbon=chest.joint(-3.82,13.3,-3.75),tail=ribbon.joint(-5.4,-5,-3.7)
  ribbon.loft(scarf,'y',[[0,1,0,1.7,1.35],[-2.2,-1,-1.93,2.57,1.19],
    [-4.6,-3.7,-3.23,2.9,1.14],[-5.48,-5.25,-3.7,2.77,.94]],9)
  tail.loft(scarf,'y',[[0,.46,0,2.76,1],[-1,-3,-1.2,2.86,1.22,edge],
    [-1.4,-3.6,-1.38,2.94,1.14],[-2.4,-5.3,-2,3.23,.9],[-5.83,-7.3,-2.15,0,0]],8)
  tail.tube(scarf,[1,-3,-1.13],[-.65,-8.32,-1.8],1.29,0,6)

  const limbs=sides.map(s=>{
    const thigh=waist.joint(s*2.39,0,0), shin=thigh.joint(0,-7.94,0)
    const ankle=shin.joint(0,-7.94,0), foot=ankle.joint(0,0,0)
    thigh.solved=shin.solved=ankle.solved=foot.solved=true
    thigh.loft(cloth,'y',[[0,-8,0,1.69,1.96],[0,-6.96,0,1.97,2.21],[0,-3.8,0,2.25,2.4],
      [0,-1.53,0,2.57,2.72],[0,1,0,2.06,2.55]],8)
    shin.tube(cloth,[0,1.33,0],[0,-4.4,0],2.04,1.79)
    kit.legs(shin,foot,s)
    const arm=chest.joint(s*5.65,10.21,0), forearm=arm.joint(0,-5.67,0), hand=forearm.joint(0,-5.64,0)
    arm.tube(cloth,[0,0,0],[0,-6.54,0],2.12,1.79)
    forearm.ball(cloth,0,-.58,0,1.9,1.95,1.96,8)
    kit.arms(arm,forearm,s)
    const mitten=kit.tier(3)<0?skin:'leather'
    hand.ball(mitten,0,-.56,0,1.74,1.86,1.83,8)
    hand.ball(mitten,-.59*s,0,1.24,1.05,1.32,1.15,6)
    return {s,thigh,shin,ankle,foot,arm,forearm,hand}
  })
  return (m:Motion,transition?:Transition,t=1)=>{
    const phase=m.phase,run=m.state==='walk',ride=m.state==='ride',cast=m.state==='attack'
    const spell=cast?castPose(c.job,m.skill,min(15.999,m.time*40)):gestureAtRest
    const sway=sin(phase),push=cos(phase)
    const body=run?runningBody(phase):undefined
    const seat=ride?m.travel?.mount??1:0
    const wind=run?.91:ride?seat:.18+.1*sway+.52*spell.energy
    waist.dy=(body?body.lift:ride?.32*push:0)-spell.bend
    waist.dx=body?body.shift:.16*sway
    waist.ry=body?.pelvis??0
    // Hips carry the leading leg forward. Counter-rotate the shoulders
    // above the belt, with a much smaller residual motion at eye level.
    chest.ry=spell.turn*.103+(body?body.shoulders-body.pelvis:.045*push)
    chest.rx=(body?body.lean:ride?(.31-(m.travel?.pitch??0)*.83)*seat:.024*sway)+spell.lean*.078-.32*m.hit
    chest.rz=(body?body.bank+.155*m.bank:.021*push)-.04*spell.energy
    chest.sy=body?1+.011*cos(2*phase-1.74):1+.018*sway
    head.rx=body?-.139-chest.rx*.75+.016*sin(2*phase-.85):-.207-chest.rx*.78-.025*sway-.08*m.hit
    head.ry=body?-.85*body.shoulders-.29*m.bank:-chest.ry*.67+.036*sin(phase-.4)
    head.rz=-chest.rz*.68
    face(m,run,wind)
    // Follow-through travels down the loose ends a fraction of a step
    // later than the shoulder. Keep heavy equipment closer to the spine.
    cape.rx=run?.653+.082*sin(phase*2-1.85):.06+.68*wind+.047*sin(phase-.4)
    cape.ry=body?-.72*body.shoulders+.24*m.bank:0
    cape.rz=run?.064*sin(phase-1.2):.056*sin(phase-.41)
    ribbon.rx=run?.93+.099*sin(phase*2-1.24):.04+.86*wind+.21*sin(phase-.32)
    ribbon.ry=body?-.55*body.shoulders+.11*cos(phase-.3):0
    ribbon.rz=run?.102*sin(phase-.51):.24*sin(phase-.51)
    tail.rx=run?.26+.19*sin(phase*2-2.37):.11+.09*wind+.26*sin(phase-1.61)
    tail.ry=.17*cos(phase-.48)
    pouch.rx=run?.07*cos(phase*2+.21):0
    for(const {s,thigh,shin,ankle,foot,arm,forearm,hand} of limbs){
      if(ride){
        thigh.dy=thigh.ry=ankle.rx=foot.rz=0
        thigh.rx=-1.08*seat;thigh.rz=s*(.08+.83*seat);shin.rx=1.21*seat
        foot.rx=.12;foot.ry=.16*s
      }else{
        const target=body?runningLeg((phase/TAU+(s<0?.5:0))%1,s,body):{
          pitch:0,tilt:0,pelvis:0,yaw:.16*s,across:1.29*s,forward:s*1.1,
          height:16.3+waist.dy,clearance:0
        }
        if(transition){
          const i=9*thigh.id
          target.pitch=transition.sample(i,target.pitch,t)
          target.pelvis=transition.sample(i+1,target.pelvis,t)
          target.yaw=transition.sample(i+2,target.yaw,t)
          target.tilt=transition.sample(i+3,target.tilt,t)
          target.across=transition.sample(i+4,target.across,t)
          target.forward=transition.sample(i+5,target.forward,t)
          target.height=transition.sample(i+6,target.height,t)
          target.clearance=transition.sample(i+7,target.clearance,t)
        }
        const leg=solveLeg(target)
        thigh.dy=target.tilt
        thigh.ry=-target.pelvis
        thigh.rx=leg.thigh
        thigh.rz=leg.bank
        shin.rx=leg.knee
        ankle.rx=-leg.thigh-leg.knee
        foot.rz=-leg.bank
        foot.rx=leg.pitch
        foot.ry=target.yaw
      }
      if(body){
        // Elbow drives back as the same-side knee comes forward. Fold
        // the arm on the upswing and bring the wrist toward the midline.
        const back=s*cos(phase+.54),follow=s*sin(phase+.54)
        arm.rx=.154+.793*back
        arm.rz=s*(.216+.04*back)
        arm.ry=-s*(.196-.126*back)
        forearm.rx=-1.52+.22*back+.115*follow
        hand.rx=.114+.09*follow
        hand.rz=-s*.12
        continue
      }
      const lead=s<0
      const forward=lead?spell.lead:spell.counter
      const spread=lead?spell.spread:spell.open
      const reach=lead?spell.raise:spell.brace
      const angle=atan2(forward+2,11.3-reach)
      const flex=acos(min(.995,hypot(forward+2,11.3-reach)/12.1))
      // Elbows lead the return stroke and trail the hand during a cast.
      arm.rx=ride?-.67*seat:-angle+flex+.04*s*push
      // Transfer the outward swing to yaw as the arm passes horizontal.
      // Keep the hand clear of the cheek on the overhead Rally gesture.
      const outward=spread*.096+.12
      arm.rz=s*(ride?.32:outward*cos(angle))
      arm.ry=cast?s*outward*sin(angle):0
      forearm.rx=ride?-.57*seat:-2*flex
      hand.rx=.07*cos(phase+.2)+spell.energy*.21
      hand.rz=-arm.rz*.52
    }
  }
}
