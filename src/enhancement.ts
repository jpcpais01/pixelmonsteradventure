import {ascended,awardXP,stats,totalXP,xpAtLevel,xpNeeded,type Mon,type Path} from './combat.ts'
export {totalXP,xpAtLevel,type Path} from './combat.ts'

export type EnhancementState = {
  party:Mon[]
  /** Species IDs, not indices into the changing party. */
  support:number[]
  xpBank:number
}

export function baseLevel(m:Mon){
  // Before 0.12 saves did not distinguish training from recruitment.
  // All progress on those companions remains available to the player.
  return m.baseLevel===undefined?1:
    Number.isSafeInteger(m.baseLevel)&&m.baseLevel>0?Math.min(m.level,m.baseLevel):m.level
}

function valid(m:Mon){
  return Number.isSafeInteger(m.level)&&m.level>0&&Number.isSafeInteger(m.xp)&&
    m.xp>=0&&m.xp<xpNeeded(m)&&Number.isSafeInteger(totalXP(m))
}

export function earnedXP(m:Mon){
  return valid(m)?totalXP(m)-xpAtLevel(baseLevel(m)):0
}

export function setPath(m:Mon,path:Path){
  if(!ascended(m)||(path!=='Sun'&&path!=='Moon'))return false
  m.path=path
  return true
}

function member(s:EnhancementState,index:number){
  return Number.isInteger(index)&&index>=0?s.party[index]:undefined
}

export function canDonate(s:EnhancementState,index:number,donor:number){
  const recipient=member(s,index),m=member(s,donor)
  return !!recipient&&valid(recipient)&&!!m&&m!==recipient&&donor>0&&
    !s.support.includes(m.id)&&earnedXP(m)>0
}

// Changes outside combat retain the fraction of health remaining. Applying
// the normal reward heal on every reinvestment would turn reset into a way
// to restore a whole team. Neither operation revives a fallen companion.
function healthAfter(before:Mon,after:Mon){
  if(before.hp<=1)return Math.max(0,before.hp)
  const max=stats(after).hp
  return Math.max(1,Math.min(max,Math.floor(before.hp*max/stats(before).hp)))
}

export function resetMon(s:EnhancementState,index:number){
  const m=member(s,index)
  if(!m)return 0
  const amount=earnedXP(m)
  if(!amount||!Number.isSafeInteger(s.xpBank)||s.xpBank<0||!Number.isSafeInteger(s.xpBank+amount))return 0
  const reset={...m,level:baseLevel(m),xp:0}
  m.hp=healthAfter(m,reset)
  m.level=reset.level
  m.xp=0
  if(!ascended(m))delete m.path
  s.xpBank+=amount
  return amount
}

// The preview and both commit paths use the same validated transfer plan.
// Nothing is debited or removed if even one donor is no longer available.
function plan(s:EnhancementState,index:number,donors:readonly number[],amount:number){
  const m=member(s,index)
  if(!m||!valid(m)||!Number.isSafeInteger(amount)||amount<0||
    (amount>0&&(!Number.isSafeInteger(s.xpBank)||amount>s.xpBank)))return
  const unique=new Set(donors)
  if(unique.size!==donors.length)return
  let gain=amount
  for(const donor of unique){
    if(!canDonate(s,index,donor))return
    gain+=earnedXP(s.party[donor])
  }
  if(!gain||!Number.isSafeInteger(totalXP(m)+gain))return
  const after={...m}
  awardXP(after,gain)
  after.hp=healthAfter(m,after)
  return {m,after,gain}
}

export function preview(s:EnhancementState,index:number,donors:readonly number[]=[],amount=0):Mon{
  if(!member(s,index))throw new RangeError('Companion is missing')
  return plan(s,index,donors,amount)?.after??{...s.party[index]}
}

export function investXP(s:EnhancementState,index:number,amount=s.xpBank){
  const transfer=plan(s,index,[],amount)
  if(!transfer)return 0
  Object.assign(transfer.m,transfer.after)
  s.xpBank-=transfer.gain
  return transfer.gain
}

export function fuse(s:EnhancementState,index:number,donors:readonly number[]){
  const transfer=plan(s,index,donors,0)
  if(!transfer)return 0
  Object.assign(transfer.m,transfer.after)
  for(const donor of [...donors].sort((a,b)=>b-a))s.party.splice(donor,1)
  return transfer.gain
}
