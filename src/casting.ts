/** Joint coordinates in the caster's forward / lateral / vertical frame.
 * 16 samples over .4 seconds. The spell leaves the palm on sample 8. */
type Gesture = [
  lean:number, bend:number, turn:number,
  lead:number, spread:number, raise:number,
  counter:number, open:number, brace:number
]
const rest:Gesture=[0,0,0,0,1,0,0,1,0]
const forms:Gesture[][]=[
  // Mend: gather low, cup the light, then turn the wrists out.
  [rest, [1,1.5,0,5,-2,2,4,-2,1], [1,2,-1,7,-4,5,7,-4,5],
    [0,0,-1,8,-3,10,7,-3,9], [0,-1,0,9,0,14,8,1,13],
    [0,-.5,0,6,3,14,5,4,12], [0,0,0,3,4,9,3,4,8], rest],
  // Rally: close guard, dip under it, drive the gauntlet overhead.
  [rest, [-1,1,-1,4,0,3,4,0,4], [-1,2,0,4,-3,6,5,-2,6],
    [0,1,1,4,0,13,4,1,9], [1,-1,1,2,4,24,1,8,9],
    [1,-1,0,1,5,23,1,7,9], [0,0,0,2,4,16,1,5,5], rest],
  // Bolt: coil the shoulders, lead with the elbow, snap through, recoil.
  [rest, [-1,1,-1,-3,3,4,4,0,4], [-2,1.5,-2,-6,2,8,7,-1,8],
    [-1,1,0,-2,-1,11,6,0,8], [3,0,2,13,-1,12,-5,4,6],
    [2,0,1,10,0,10,-4,3,5], [1,.5,1,8,1,7,-1,2,2], rest],
  // Link: open both arms and sweep them into the target.
  [rest, [0,.5,-1,1,5,4,-1,5,5], [-1,1,-1,0,9,10,0,9,8],
    [0,.5,0,5,8,13,6,6,11], [2,0,1,11,-4,11,10,-4,11],
    [2,.5,1,10,-3,11,8,-3,10], [1,.5,0,6,-1,8,5,-1,7], rest]
]
const knots=[0,2,4,6,8,9,12,16]

export function castPose(job:0|1|2, skill:0|1|2|3, frame:number){
  const keys=forms[skill]
  let i=0
  while(frame>=knots[i+1])i++
  const t=(frame-knots[i])/(knots[i+1]-knots[i])
  const mix=t*t*(3-2*t)
  let [lean,bend,turn,lead,spread,raise,counter,open,brace]=keys[i].map((v,n)=>v+(keys[i+1][n]-v)*mix)
  const load=Math.max(0,1-Math.abs(frame-4)*.25)
  const release=Math.max(0,1-Math.abs(frame-8)*.25)
  const energy=Math.sin(frame*Math.PI/16)
  if(job===0){
    // Plate carries momentum after impact.
    bend+=load*1.25
    lean+=release*.75
    open+=energy*1.5
    brace+=load*2
  }else if(job===1){
    // The free hand stays raised to conduct the second half of the spell.
    bend*=.5
    lean*=.6
    turn*=.5
    spread+=Math.sin(frame*Math.PI/8)*2
    raise+=energy*(skill===1?0:3)
    brace+=(1-Math.abs(10-frame)/10)*4*energy
    open+=release*2
  }else{
    // Archer rolls one shoulder back to draw a line of light across the chest.
    turn+=load*1.5-release*1.5
    lead-=load*2
    counter+=load*4-release*4
    brace+=load*4
    open+=energy*2
    spread-=release
  }
  return {lean,bend,turn,energy,release,load,lead,spread,raise,counter,open,brace}
}
