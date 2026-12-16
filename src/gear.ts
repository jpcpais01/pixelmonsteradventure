/** A piece has one stable inventory index per slot and quality. Appearance and
 * names are derived from the keeper's class, including for migrated saves. */
export type GearItem={slot:number,tier:number,rank:number}
export type Gear={items:GearItem[],equipped:number[]}
export type Wallet={gear:Gear,coins:number,potions:number}
export const slots=['Weapon','Helm','Chestplate','Gloves','Knee guards','Boots','Cape','Amulet']
export const qualities=['Common','Fine','Rare','Epic']
const sets=[
  ['Iron','Roseguard','Lioncrest','Sunforged'],
  ['Apprentice','Frostveil','Moonlit','Starlight'],
  ['Scout','Willow','Foxglove','Evergreen']
]
const pieces=[
  ['Sword','Greathelm','Cuirass','Gauntlets','Poleyns','Sabatons','Mantle','Seal'],
  ['Staff','Hat','Vestments','Gloves','Knee Guards','Boots','Shroud','Pendant'],
  ['Bow','Hood','Jerkin','Grips','Knee Guards','Treads','Cloak','Charm']
]
export const itemName=(job:number,slot:number,tier:number)=>sets[job][tier]+' '+pieces[job][slot]
export const maxRank=3
export const potionCost=20

export function newGear():Gear{
  return {items:[{slot:0,tier:0,rank:0},{slot:2,tier:0,rank:0}],equipped:[0,-1,1,-1,-1,-1,-1,-1]}
}
const basePower=[4,9,16,25]
export function itemPower(item?:GearItem){return item?basePower[item.tier]+item.rank*3:0}
export function gearPower(gear:Gear){
  return gear.equipped.reduce((sum,id)=>sum+itemPower(gear.items[id]),0)
}
export function owned(gear:Gear,slot:number,tier:number){
  return gear.items.findIndex(i=>i.slot===slot&&i.tier===tier)
}
export function awardGear(gear:Gear,job:number,slot:number,tier:number){
  const found=gear.items[owned(gear,slot,tier)]
  if(!found)gear.items.push({slot,tier,rank:0})
  else if(found.rank<maxRank)found.rank++
  return itemName(job,slot,tier)
}
export function equipBest(gear:Gear){
  gear.items.forEach((item,id)=>{
    if(itemPower(item)>itemPower(gear.items[gear.equipped[item.slot]]))gear.equipped[item.slot]=id
  })
}
export function upgradeCost(item:GearItem){return (item.rank+1)*(14+item.tier*7)}
export function upgrade(s:Wallet,id:number){
  const i=s.gear.items[id]
  if(!i||i.rank>=maxRank||s.coins<upgradeCost(i))return false
  s.coins-=upgradeCost(i)
  i.rank++
  return true
}
export function buyPotion(s:Wallet){
  if(s.coins<potionCost)return false
  s.coins-=potionCost;s.potions++
  return true
}

// UTC days keep offline stock stable across time zone and daylight changes.
// Rotate the offers, always including affordable pieces outside the starter kit.
export const marketDay=()=>Math.floor(Date.now()/86400000)
export type Offer=GearItem&{price:number}
export function dailyStock(day=marketDay()):Offer[]{
  const tiers=[0,1,1,2,0,1,2,3],prices=[32,62,132,260]
  return slots.map((_,slot)=>{
    const tier=tiers[(day+slot)&7]
    const n=Math.imul(day*37+slot*47,0x45d9f3b)>>>0
    const price=Math.round(prices[tier]*(.8+(n%41)*.01))
    return {slot,tier,rank:0,price}
  })
}
export function purchase(s:Wallet,offer:Offer,day=marketDay()){
  const {slot,tier,price}=offer,stock=dailyStock(day)[slot]
  if(!stock||stock.tier!==tier||stock.price!==price||s.coins<price||owned(s.gear,slot,tier)>=0)return false
  s.coins-=price
  s.gear.items.push({slot,tier,rank:0})
  return true
}

export function loadGear(value:unknown):Gear{
  if(!value||typeof value!=='object'||!('items' in value)||!('equipped' in value))return newGear()
  const {items,equipped}=value
  if(!Array.isArray(items)||!Array.isArray(equipped)||items.length<2||items.length>slots.length*qualities.length)return newGear()
  const gear:Gear={items:[],equipped:slots.map(()=>-1)}
  for(const item of items){
    if(!item||typeof item!=='object')return newGear()
    const {tier,slot,rank}=item
    if(!Number.isInteger(tier)||!qualities[tier]||!Number.isInteger(slot)||!slots[slot]||
      !Number.isInteger(rank)||rank<0||rank>maxRank||owned(gear,slot,tier)!==-1)return newGear()
    gear.items.push({tier,slot,rank})
  }
  equipped.slice(0,slots.length).forEach((id,slot)=>{
    if(Number.isInteger(id)&&gear.items[id]?.slot===slot)gear.equipped[slot]=id
  })
  return gear
}
