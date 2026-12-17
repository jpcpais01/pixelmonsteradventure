import test from 'node:test'
import {stable,ridingXP,ridingRank} from '../src/mounts.ts'
import assert from 'node:assert/strict'
import {capacity,loadAdventure,tend,rideXP,buyMagic,buyPet,magicOffers,rankFor,prizeFor,rivals,settle,eventScore} from '../src/adventure.ts'
import {Battle,makeMon,stats} from '../src/combat.ts'
import {newGear,owned} from '../src/gear.ts'

test('older collections start in the album and extra support slots follow keeper level',()=>{
  const a=loadAdventure(null,[makeMon(0),makeMon(10)])
  assert.equal(a.seen,1025)
  assert.deepEqual([1,11,12,29,30].map(capacity),[3,3,4,4,5])
  const bad=loadAdventure({guild:99,rides:[-20],sigils:-1,plots:[{crop:8,left:-1}]})
  assert.deepEqual(bad,loadAdventure())
})

test('rides carry partial time over saves independently for each species',()=>{
  const [gale,hart]=stable,a=loadAdventure()
  assert.equal(rideXP(a,gale,59.5),0)
  assert.equal(rideXP(a,hart,5),0)
  const saved=loadAdventure(JSON.parse(JSON.stringify(a)))
  assert.equal(rideXP(saved,gale,.5),40)
  assert.equal(rideXP(saved,gale,1740),29*40+600)
  assert.equal(rideXP(saved,gale,1),0)
  assert.equal(ridingXP(saved,hart),0)
  assert.equal(ridingXP(saved,gale),1800)
  assert.equal(ridingRank(saved,gale),10)
})

test('planting spends coins once, requires victories and grants each harvest once',()=>{
  const a=loadAdventure(),w={potions:0,coins:20,gear:newGear()},party=[makeMon(1)]
  assert.equal(tend(a,0,2,w,party),undefined)
  a.guild=0
  assert.equal(tend(a,1,2,w,party),undefined)
  assert.ok(tend(a,0,2,w,party))
  assert.equal(tend(a,0,-1,w,party),undefined)
  assert.equal(w.coins,10)
  a.plots[0].left=0
  assert.ok(tend(a,0,-1,w,party))
  assert.equal(tend(a,0,-1,w,party),undefined)
  assert.equal(w.potions,1)
  assert.equal(party[0].level,2)
  assert.equal(a.harvests,1)
})

test('buy only seen, unowned companions and cap gear at rank 3',()=>{
  const a=loadAdventure(),party=[],w={potions:0,coins:500,gear:newGear()}
  assert.equal(buyPet(a,w,party,9),false)
  a.seen=1<<9
  assert.ok(buyPet(a,w,party,9))
  w.coins=500
  assert.equal(buyPet(a,w,party,9),false)
  assert.equal(w.coins,500)
  const {slot,tier}=magicOffers(14)[0]
  assert.equal(buyMagic(a,w,1,14,0),undefined)
  a.sigils=15
  for(let i=0;i<4;i++)assert.ok(buyMagic(a,w,1,14,0))
  assert.equal(buyMagic(a,w,1,14,0),undefined)
  assert.equal(w.gear.items[owned(w.gear,slot,tier)].rank,3)
  assert.equal(a.sigils,3)
})

test('daily leaderboard is stable, pays rank differences and rejects duplicate and stale scores',()=>{
  const a=loadAdventure()
  const board=rivals(255)
  assert.deepEqual(board,rivals(255))
  assert.equal(new Set(board.map(r=>r.name)).size,120)
  assert.equal(rankFor(255,board[0].score),2)
  assert.equal(rankFor(255,eventScore(1,2,1)),1)
  const low=settle(a,255,1)
  assert.equal(low.rank,121)
  assert.equal(settle(a,255,1).coins,0)
  const high=settle(a,255,15000)
  assert.equal(low.coins+high.coins,prizeFor(1).coins)
  assert.equal(a.sigils,prizeFor(1).sigils)
  assert.equal(settle(a,255,14000).coins,0)
  assert.equal(settle(a,256,15000).coins,high.coins+low.coins)
  assert.equal(settle(a,255,15000).coins,0)
  for(const [a,b] of [[1,2],[2,3],[3,4],[49,50],[100,101]])assert.ok(prizeFor(a).coins>prizeFor(b).coins)
})

test('the first earned special hits one, two or three distinct opponents with no Lv. 80 unlock',()=>{
  for(const [level,count] of [[19,0],[20,1],[39,1],[40,2],[59,2],[60,3],[80,3]]){
    const hits=new Set()
    const mon=makeMon(1,level)
    const battle=new Battle([{mon,x:-40,y:0}],[-38,0,38].map(y=>({mon:makeMon(5,level),x:50,y})),()=>true,e=>{
      if(e.kind==='damage'&&e.source.mon===mon&&e.source.signature)hits.add(e.target)
    },1,()=>.6)
    for(let i=0;i<300;i++){
      for(const f of battle.fighters)f.mon.hp=stats(f.mon).hp
      battle.update(1/60)
    }
    assert.equal(hits.size,count,'Level '+level)
  }
})
