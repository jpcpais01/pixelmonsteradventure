import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encodeCloud,decodeCloud,slotKey} from '../src/save.ts'

test('older keepers reset once and the new account campaign round-trips',()=>{
  const save=JSON.stringify({created:true,party:[{id:2,level:5}],xp:600})
  assert.equal(decodeCloud(save),'')
  assert.equal(decodeCloud(encodeCloud(save)),save)
  assert.notEqual(slotKey('a'),slotKey('b'))
  assert.notEqual(slotKey('a'),'wildkin/2/a')
})
test('unrecognized campaigns and damaged records never start an empty campaign',()=>{
  assert.throws(()=>decodeCloud('{"campaign":"future","created":true}'),/invalid/)
  assert.throws(()=>decodeCloud(encodeCloud('{"created":true}')),/invalid/)
  assert.throws(()=>decodeCloud('{'))
})
