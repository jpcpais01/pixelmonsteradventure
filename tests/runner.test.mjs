import test from 'node:test'
import assert from 'node:assert/strict'
import {runningBody,runningLeg,solveLeg,keeperCycle,footstrike,stepDistance,stride,support} from '../src/runner.ts'

const {cos,sin,abs,PI}=Math
const close=(a,b,tolerance=1e-6)=>assert.ok(abs(a-b)<tolerance,`${a} differs from ${b}`)

test('both supporting boots pivot in place and the swing clears the floor',()=>{
  for(const s of [-1,1]){
    let maxLift=0
    for(let i=0;i<2000;i++){
      const t=i/2000,body=runningBody((t+(s<0?.5:0))*2*PI)
      const {thigh,knee,bank,pitch}=solveLeg(runningLeg(t,s,body))
      // Reconstruct the two rigid links and the lowest point of the sole
      // from the joint angles, independently of the ankle target.
      const down=7.94*(cos(thigh)+cos(thigh+knee))
      const x=s*2.39*cos(body.pelvis)+body.shift+down*sin(bank)
      const y=16.3+body.lift+s*body.tilt-down*cos(bank)
      const z=-s*2.39*sin(body.pelvis)-7.94*(sin(thigh)+sin(thigh+knee))
      const pivot=pitch<0?-2.148:4.148
      const clearance=y-2.2*cos(pitch)-pivot*sin(pitch)
      if(t<=support){
        close(x,s*1.78)
        close(clearance,0)
        close(z-2.2*sin(pitch)+pivot*cos(pitch)+stride*t,5.2+pivot)
      }else assert.ok(clearance>0)
      assert.ok(knee>.05&&knee<2.4)
      maxLift=Math.max(maxLift,clearance)
    }
    assert.ok(maxLift>6)
  }
})

test('no joint snaps at touchdown, toe-off or the cycle seam',()=>{
  let last
  for(let i=0;i<=2000;i++){
    const t=i/2000%1
    const pose=solveLeg(runningLeg(t,1,runningBody(2*PI*t)))
    if(last)for(const key of Object.keys(pose))assert.ok(abs(pose[key]-last[key])<.016,key)
    last=pose
  }
})

test('footsteps alternate once per contact at different refresh rates and exact boundaries',()=>{
  for(const hz of [30,60,90,120,144,0]){
    const distance=119*60
    let x=0,count=0
    for(let i=0;x<distance;i++){
      const dx=Math.min(distance-x,hz?119/hz:[.5,2.1,1.08,4.2][i%4])
      x+=dx
      const hit=footstrike(x,dx)
      if(!hit)continue
      count++
      assert.equal(Math.sign(hit.lateral),count%2?-1:1)
      close(x+hit.forward,(count-2*support)*stepDistance+(5.2-2.148)*1.15)
    }
    assert.equal(count,Math.floor(keeperCycle(distance)*2))
  }
  for(let i=1;i<=200;i++){
    const contact=(i-2*support)*stepDistance
    assert.ok(footstrike(contact,.2))
    assert.equal(footstrike(contact+.2,.2),undefined)
    assert.equal(footstrike(contact,0),undefined)
  }
})
