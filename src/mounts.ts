import type {KeeperStats} from './progression'
import type {Adventure} from './adventure'

// Stable keys preserve the training clocks of riders from version 0.11.
// Mounts have no combat ID in the party, HP, attacks or battle XP.
export const stable=[
  {id:3,name:'Skycrest',skill:'Flight',level:2,stat:'agility',description:'Soars over forests, rivers and lava on long journeys.'},
  {id:9,name:'Briarhorn',skill:'Gallop',level:10,stat:'defense',description:'Gallops along trails and over bridges, taking bends at full stride.'}
] as const
export type Mount=typeof stable[number]
export function ridingXP(a:Adventure,m:Mount){
  const minutes=Math.floor((a.rides[m.id]||0)/60000)
  return 40*minutes+600*Math.floor(minutes/30)
}
export const ridingRank=(a:Adventure,m:Mount)=>Math.min(10,1+Math.floor(ridingXP(a,m)/200))
export function mountStats(a:Adventure,m?:Mount):Partial<KeeperStats>{
  return m?{[m.stat]:5+ridingRank(a,m)}:{}
}
export function legacyMounts(data:{stable?:number[],party?:{id:number}[]}){
  const ids=data.stable===undefined?data.party?.map(m=>m.id):data.stable
  return stable.filter(m=>Array.isArray(ids)&&ids.includes(m.id)).map(m=>m.id)
}
