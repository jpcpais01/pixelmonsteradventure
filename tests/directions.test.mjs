import test from 'node:test'
import assert from 'node:assert/strict'
import {heading,keyboardHeading,stepAngle} from '../src/direction.ts'
test('eight keys and the Shift offset reach all 16 headings',()=>{
  const keys=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
  const all=keys.flatMap(([x,y])=>[false,true].map(off=>heading(keyboardHeading(x,y,off))))
  assert.deepEqual(all,Array.from({length:16},(_,i)=>i))
})
test('stick, AI and effects round to the same heading across north and zero',()=>{
  for(let i=-16;i<32;i++)for(let d of [-.49,0,.49]){
    assert.equal(heading((i+d)*stepAngle),i&15)
  }
})
