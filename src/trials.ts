import {formations,ringSpawn} from './formation'
import {capacity,dailyBoss,bossNames,keepers,arenaLevel,ringCenter,eventScore,settle} from './adventure'
import {awardGear,marketDay} from './gear'
import {makeMon,stats,nameOf,species,type Mon,type Spawn,type Fighter} from './combat'
import {starGate} from './town'
import type {Game} from './game'

// The first three guardians can be challenged with just the starter.
// A guardian has a regional floor. Its level only follows part of the
// party's excess training, so an extra level or teammate always helps.
const floors=[1,2,2,1,4,1,8,9,10,5,6,9,10,11,12,10,13,13,6,7,8,9]
// Area attacks, life drain and repeat guards already scale with the
// size of the opposing team. Single-target moves need more pressure.
const intensity=[1.29,1,1.32,1.72,1,1.63,1.36,1.29,1,1,1.34,1.32,.97,1.2,1.06,1.14,1.39,1,1.46,1,1.38,1.19]
export function guardian(id:number,level:number,n:number){
  const floor=floors[id]
  const size=floor<=1?1:floor<=4?2:floor<=9?3:4
  const rank=Math.max(floor,Math.floor(floor+.66*(level-floor)))
  const force=size+Math.max(0,n-size)*.66
  const base=species[id].base
  const vitality=(1.74+1.39*(force-1))*110/base.hp
  const power=intensity[id]*(1.14+.59*(force-1))*16/base.attack
  return {floor,size,rank,vitality,power}
}
export const atGate=(g:Game)=>Math.hypot(g.hero.x-starGate.x,g.hero.y-starGate.y)<49
export type TrialKind='arena'|'event'|'bond'|'duel'
export type Trial={
  kind:TrialKind,id:number,day:number,home:{x:number,y:number,angle:number},
  team:number[],allies:Spawn[],foes:Spawn[]
}
export function planTrial(g:Game,kind:TrialKind,id=0):Trial|undefined{
  const {save,party}=g,a=save.adventure,day=marketDay()
  const team=g.lineup.filter(i=>party[i].hp>0)
  if(!team.length||g.fight||g.flight)return
  const n=team.length
  const avg=team.reduce((v,i)=>v+party[i].level,0)/n
  // Don't let a late recruit trivialize a trial for a veteran leader.
  const level=Math.round(.65*avg+.35*Math.max(...team.map(i=>party[i].level)))
  let ids:number[],enemyLevel=level,boss:string|undefined
  switch(kind){
    case 'arena':{
      if(g.level<arenaLevel||n<3||n>capacity(g.level))return
      ids=team.map((_,i)=>(day+a.arenaWins*3+i*5)%species.length)
      enemyLevel+=Math.min(1+Math.floor(level/6),Math.floor(a.arenaWins/3))
      break
    }
    case 'duel':{
      const k=keepers[id]
      if(!k||g.pane!==k.panel||g.level<k.level||a.clears&1<<id)return
      ids=k.team;enemyLevel=Math.max(level,Math.ceil(k.level*.54))
      break
    }
    case 'bond':
      if(g.pane!=='starGate'||!atGate(g)||!Number.isInteger(id)||!species[id]||
        !(a.seen&1<<id)||party.some(m=>m.id===id))return
      ids=[id]
      boss='Astral '+species[id].name
      enemyLevel=guardian(id,level,n).rank
      break
    case 'event':
      if(g.level<arenaLevel||day<a.day)return
      id=dailyBoss(day);boss=bossNames[id]
      ids=[id,...team.slice(2).map((_,i)=>(id+2+i*3)%species.length)]
      break
  }
  // Sparring uses fresh copies. Healing and defeat cannot change field HP.
  const lineup=g.lineup
  const allies=team.map(p=>({
    ...ringSpawn(ringCenter,save.formation[lineup.indexOf(p)],-1),
    mon:{...party[p],hp:stats(party[p]).hp}
  }))
  const pattern=formations[kind==='arena'?a.arenaWins%formations.length:0].cells
  const foes:Spawn[]=ids.map((s,i)=>({
    ...ringSpawn(ringCenter,ids.length===1?4:pattern[i],1),
    mon:makeMon(s,enemyLevel),boss:i?undefined:boss
  }))
  if(kind==='bond')foes[0].celestial=guardian(id,level,n)
  const {x,y,angle}=g.hero
  return {kind,id,day,team,allies,foes,home:{x,y,angle}}
}

export function resolveTrial(g:Game,t:Trial,win:boolean,fighters:Fighter[]){
  const {kind,id,day}=t,s=g.save,a=s.adventure
  const notes:string[]=[]
  let coins=0,xp=0,keeperXP=0
  const recruit=(m:Mon)=>{
    g.recruit=g.party.length;g.party.push({...m,baseLevel:m.level})
    a.seen|=1<<id
    g.captureLog.push(nameOf(m)+' recruited')
  }
  if(kind==='event'){
    const boss=fighters.find(f=>f.boss)!
    const remaining=fighters.filter(f=>f.side).reduce((sum,f)=>sum+f.mon.hp,0)
    const total=fighters.filter(f=>f.side).reduce((sum,f)=>sum+f.maxHP,0)
    const alive=fighters.filter(f=>!f.side&&f.mon.hp).length
    const score=eventScore(1-remaining/total,g.time-g.battleStart,alive/t.team.length)
    const reward=settle(a,day,score)
    coins=reward.coins
    notes.push(boss.boss+' · '+score+' points · #'+reward.rank+' of 121',
      coins?'+'+coins+' coins · +'+reward.sigils+' sigils':'No change to daily prizes')
    if(win){
      if(!g.mounts.some(m=>m.id===9)){
        s.stable.push(9)
        notes.push('Briarhorn unlocked · Ground mount')
      }
      const m=g.party.find(m=>m.id===id)
      if(!m)notes.push(a.seen&1<<id?'Recruit '+species[id].name+' at the Star Gate.':'Find '+species[id].name+' in the wild to unlock its Star Gate trial.')
      else if(!m.crowned){m.crowned=true;notes.push(nameOf(m)+' earned the event crown!')}
    }
  }else if(win){
    if(kind==='duel'){
      const k=keepers[id]
      a.clears|=1<<id
      coins=k.coins;xp=Math.round(coins*.5)+25;keeperXP=Math.round(coins*.45)
      notes.push(k.title+' complete · '+awardGear(s.gear,s.character.job,k.slot,k.tier),'Visit '+k.name+' for daily patrols')
    }else if(kind==='bond'){
      // Every bond starts at the original form. Fusion cannot manufacture
      // XP by repeatedly winning a free guardian challenge.
      recruit(makeMon(id))
      notes.push('Lv. 1 · Waiting in reserve')
    }else{
      const n=t.team.length
      a.arenaWins++;a.sigils++
      coins=10*n;xp=18*n+Math.min(120,2*t.foes[0].mon.level);keeperXP=30
      notes.push('Arena win '+a.arenaWins+' · +1 sigil')
    }
  }
  if(!win)notes.push(kind==='bond'?'Train your team and retry the Star Gate for free.':'Your companions left the ring unharmed.')
  return {coins,xp,keeperXP,notes}
}
