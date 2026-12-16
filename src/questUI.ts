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

// A little woodcut in the margin of the page, printed in the inks of the region.
function landscape(region:number){
  const [ink,far,sky,light]=[
    ['#153b40','#516a64','#c38655','#ffe895'],
    ['#462331','#a24e35','#ea8841','#fff29d'],
    ['#192138','#465784','#786699','#faffd6'],
    ['#30263e','#8d5b6d','#ee9b87','#fff5a8'],
    ['#183944','#356269','#65939a','#faf5b5']
  ][region]
  let trees=''
  for(let i=0;i<16;i++){
    const x=6+i*9,h=4+(i*31%13)+Math.max(0,i-10)*3
    trees+=`<path transform="translate(${x} 60) scale(1 ${h/20})" d="M0 -20 4 -11H2L6 -6H4L9 0H-9L-4 -6H-6L-2 -11H-4Z"/>`
  }
  return `<svg class="qArt" viewBox="0 0 140 60" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="${sky}" d="M0 0H140V60H0Z"/>
    <circle cx="97" cy="21" r="13" fill="${light}"/>
    <path fill="${far}" d="M0 32 19 24 31 26 55 11 76 31 85 25 95 33 115 18 123 22 140 8V60H0Z"/>
    <path fill="${light}" opacity=".6" d="M45 18 55 11 65 21 55 16 51 18 53 15ZM108 24 115 18 122 22 115 21Z"/>
    <path fill="${light}" opacity=".45" d="M54 31H82V32H54ZM93 36H125V37H93ZM75 23H101V24H75Z"/>
    <g fill="${ink}"><path d="M0 32 13 34 31 27 64 41 92 43 112 35 123 34 140 24V60H0Z"/>
    <path d="M72 12 76 13 78 16 80 13 85 11 80 15 78 18ZM63 7 67 8 68 10 71 7 74 7 68 12Z"/></g><g fill="#101c27">${trees}</g>
  </svg>`
}

function records(n:number){
  if(!n)return ''
  return `<details class="qArchive"><summary>Completed quests · ${n}</summary>
    ${quests.slice(0,n).reverse().map((q,i)=>`<details><summary>${n-i}. ${q.title}</summary>
      <small>${zones[q.region]}</small><p>${q.story}</p><p>${q.outcome}</p></details>`).join('')}
  </details>`
}

export function questPanel(g:Game):string{
  const state=g.save.quests,q=active(state),done=ready(state)
  const scene=q??quests.at(-1)!
  const count=q?state.index+1:state.index
  const heading=q?'Quest log':'Journey complete'
  const {slot,tier}=scene
  const reward=itemName(g.save.character.job,slot,tier)
  const complete=done||!q
  const info=q?.boss?'Win the encounter with '+q.boss+'.':
    !state.index?'Defeat Gale or use Link to bring it onto your team.':
    'Win the target encounters. Each creature defeated or linked counts.'
  return `<section class="panel frame questLog" role="dialog" aria-modal="true" aria-label="${heading}">
    <button class="close" data-do="close" aria-label="Close quest log">×</button>
    <header><h2>${heading}</h2><span>${campaign} · ${count}/${quests.length}</span></header>
    <div class="qBanner">${landscape(scene.region)}
      <small>${q?zones[q.region]+(q.boss?' · Boss':''):'Epilogue'}</small><h3>${scene.title}</h3>
    </div>
    ${done?`<p class="qStory">${scene.story}</p>`:''}
    <p class="qStory">${complete?scene.outcome:scene.story}</p>
    ${q?`<section class="qObjective ${done?'qDone':''}">
      <div>${done?check:needle}<strong>${done?'Quest complete':q.objective}</strong>
      <small>${state.progress} / ${q.target}</small></div>
      <span class="meter"><span style="width:${100*state.progress/q.target}%"></span></span>
      ${done?'':`<p>${info}</p>`}
    </section>
    <div class="qRewards">
      <small>Rewards</small>
      <div class="qGear qTier${tier}">${pic('reward')}<div><b>${reward}</b><span>${qualities[tier]} · ${slots[slot]}</span></div></div>
      <div class="qPurse"><span>${pic('coin')}${q.coins}</span><span>+${q.xp} Keeper XP</span></div>
    </div>`:`<div class="qFinal">${check} All ${quests.length} quests complete</div>`}
    <footer><button data-do="equipment">Equipment</button>
      <button class="primary" data-do="${q?done?'claimQuest':'trackQuest':'close'}">${q?done?'Claim rewards':'Travel to target':'Explore'}</button>
    </footer>
    ${records(state.index)}
  </section>`
}
