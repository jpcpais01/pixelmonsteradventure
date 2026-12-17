import assert from 'node:assert/strict'
import {saveKey} from '../src/save.ts'

const previous=JSON.stringify({
  created:true,character:{name:'Legacy',job:1},xp:2100,party:[{id:5,level:25}],support:[2],
  coins:3100,potions:20,wins:52,quests:{index:7,progress:1},gear:{items:[{slot:2,tier:3,rank:3}]},
  survey:15,lights:7,loot:[2,3],defeated:[5],pos:{x:1153,y:8},time:200,mountId:5,
  adventure:{arenaWins:10,sigils:42,guild:2,harvests:4,rides:[30]},slowBattle:true
})
const audio=JSON.stringify({music:{enabled:false,level:25},footsteps:false})
export function previousState(url){
  return {cookies:[],origins:[{origin:new URL(url).origin,localStorage:[
    {name:'wildkin/1',value:previous},{name:'wildkin/audio',value:audio}
  ]}]}
}

export async function assertFreshStart(page,profile=saveKey){
  const {old,mix,save}=await page.evaluate(key=>({
    old:localStorage['wildkin/1'],mix:localStorage['wildkin/audio'],save:JSON.parse(localStorage[key])
  }),profile)
  assert.equal(old,previous)
  assert.equal(mix,audio)
  assert.equal(save.slowBattle,true)
  assert.notEqual(save.character.name,'Legacy')
  assert.deepEqual([save.xp,save.coins,save.potions,save.wins,save.survey,save.lights],[0,60,3,0,0,0])
  assert.deepEqual([save.party,save.support,save.loot,save.defeated],[[],[],[],[]])
  assert.deepEqual(save.quests,{index:0,progress:0})
  assert.deepEqual(save.pos,{x:0,y:0})
  assert.deepEqual(save.talents,[])
  assert.equal(save.mountId,undefined)
  assert.ok(save.gear.items.every(item=>item.tier===0 && item.rank===0))
  const a=save.adventure
  assert.deepEqual([a.arenaWins,a.sigils,a.guild,a.harvests],[0,0,-1,0])
  assert.ok(a.rides.every(x=>x===0))
}
