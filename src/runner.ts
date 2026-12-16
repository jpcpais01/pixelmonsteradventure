// Distances are in the keeper's local space. One cycle is two steps.
// The field camera, combat movement and sound must use the same clock.
export const keeperScale=1.15
export const stride=64
export const stepDistance=stride*keeperScale/2
export const support=.29
// Start at push-off so the first impact follows the acceleration into a run.
export const keeperCycle=(distance:number)=>support+distance/(stepDistance*2)
const {sin,cos,hypot,acos,atan2,PI,min,max}=Math
const tau=2*PI
const sole=2.2,toe=4.148,heel=-2.148
const strike=5.2,link=7.94
// Find the heel which just touched down, retaining the fraction of a
// step travelled since contact even at uneven simulation intervals.
export function footstrike(distance:number,travel:number){
  const step=Math.floor(keeperCycle(distance)*2+1e-9)
  if(step<=Math.floor(keeperCycle(distance-travel)*2+1e-9))return
  const past=distance-(step-2*support)*stepDistance
  return {forward:(strike+heel)*keeperScale-past,lateral:(step%2?-1:1)*1.78*keeperScale}
}

function arc(a:number,b:number,va:number,vb:number,t:number,duration:number){
  const u=t/duration
  return a+(b-a)*u*u*(3-2*u)+duration*u*(1-u)*(va*(1-u)-vb*u)
}

// Rock around the extreme point of the boot sole. While the runner's
// weight rests here the point of contact stays fixed in world space.
function plant(t:number,angle:number){
  const pivot=angle<0?heel:toe
  return {
    forward:strike-stride*t+pivot*(1-cos(angle))+sole*sin(angle),
    height:sole*cos(angle)+pivot*sin(angle),
    pitch:angle
  }
}
const landing=plant(0,-.105),release=plant(support,1.04)
const rollSpeed=12.4
// Phase, forward, height and pitch, followed by their first derivatives.
// After toe-off the heel folds up first. The knee then carries it forward
// before the lower leg swings through and sweeps back into the next landing.
const flight=[
  [support,release.forward,release.height,release.pitch,
    -stride+rollSpeed*release.height,rollSpeed*(toe*cos(release.pitch)-sole*sin(release.pitch)),rollSpeed],
  [.365,-10.65,6.42,1.46,-18,42,1.1],
  [.438,-11.31,9.18,1.51,0,28,-.85],
  [.534,-8.32,10.72,1.3,53,0,-3.93],
  [.657,-1.64,8.52,.83,62,-21,-4.76],
  [.79,6.33,6.78,.21,53,-10,-4.5],
  [.893,9.26,5.08,-.14,0,-29,-1.3],
  [.954,7.72,3.33,-.176,-48,-26,.46],
  [1,landing.forward,landing.height,landing.pitch,-stride,0,0]
]
export function ankle(t:number){
  if(t<.055)return plant(t,arc(-.105,0,0,0,t,.055))
  if(t<.153)return plant(t,0)
  if(t<support)return plant(t,arc(0,release.pitch,0,rollSpeed,t-.153,support-.153))
  let i=1
  while(i<flight.length-1&&t>flight[i][0])i++
  const a=flight[i-1],b=flight[i],u=t-a[0],dt=b[0]-a[0]
  return {
    forward:arc(a[1],b[1],a[4],b[4],u,dt),
    height:arc(a[2],b[2],a[5],b[5],u,dt),
    pitch:arc(a[3],b[3],a[6],b[6],u,dt)
  }
}

export function runningBody(p:number){
  const hip=cos(p+.62),load=cos(p*2-1.55)
  return {
    // Drop into the supporting leg, rise through push-off and float.
    lift:.085-.97*load,
    shift:.48*cos(p-.63),
    pelvis:-.119*hip,
    tilt:.25*cos(p-.69),
    shoulders:.178*cos(p+.48),
    lean:.167+.028*cos(2*p-2.04),
    bank:.041*cos(p-.34)
  }
}

function contactHeight(pitch:number){
  return sole*cos(pitch)+(pitch<0?heel:toe)*sin(pitch)
}

export function runningLeg(t:number,side:number,body:ReturnType<typeof runningBody>){
  const target=ankle(t)
  const hip=side*2.39
  const spread=1.78+.54*max(0,-cos(t*tau-.3))
  const across=side*spread-hip*cos(body.pelvis)-body.shift
  return {
    pitch:target.pitch,tilt:side*body.tilt,pelvis:body.pelvis,yaw:0,
    across,forward:target.forward+hip*sin(body.pelvis),
    height:16.3+body.lift+side*body.tilt,
    clearance:target.height-contactHeight(target.pitch)
  }
}

// Blend the sole's clearance first, then solve for the knee. Interpolating
// angles from a raised heel to a flat boot would drive the toe underground.
export function solveLeg(target:ReturnType<typeof runningLeg>){
  const {across,pitch,forward:z}=target
  const drop=target.height-target.clearance-contactHeight(pitch)
  const down=hypot(across,drop)
  const reach=hypot(down,z)
  // Soft extension limit keeps the knee from popping at terminal swing.
  const length=2*link
  const limit=length-.46
  const curl=acos(min(1,(reach>limit?length-.46*Math.exp((limit-reach)/.46):reach)/length))
  const thigh=-atan2(z,down)-curl
  return {thigh,knee:2*curl,bank:atan2(across,drop),pitch:target.pitch}
}
