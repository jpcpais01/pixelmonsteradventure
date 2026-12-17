import test from 'node:test'
import assert from 'node:assert/strict'
import {formations, loadFormation, moveSlot, ringSpawn, station} from '../src/formation.ts'
import {Battle, makeMon} from '../src/combat.ts'

test('old saves get a wedge, invalid positions are repaired and vacant slots can swap',()=>{
  const cells=loadFormation()
  assert.deepEqual(cells,formations[0].cells)
  moveSlot(cells,0,1)
  assert.deepEqual(cells,[1,5,7,0,6])
  moveSlot(cells,2,4)
  assert.deepEqual(cells,[1,5,4,0,6])
  assert.deepEqual(loadFormation(cells),cells)
  for(const broken of [null,{},'wall',[2,2,-1,88,'1'],[3.5,NaN,null,5,5]]){
    const fixed=loadFormation(broken)
    assert.equal(new Set(fixed).size,5)
    assert.ok(fixed.every(n=>Number.isInteger(n)&&n>=0&&n<9))
  }
})

test('all nine cells fit the ring and mirror across both axes',()=>{
  const center={x:212,y:-41}
  for(let i=0;i<9;i++){
    const a=ringSpawn(center,i,-1),b=ringSpawn(center,i,1)
    assert.ok(a.x<center.x&&b.x>center.x)
    assert.equal(a.x+b.x,2*center.x)
    assert.equal(a.y+b.y,2*center.y)
    assert.ok(Math.hypot(a.x-center.x,a.y-center.y)<150)
  }
})

test('stations steer identical fighters differently while both advance and attack at any frame rate',()=>{
  function run(upper,rate){
    const fighters=[upper,8-upper].map((cell,i)=>({
      x:-115,y:i*92-46,mon:makeMon(1,5),station:station(cell)
    }))
    const attacks=new Set()
    const sim=new Battle(fighters,[{x:100,y:0,station:station(4),mon:makeMon(0,5)}],
      ()=>true,e=>{if(e.kind==='attack'&&!e.source.side)attacks.add(e.source)},1,()=>.5)
    for(let i=0;i<rate*2;i++)sim.update(1/rate)
    assert.equal(attacks.size,2)
    const [a,b]=sim.fighters
    assert.ok(a.x>-100&&b.x>-100)
    return b.y-a.y
  }
  const aligned=run(1,60)
  assert.ok(aligned>run(7,60)+10)
  assert.equal(aligned,run(1,30))
  assert.equal(aligned,run(1,120))
})
