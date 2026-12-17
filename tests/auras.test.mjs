import {test} from 'node:test'
import assert from 'node:assert/strict'
import {auraCatalog,loadAuras,auraOffer,equipAura,auraStats,rarityOf,rarityNames} from '../src/auras.ts'
import {species} from '../src/combat.ts'

const wallet=()=>({
  auras:loadAuras(),coins:50,wins:0,party:[{crowned:false}],
  adventure:{arenaWins:0,patrols:[{completed:-1}]}
})
const fromDate=date=>Date.parse(date+'T00:00:00Z')/86400000
const reward=source=>auraCatalog.findIndex(a=>a.source===source)

test('Each creature tier maps to a ground effect of its own rank',()=>{
  const ranks=species.map((_,i)=>rarityOf(i))
  assert.equal(new Set(ranks).size,rarityNames.length)
  for(const rank of ranks)assert.equal(auraCatalog[rank].tier,rank)
})

test('Aura ownership is permanent and only the active bonus applies',()=>{
  const s=wallet()
  assert.equal(equipAura(s,2),false)
  assert.equal(equipAura(s,1),true)
  assert.equal(s.coins,0)
  assert.equal(equipAura(s,1),false)
  assert.deepEqual(auraStats(s.auras),{stamina:3})
  s.coins=240
  assert.ok(equipAura(s,2))
  assert.deepEqual(auraStats(s.auras),{agility:5,stamina:2})
  assert.ok(equipAura(s,0))
  assert.deepEqual(auraStats(s.auras),{})
  s.auras=loadAuras(JSON.parse(JSON.stringify(s.auras)))
  assert.ok(equipAura(s,1))
  assert.equal(s.coins,0)
  assert.deepEqual(s.auras.owned,[0,1,2])
})

test('Forged selections, unknown and preview-only designs cannot be equipped',()=>{
  const premium=reward('premium')
  const s=wallet()
  assert.equal(equipAura(s,premium),false)
  assert.equal(equipAura(s,200),false)
  assert.equal(equipAura(s,'1'),false)
  assert.deepEqual(loadAuras({owned:[0,0,-1,'1',premium,80],equipped:2}),s.auras)
  assert.deepEqual(loadAuras({owned:{},equipped:1}),s.auras)
})

test('Holiday and daily claims use UTC day boundaries and remain wearable afterwards',()=>{
  const s=wallet(),daily=reward('patrol'),festive=reward('festival')
  const first=fromDate('2026-12-15'),last=fromDate('2027-01-07')
  assert.equal(equipAura(s,festive,first-1),false)
  assert.equal(auraOffer(s,festive,first).ready,true)
  assert.equal(auraOffer(s,festive,last+1).ready,false)
  assert.ok(equipAura(s,festive,last))
  s.adventure.patrols[0].completed=last
  assert.equal(equipAura(s,daily,last+1),false)
  assert.ok(equipAura(s,daily,last))
  assert.ok(equipAura(s,festive,last+1))
  assert.ok(equipAura(s,daily,last+2))
})

test('Achievements, arena wins and boss crowns unlock independent rewards',()=>{
  const s=wallet()
  const ids=['wins','arena','boss'].map(reward)
  for(const i of ids)assert.equal(equipAura(s,i),false)
  s.wins=30;s.adventure.arenaWins=10;s.party[0].crowned=true
  for(const i of ids)assert.ok(equipAura(s,i))
  assert.equal(s.coins,50)
})
