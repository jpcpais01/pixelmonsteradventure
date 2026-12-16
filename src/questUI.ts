import {nameOf,travelSkill} from './combat'
import {signals,nextSignal,signalCount,prize,coastPacks} from './coastStory'
import {type Game,lighthouseDoor} from './game'
import {active,campaign,quests,ready,bossReady} from './quests'
import {itemName,qualities,slots} from './gear'
import {dist,zones} from './world'
import './quests.css'

const pic=(name:string)=>`<i data-pic="${name}" aria-hidden="true"></i>`
const needle='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 7 15 1 9 15 7 9z"/><path fill="#876843" d="M7 9 15 1 9 15z"/></svg>'
const check='<svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>'

export function tracker(g:Game):string{
  const state=g.save.quests,q=active(state)
  if(g.area===5&&g.save.lights!==15&&!g.questReady&&!g.wild.some(w=>w.home.x>900&&q?.groups.includes(w.group))){
    const lit=g.save.lights,node=signals[nextSignal(lit)]
    return `<div class="qTracker frame" role="group" aria-label="Sunspire Coast">
      <button class="qScroll" data-do="coast" title="Beacon quest" aria-label="Open beacon quest">${pic('scroll')}</button>
      <button class="qTrack" data-do="${node?'followSignal':'coast'}" title="${node?'Travel to '+node.name:'Restore the lighthouse'}">
        <strong>The Last Light</strong><span class="qMark">${needle}</span>
        <span class="qGoal">${node?.name??'Lighthouse'}</span><small>${signalCount(lit)}/3</small>
      </button></div>`
  }
  if(!q)return `<button class="qTracker frame qEnd" data-do="quests" title="Quest log">${pic('scroll')} Quest log ${check}</button>`
  const done=ready(state)
  const label=done?'Read the outcome and claim rewards':'Travel to '+g.questPlace
  const count=state.progress+'/'+q.target
  return `<div class="qTracker frame ${done?'qDone':''}" role="group" aria-label="Current quest">
    <button class="qScroll" data-do="quests" title="Quest log (Q)" aria-label="Open quest log">${pic('scroll')}</button>
    <button class="qTrack" data-do="trackQuest" aria-label="${q.title}. ${label}. ${count}" title="${label}">
      <strong>${done?'Claim rewards':q.title}</strong>
      <span class="qMark">${done?check:needle}</span>
      <span class="qGoal">${done?'Quest complete':bossReady(state)?'Face '+q.boss:q.objective}</span><small>${count}</small>
    </button>
  </div>`
}

function travelLabel(mount:ReturnType<Game['carrier']>){
  return mount?(travelSkill(mount)==='Flight'?'Fly with ':'Ride ')+nameOf(mount):'Travel to target'
}
const pad=(n:number)=>String(n).padStart(2,'0')
const close='<button class="close" data-do="close" aria-label="Close quest log">×</button>'

export function questPanel(g:Game,archive=false,reading?:number):string{
  const state=g.save.quests,current=active(state)
  if(archive){
    return `<section class="panel frame archive" role="dialog" aria-modal="true" aria-label="Quest archive">${close}
      <h2>${campaign}</h2><p>${state.index} of ${quests.length} chapters complete</p>
      <div>${quests.slice(0,state.index).map((q,i)=>`<button data-do="chapter${i}"><span>${pad(i+1)}</span>
        <strong>${q.title}</strong><small>${zones[q.region]}</small>${check}</button>`).join('')}</div>
      <footer><button data-do="quests">${current?'Current quest':'Epilogue'}</button></footer></section>`
  }
  const done=ready(state),history=reading!==undefined&&reading<state.index
  const i=history?reading:Math.min(state.index,quests.length-1)
  const q=quests[i],epilogue=!history&&!current
  const {slot,tier}=q,reward=itemName(g.save.character.job,slot,tier)
  const label=history?'Completed chapter':epilogue?'Epilogue':done?'Quest complete':q.boss?'Boss quest':'Story quest'
  const objective=bossReady(state)?'Defeat '+q.boss:!i?'Defeat or link with Gale':q.objective
  const destination=done?zones[q.region]:g.questPlace
  const detail=done||!i||bossReady(state)?destination:destination+' · '+(q.boss?'Patrols before '+q.boss:'Win at each marked site')
  return `<section class="panel frame questLog" role="dialog" aria-modal="true" aria-label="${q.title}">${close}
    <div class="qBanner">
      <div class="qArt" data-chapter="${i}"></div>
      ${state.index?`<button data-do="archive" class="qIndex" title="Completed chapters">${pic('book')} Chapters</button>`:''}
      <div class="qHeading"><small>${label} &nbsp;·&nbsp; ${pad(i+1)} / ${quests.length}</small>
      <h2>${epilogue?'All safely home':q.title}</h2></div>
    </div>
    <div class="qPage">
      <p class="qStory">${!history&&(done||epilogue)?q.outcome:q.story}</p>
      ${history?`<p class="qStory outcome">${q.outcome}</p>`:''}
      ${history||epilogue?`<footer><small>${campaign}</small><button class="primary" data-do="${history?'quests':'close'}">
        ${history?current?'Current quest':'Epilogue':'Explore'}</button></footer>`:
      `<div class="qObjective ${done?'qDone':''}"><span class="qSigil">${done?check:needle}</span><div>
        <strong>${done?'Quest complete':objective}</strong><small>${detail}</small></div>
        <b>${state.progress} <span>/</span> ${q.target}</b>
        <span class="qProgress" style="width:${100*state.progress/q.target}%"></span></div>
      <footer>
        <div class="qRewards"><span class="qGear tier${tier}">${pic('reward')}</span>
          <div><strong title="${qualities[tier]} · ${slots[slot]}">${reward}</strong>
          <div class="qPurse">${pic('coin')}${q.coins}<span>+${q.xp} XP</span></div></div></div>
        <button class="primary" data-do="${done?'claimQuest':'trackQuest'}">${done?'Claim rewards':travelLabel(g.carrier(g.questTarget))}${done?check:needle}</button>
      </footer>`}
    </div>
  </section>`
}

export function coastPanel(g:Game){
  const lit=g.save.lights,done=lit===15,here=dist(g.hero,lighthouseDoor)<49
  const node=signals[nextSignal(lit)],light=!node&&here
  const reward=itemName(g.save.character.job,prize.slot,prize.tier)
  const story=done?'Each night the lighthouse sweeps the strait. The fishing boats have begun sailing home again.':
    node?'A storm scattered the lighthouse fire into three beacons. Defeat or link with the creatures guarding each flame to rekindle it.':
    'Three flames burn along the coast. Carry their light to the lantern room before the fleet sails home.'
  return `<section class="panel frame questLog" role="dialog" aria-modal="true" aria-label="The Last Light">${close}
    <div class="qBanner">
      <div class="qArt" data-chapter="16"></div>
      <button data-do="quests" class="qIndex">${pic('book')} Story</button>
      <div class="qHeading"><small>Sunspire Coast &nbsp;·&nbsp; ${done?'Completed':'Side quest'}</small><h2>The Last Light</h2></div>
    </div>
    <div class="qPage">
      <p class="qStory">${story}</p>
      <div class="qObjective ${node?'':'qDone'}"><span class="qSigil">${node?needle:check}</span>
        <div><strong>${node?'Light the beacon at '+node.name:done?'Lighthouse restored':light?'Rekindle the lantern':'Visit the lighthouse'}</strong>
        <small>${node?'Guardians · Lv. '+coastPacks.find(a=>a[0]===node.group)![3]:'Sunspire Coast'}</small></div>
        <b>${signalCount(lit)} <span>/</span> 3</b>
        <span class="qProgress" style="width:${100*signalCount(lit)/3}%"></span></div>
      <footer>
        <div class="qRewards"><span class="qGear tier3">${pic('capePrize')}</span>
          <div><strong>${reward}</strong><div class="qPurse">${pic('coin')}${prize.coins}<span>+${prize.xp} XP</span></div></div></div>
        <button class="primary" data-do="${done?'close':'followSignal'}">${done?'Explore':light?'Light the tower':travelLabel(g.carrier(g.signalTarget))}${done?check:needle}</button>
      </footer>
    </div>
  </section>`
}
