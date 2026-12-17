import {capacity,dailyBoss,bossNames,keepers,arenaLevel,ringCenter,eventScore,settle} from './adventure'
import {awardGear,marketDay} from './gear'
import {makeMon,stats,nameOf,species,type Mon,type Spawn,type Fighter} from './combat'
import type {Game} from './game'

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
      if(!species[id]||!(a.seen&1<<id)||party.some(m=>m.id===id))return
      ids=[id,...team.slice(2).map((_,i)=>(id+2+i*3)%species.length)]
      enemyLevel+=1
      break
    case 'event':
      if(g.level<arenaLevel||day<a.day)return
      id=dailyBoss(day);boss=bossNames[id]
      ids=[id,...team.slice(2).map((_,i)=>(id+2+i*3)%species.length)]
      break
  }
  const position=(i:number,size:number,side:number)=>({
    x:ringCenter.x+side*(52+Math.abs(i-(size-1)/2)*15),
    y:ringCenter.y+(i-(size-1)/2)*44
  })
  // Sparring uses fresh copies. Healing and defeat cannot change field HP.
  const allies=team.map((p,i)=>({...position(i,n,-1),mon:{...party[p],hp:stats(party[p]).hp}}))
  const foes=ids.map((s,i)=>({...position(i,ids.length,1),mon:makeMon(s,enemyLevel),boss:i?undefined:boss}))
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
      if(!m)recruit({...makeMon(id,4),crowned:true})
      else if(!m.crowned){m.crowned=true;notes.push(nameOf(m)+' earned the event crown!')}
    }
  }else if(win){
    if(kind==='duel'){
      const k=keepers[id]
      a.clears|=1<<id
      coins=k.coins;xp=coins+60;keeperXP=coins
      notes.push(k.title+' complete · '+awardGear(s.gear,s.character.job,k.slot,k.tier),'Visit '+k.name+' for daily patrols')
    }else if(kind==='bond'){
      recruit(makeMon(id,Math.max(1,t.foes[0].mon.level-1)))
      xp=75;keeperXP=50
    }else{
      const n=t.team.length
      a.arenaWins++;a.sigils++
      coins=10*n;xp=50*n+Math.min(300,5*t.foes[0].mon.level);keeperXP=75
      notes.push('Arena win '+a.arenaWins+' · +1 sigil')
    }
  }
  if(!win)notes.push('Your companions left the ring unharmed.')
  return {coins,xp,keeperXP,notes}
}
