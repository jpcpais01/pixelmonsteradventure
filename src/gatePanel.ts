import type {Game} from './game'
import {species,stats} from './combat'
import {guardian,planTrial} from './trials'
import './starGate.css'

export function gatePanel(g:Game){
  const found=species.map((_,i)=>i).filter(i=>g.save.adventure.seen&1<<i)
  const open=found.filter(i=>!g.party.some(m=>m.id===i))
    .sort((a,b)=>guardian(a,1,1).floor-guardian(b,1,1).floor)
  const id=open.includes(g.guardianId)?g.guardianId:open[0]
  const trial=planTrial(g,'bond',id)
  const title='<h2>Star Gate</h2><button class="close" aria-label="Close" data-do="close">×</button>'
  const frame=(body:string)=>`<section class="panel frame starGate" role="dialog" aria-modal="true" aria-label="Star Gate">${title}${body}</section>`
  if(!trial){
    const message=open.length?'Restore a companion at the inn to enter.':found.length===species.length?
      'Every guardian has joined you.':'Explore the wilds to discover a creature. Return here to challenge its Astral form.'
    return frame(`<div class="gateEmpty"><i data-pic="celestial"></i><p>${message}</p><button class="primary" data-do="journal">Creature album</button></div>`)
  }
  const boss=trial.foes[0],a=species[id],{size,floor}=guardian(id,1,1)
  const health=Math.round(stats(boss.mon).hp*boss.celestial!.vitality)
  const row=open.map(i=>`<button data-do="adv:select:${i}" aria-pressed="${id===i}" aria-label="${species[i].name}" title="${species[i].name}"><i data-pic="face${i}"></i></button>`).join('')
  return frame(`<div class="gateLayout">
    <div class="gatePortrait">
      <canvas data-vault width="336" height="320"></canvas>
      <canvas width="240" height="168" data-actor="${id}" data-evo></canvas>
      <div><strong>${boss.boss}</strong><span>Lv. ${boss.mon.level} &nbsp; · &nbsp; ${a.type} &nbsp; · &nbsp; ${health} HP</span></div>
    </div>
    <div class="gateDetail">
      <div class="gateHeading"><h3>Guardians</h3><span>${found.length} / ${species.length} seen</span></div>
      <div class="gateList">${row}</div>
      <p>Win to recruit <b>${a.name}</b> at Lv. 1. Your team enters at full health. Retries are free.</p>
      <div class="gateTip">Recommended &nbsp;·&nbsp; ${size} fighter${size===1?'':'s'} at Lv. ${floor}+</div>
      <div class="gateActions"><button data-do="party">Team · ${trial.team.length}</button><button class="primary" data-do="adv:bond:${id}">Challenge</button></div>
    </div>
  </div>`)
}
