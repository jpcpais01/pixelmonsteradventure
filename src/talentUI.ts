import {branches,tree,nextTalent,type Talent} from './talents'
import {jobs,progressOf} from './progression'
import {spellInfo} from './keeper'
import {gearPower} from './gear'
import type {Game} from './game'
import './talentUI.css'

const pic=(name:string)=>`<i data-pic="${name}" aria-hidden="true"></i>`
const emblem=(id:number)=>pic('talent'+id)
const points=(n:number)=>n+(n===1?' point':' points')
const iconForStat:Record<string,string>={power:'sword',stamina:'leaf',agility:'run',defense:'earth'}

function keeper(g:Game,scene:number){
  const s=g.save,{job,name}=s.character,power=gearPower(s.gear)
  const xp=progressOf(s.xp),stats=g.keeperStats(power)
  return `<aside class="keeperSheet">
    <div class="scenic" data-land="${scene}"><canvas width="240" height="168" data-actor="-1" aria-hidden="true"></canvas></div>
    <div class="keeperIdentity"><h2>${name}</h2><small>${jobs[job]} · Lv. ${xp.level}</small></div>
    <div class="keeperProgress">
      <span class="meter energy"><span style="width:${100*xp.current/xp.needed}%"></span></span>
      <span>${xp.current} / ${xp.needed} XP</span><span>${s.wins} wins</span>
    </div>
    <dl>${Object.entries(stats).map(([k,v])=>`<div><dt>${pic(iconForStat[k])}${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <nav>
      <button data-do="equipment">${pic('equipment')}Equipment <small>+${power}</small></button>
      <button data-do="auras">Auras</button>
      <button data-do="spells">${pic('link')}Auto spells</button>
    </nav>
  </aside>`
}

const state=(g:Game,node:Talent)=>g.save.talents.includes(node.id)?'Learned':
  g.canLearn(node.id)?'Available':'Locked'

function talentNode(g:Game,t:Talent,active:boolean){
  const status=state(g,t)
  const complete=status==='Learned'
  const connected=t.requires!==null&&g.save.talents.includes(t.requires)
  return `<button data-do="talent${t.id}" aria-pressed="${active}"
    aria-label="${t.name} · Level ${t.level} · ${status}" title="${t.name}"
    data-status="${status}" class="talentNode ${connected?'lit':''}">
    <span>${emblem(t.id)}${complete?'<b>✓</b>':status==='Locked'?'<b class="locked"></b>':''}</span>
    <em>${t.name}</em>
  </button>`
}

function graph(g:Game,chosen:Talent){
  const job=g.save.character.job,nodes=tree(job)
  return `<div class="talentGraph">
    <span class="tierTitle">Lv.</span>
    ${branches(job).map((name,col)=>`<h3 class="branch${col}">${name}</h3>`).join('')}
    ${nodes.map(t=>(t.branch===0?`<span class="talentLevel">${t.level}</span>`:'')+talentNode(g,t,t===chosen)).join('')}
  </div>`
}

function information(g:Game,t:Talent,confirming:boolean){
  const s=g.save,status=state(g,t)
  const spell=t.spell&&spellInfo[t.spell]
  const missing=t.requires!==null&&!s.talents.includes(t.requires)
  const needsLevel=t.level>g.level
  const next=nextTalent(g.level)
  const hint=next?'Next point at Lv. '+next:'All points earned'
  const kind=t.stats?'Attribute':spell?spell.name+' upgrade':'Passive'
  const detail=missing?'Requires '+tree(s.character.job)[t.requires!].name:
    needsLevel?'Unlocks at Lv. '+t.level:status==='Locked'?'No points left':status
  const count=s.talents.length
  return `<aside class="talentDetail branch${t.branch}" aria-live="polite">
    <div class="talentArt">${emblem(t.id)}</div>
    <div class="talentText">
      <small>${kind} · Lv. ${t.level}</small>
      <h3>${t.name}</h3>
      <p>${t.description}</p>
      ${t.spell&&!s.spells.includes(t.spell)?`<button class="missingSpell" data-do="spells">Equip ${spellInfo[t.spell].name} to use ›</button>`:''}
    </div>
    <div class="talentActions">
      ${confirming?`<p>Refund all ${points(count)}?</p><div>
        <button data-do="cancelReset">Cancel</button><button data-do="resetTalents" class="primary">Refund</button>
      </div>`:`
      ${status==='Available'?`<button class="primary" data-do="learnTalent">Learn · 1 point</button>`:
        missing?`<button data-do="required${t.requires}" class="prerequisite">${detail} ›</button>`:
        `<strong data-status="${status}">${status==='Learned'?'✓ ':''}${detail}</strong>`}
      <small>${hint}</small>
      <button data-do="confirmReset" ${!count||g.fight?'disabled':''}>Reset for free</button>`}
    </div>
  </aside>`
}

export class TalentMenu{
  private selected?:number
  private confirming=false
  open(g:Game){
    this.selected=tree(g.save.character.job).find(t=>g.canLearn(t.id))?.id??g.save.talents.at(-1)
    this.confirming=false
  }
  panel(g:Game,scene:number){
    const t=tree(g.save.character.job)[this.selected??0]
    return `<section class="panel frame talentMenu" role="dialog" aria-modal="true" aria-label="Character and talents">
      <button type="button" class="close" aria-label="Close" data-do="close">×</button>
      ${keeper(g,scene)}
      <header><h2>Talent tree</h2><span>${pic('celestial')}${points(g.talentPoints)} available</span></header>
      ${graph(g,t)}${information(g,t,this.confirming)}
    </section>`
  }
  action(g:Game,action:string){
    if(action==='learnTalent'){
      if(!g.learnTalent(this.selected??0))return true
    }else if(action==='resetTalents'&&this.confirming){
      if(g.resetTalents())this.open(g)
    }else if(action==='confirmReset'||action==='cancelReset'){
      this.confirming=action==='confirmReset'
      g.render()
      return true
    }else if(/^(talent|required)\d+$/.test(action)){
      const id=Number(action.replace(/^\D+/,''))
      if(!tree(g.save.character.job)[id])return true
      this.selected=id
    }else return false
    this.confirming=false
    g.render()
    return true
  }
}
