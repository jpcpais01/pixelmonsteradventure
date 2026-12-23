import {test} from 'node:test'
import assert from 'node:assert/strict'
import {packet,receive,walkVisitors} from '../src/visitors.ts'

const body={x:22,y:7,angle:18*Math.PI+.4}
const g={hero:body,pet:{...body,x:43,angle:-24*Math.PI-.72},level:3,
  save:{character:{name:'Lyra',job:1,style:2,hair:1,skin:0},gear:{equipped:Array(8).fill(-1),items:[]}},
  party:[{id:2,level:3}]}
const send=()=>({sid:'friend',...packet(g,0)})
test('turning repeatedly never hides a keeper or follower, including older clients',()=>{
  const data=send()
  assert.equal(data.pose,'22,7,40,43,7,-72,0')
  const v=receive(undefined,data,0)
  assert.equal(v.ta,.4)
  assert.equal(v.pa,-.72)
  const legacy=receive(v,{...data,pose:'22,7,6324,43,7,-6355,0'},0)
  assert.equal(legacy,v)
  assert.ok(Math.abs(legacy.ta-.408)<.001)
  for(const pose of ['1901,7,40,43,7,-72,0','22,7,40,43,7,-72,3','22,7,NaN,43,7,-72,0']){
    assert.equal(receive(v,{...data,pose},0),undefined)
  }
})
test('movement packets reuse appearance and smooth over frame rates, warps do not add strides',()=>{
  for(const hz of [30,60,120]){
    const v=receive(undefined,send(),0),gear=v.gear,visitors=new Map([[0,v]])
    receive(v,{...send(),pose:'42,7,314,63,7,0,0'},0)
    assert.equal(v.gear,gear)
    for(let i=0;i<hz/5;i++)walkVisitors(visitors,1/hz)
    assert.ok(Math.abs(v.x-(42-20*3.6*Math.exp(-2.6)))<.001)
    assert.ok(Math.abs(v.pet.x-v.x-21)<.001)
    const stride=v.distance
    v.tx=900;walkVisitors(visitors,1/hz)
    assert.equal(v.x,900)
    assert.equal(v.moving,false)
    assert.equal(v.distance,stride)
  }
})
