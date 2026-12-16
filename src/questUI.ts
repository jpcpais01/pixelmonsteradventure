import type {Game} from './game'
import {active,campaign,quests,ready} from './quests'
import {itemName,qualities,slots} from './gear'
import {zones} from './world'
import './quests.css'

const pic=(name:string)=>`<i data-pic="${name}" aria-hidden="true"></i>`
const needle='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 7 15 1 9 15 7 9z"/><path fill="#876843" d="M7 9 15 1 9 15z"/></svg>'
const check='<svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>'

export function tracker(g:Game):string{
  const state=g.save.quests,q=active(state)
  if(!q)return `<button class="qTracker frame qEnd" data-do="quests" title="Quest log">${pic('scroll')} Quest log ${check}</button>`
  const done=ready(state)
  const label=done?'Read the outcome and claim rewards':'Travel to the quest target in '+zones[q.region]
  const count=state.progress+'/'+q.target
  return `<div class="qTracker frame ${done?'qDone':''}" role="group" aria-label="Current quest">
    <button class="qScroll" data-do="quests" title="Quest log (Q)" aria-label="Open quest log">${pic('scroll')}</button>
    <button class="qTrack" data-do="trackQuest" aria-label="${q.title}. ${label}. ${count}" title="${label}">
      <strong>${done?'Claim rewards':q.title}</strong>
      <span class="qMark">${done?check:needle}</span>
      <span class="qGoal">${done?'Quest complete':q.objective}</span><small>${count}</small>
    </button>
  </div>`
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
  const objective=q.boss?'Defeat '+q.boss:!i?'Defeat or link with Gale':q.objective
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
        <strong>${done?'Quest complete':objective}</strong><small>${zones[q.region]}</small></div>
        <b>${state.progress} <span>/</span> ${q.target}</b>
        <span class="qProgress" style="width:${100*state.progress/q.target}%"></span></div>
      <footer>
        <div class="qRewards"><span class="qGear tier${tier}">${pic('reward')}</span>
          <div><strong title="${qualities[tier]} · ${slots[slot]}">${reward}</strong>
          <div class="qPurse">${pic('coin')}${q.coins}<span>+${q.xp} XP</span></div></div></div>
        <button class="primary" data-do="${done?'claimQuest':'trackQuest'}">${done?'Claim rewards':'Travel to target'}${done?check:needle}</button>
      </footer>`}
    </div>
  </section>`
}
