import type {KeeperStats} from './progression'
import {marketDay} from './gear.ts'
import {paintAura} from './auraArt.ts'

export const rarityNames=['Basic','Common','Uncommon','Rare','Epic','Legendary']
export const rarityColors=['#d0e0e5','#85f6aa','#75d4ff','#c6a1ff','#ff997d','#ffdc72']
const speciesRanks=[0,0,0,1,2,1,2,2,3,2,3,3,4,4,3,2,5,5,3,4,4,5]
export function rarityOf(id:number):number{
  return speciesRanks[id]??0
}

type Source='starter'|'coins'|'patrol'|'wins'|'arena'|'festival'|'boss'|'premium'
export type Aura={
  name:string
  tier:number
  color:string
  accent:string
  source:Source
  stats:Partial<KeeperStats>
  price?:number
}
// Indices are serialized. New designs go at the end of the catalog.
export const auraCatalog:Aura[]=[
  {name:'First Light',tier:0,color:'#abdce0',accent:'#ffffff',source:'starter',stats:{}},
  {name:'Clover',tier:1,color:'#57ed8b',accent:'#ecff79',source:'coins',price:50,stats:{stamina:3}},
  {name:'Seafoam',tier:2,color:'#2cbbff',accent:'#92fff5',source:'coins',price:240,stats:{agility:5,stamina:2}},
  {name:'Violet Hour',tier:3,color:'#ad6cff',accent:'#ffb4f9',source:'coins',price:680,stats:{power:8,agility:4}},
  {name:'Emberstorm',tier:4,color:'#ff5d43',accent:'#ffda66',source:'wins',stats:{power:11,defense:6}},
  {name:'Sunkeeper',tier:5,color:'#ffbc3d',accent:'#fff7a4',source:'boss',stats:{defense:13,stamina:10}},
  {name:'Wayfinder',tier:2,color:'#49e3bc',accent:'#beffed',source:'patrol',stats:{defense:6,agility:2}},
  {name:'Royal Oath',tier:4,color:'#dc539d',accent:'#ffdb9c',source:'arena',stats:{agility:10,power:7}},
  {name:'Snowfall',tier:3,color:'#689aff',accent:'#edffff',source:'festival',stats:{stamina:8,defense:4}},
  {name:'Starforge',tier:5,color:'#ff7cf6',accent:'#72fffb',source:'premium',stats:{power:12,agility:11}}
]

export type AuraState={owned:number[],equipped:number}
export function loadAuras(raw?:unknown):AuraState{
  const saved=raw as Partial<AuraState>|undefined
  const owned=[0]
  if(Array.isArray(saved?.owned)){
    for(const id of saved.owned){
      if(Number.isInteger(id)&&auraCatalog[id]&&auraCatalog[id].source!=='premium'&&!owned.includes(id))owned.push(id)
    }
  }
  const equipped=saved?.equipped??0
  return {owned,equipped:owned.includes(equipped)?equipped:0}
}
export function auraStats(state:AuraState):Partial<KeeperStats>{
  return state.owned.includes(state.equipped)?auraCatalog[state.equipped]?.stats??{}:{}
}

type KeeperSave={
  auras:AuraState
  coins:number
  wins:number
  party:{crowned?:boolean}[]
  adventure:{arenaWins:number,patrols:{completed:number}[]}
}

// Patrols use the same UTC day as the rest of the world. Once claimed,
// time-limited auras can be worn even when their window closes.
export function auraOffer(s:KeeperSave,id:number,day=marketDay()){
  if(!Number.isInteger(id))return
  const item=auraCatalog[id]
  if(!item)return
  const owned=s.auras.owned.includes(id)
  const equipped=s.auras.equipped===id
  const price=item.price??0
  let ready=false,source='',hint=''
  switch(item.source){
    case 'starter':
      source='Starting gift';hint='Every keeper begins with this aura.';ready=true
      break
    case 'coins':
      source='Aura shop';hint=price.toLocaleString('en-US')+' coins'
      ready=s.coins>=price
      if(!owned&&!ready)hint+=' · Need '+(price-s.coins)+' more'
      break
    case 'patrol':
      source='Daily patrol';hint='Complete a patrol and claim before midnight UTC.'
      ready=s.adventure.patrols.some(p=>p.completed===day)
      break
    case 'wins':
      source='Achievement';hint='Win 30 wild battles · '+Math.min(30,s.wins)+' / 30'
      ready=s.wins>=30
      break
    case 'arena':
      source='Arena';hint='Win 10 arena battles · '+Math.min(10,s.adventure.arenaWins)+' / 10'
      ready=s.adventure.arenaWins>=10
      break
    case 'festival':{
      const date=new Date(day*86400000),md=(date.getUTCMonth()+1)*100+date.getUTCDate()
      source='Winter festival';hint='Free from Dec 15 through Jan 7 each year (UTC).'
      ready=md>=1215||md<=107
      break
    }
    case 'boss':
      source='Daily boss';hint='Earn a crown by defeating a daily boss.'
      ready=s.party.some(m=>m.crowned)
      break
    case 'premium':
      source='Premium';hint='Preview only. Purchases are unavailable.'
      break
  }
  return {ready:!equipped&&(owned||ready),owned,equipped,price:owned?0:price,source,hint}
}

// Recheck eligibility on the transaction itself, including across UTC midnight.
export function equipAura(s:KeeperSave,id:number,day?:number){
  const offer=auraOffer(s,id,day)
  if(!offer?.ready)return false
  if(!offer.owned){
    s.coins-=offer.price
    s.auras.owned.push(id)
  }
  s.auras.equipped=id
  return true
}

export function drawAura(p:CanvasRenderingContext2D,x:number,y:number,scale:number,time:number,actorId:number,equipped:number,low:boolean,battle:boolean){
  const id=actorId===-1&&auraCatalog[equipped]?equipped:rarityOf(actorId)
  paintAura(p,x,y,scale,time,id,auraCatalog[id],low,battle)
}
