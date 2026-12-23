import {Account} from './account'
import {formations} from './formation'
import {gatePanel} from './gatePanel'
import {CollectionMenu,mountPreview} from './collection'
import {petIcon} from './pets'
import './collection.css'
import {mountAuras} from './auraUI'
import {showLevels} from './levelUp'
import {rarityOf,rarityNames,rarityColors} from './auras'
import {stable} from './mounts'
import {storefronts} from './town'
import {isNight,restDuration,restHours,timeLabel} from './clock'
import {AppUpdates} from './updates'
import {nativeAndroid,canExpand,expanded,screenBox,toggleDisplay} from './display'
import {prize,signalCount} from './coastStory'
import {channels,type Channel} from './audio'
import {moves,spellInfo,slots,type Spell} from './keeper'
import {progressOf} from './progression'
import {TalentMenu} from './talentUI'
import {talentArt} from './talentArt'
import {scrollIcon,marketIcon,gearIcon} from './gearArt'
import {mountGear} from './gearUI'
import {quests,active} from './quests'
import {tracker,questPanel,coastPanel} from './questUI'
import {mountCreation} from './creation'
import './keeper.css'
import './dialogs.css'
import './mobileMenus.css'
import './mobileHud.css'
import './team.css'
import './album.css'
import './outcome.css'
import './battle.css'
import {journeyPanel,journeyAction} from './adventureUI'
import {keepers} from './adventure'
import {paintAttack} from './attackArt'
import {paintMenu} from './gallery'
import {Minimap} from './minimap'
import {Game,starters,places} from './game'
import {Renderer,portrait} from './render'
import {specialAttacks,makeMon,stats,nameOf,pathOf,species,evolved,xpNeeded,movesFor,type Mon,type Fighter} from './combat'
import {icon} from './icons'
import {mountAtlas} from './atlas'
import './menus.css'

const pic=(name:string)=>`<i data-pic="${name}"></i>`
const face=(m?:Mon)=>`<i data-pic="face${m?m.id+(evolved(m)?species.length:0):-1}" role="img" aria-label="${m?nameOf(m):'Keeper'}"></i>`
const key=(k:string)=>`<kbd>${k}</kbd>`
const btn=(id:string,label:string,cl='',disabled=false)=>`<button data-do="${id}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`
const tool=(id:string,name:string,label:string)=>`<button data-do="${id}" class="tool frame" title="${label}" aria-label="${label}">${pic(name)}</button>`
const meter=(n:number,total:number,cl='')=>`<span class="meter ${cl}"><span style="width:${100*n/total}%"></span></span>`
const type=(m:Mon)=>`<span class="type t${m.id}">${pic('type'+m.id)}${species[m.id].type}</span>`
const title=(m:Mon)=>`<span class="row"><strong>${nameOf(m)}</strong><small>Lv. ${m.level}</small></span>`
const actor=(m?:Mon,boss=false)=>`<canvas width="240" height="168" data-actor="${m?.id??-1}" data-path="${m&&pathOf(m)||''}" data-skin="${m?.skin||0}" ${boss||m&&evolved(m)?'data-evo':''} aria-hidden="true"></canvas>`
const scenic=(i:number,content:string)=>`<div class="scenic" data-land="${i}">${content}</div>`
const regionScene=[0,7,11,4,2,16]
const actions=(buttons:string)=>`<footer class="actions">${buttons}</footer>`
const rowTitle=(title:string,value:string)=>`<div class="loadoutTitle">${title}<span>${value}</span></div>`
const fieldNotes=[
  ['map','Exploration',0,'Tap the ground to travel or drag to steer. On a keyboard, use WASD and hold Shift for finer turns. Open the map with M, then pinch or scroll to zoom.'],
  ['celestial','Talents',11,'Tap your portrait to open the talent tree. A gold plus means you have points to spend. Follow a branch or mix paths. Reset your talents for free between battles.'],
  ['scroll','Story quests',4,'Tap the quest tracker to travel to your next objective. Open the quest log with Q to read past chapters and claim rewards.'],
  ['paw','Travel mounts',16,'Skycrest unlocks at keeper Lv. 2 and Briarhorn at Lv. 10 or after a daily boss win. Riding trains your mount. Choose one on the map, or open Pets & mounts in the backpack.'],
  ['sword','Battle team',7,'Open Battle team with C to choose your companions. They fight automatically. Tap a fighter or portrait to follow its target, or tap 1× to slow down.'],
  ['celestial','Recruitment',2,'Find a wild creature to record it in your album. Win XP and coins in the wild. Travel to the Star Gate in Willowbrook and defeat its Astral form to recruit it. You can retry for free.'],
  ['leaf','Adventures',11,'Open Adventures with G to find side quests, guilds and markets. The arena and daily boss unlock at keeper level 5.'],
  ['market','Willow Market',0,'Travel to town from your backpack with B. Visit Willow Market for new gear and potions. Stock changes daily. Open Equipment with I to compare and wear your finds.']
] as const

function guide(index:number){
  const [,title,scene,copy]=fieldNotes[index]
  return `<div class="fieldGuide">
    <nav aria-label="Topics">${fieldNotes.map(([art,label],i)=>
      `<button data-do="note${i}" aria-pressed="${index===i}">${pic(art)}${label}</button>`).join('')}</nav>
    <article aria-live="polite">${scenic(scene,'')}<h3>${title}</h3><p>${copy}</p></article>
  </div>`
}
const headingIcon:Record<string,string>={party:'paw',journal:'book',companion:'paw',guide:'book',spells:'link',settings:'gear',inn:'moon',updates:'gear'}

function outcomePanel(g:Game){
  const win=g.pane==='win',heading=win?'Victory':'Defeat'
  const {fighterXP,keeperXP,coins}=g.battleRewards
  const gains=win&&fighterXP?`<div class="gains">
    <span>${pic('paw')}+${fighterXP} XP each</span><span>${face()}+${keeperXP} Keeper XP</span><span aria-label="+${coins} coins">${pic('coin')}+${coins}</span>
  </div>`:''
  const captures=g.captureLog.map(line=>g.recruit===undefined?`<p>${line}</p>`:
    `<div class="newBond">${face(g.party[g.recruit])}${line}</div>`).join('')
  const notes=g.result?g.result.split('\n').map(line=>'<p>'+line+'</p>').join(''):''
  const wild=g.group.find(w=>!g.party.some(m=>m.id===w.mon.id))
  const extra=g.retryId>=0?btn('adv:gate:'+g.retryId,'Star Gate','primary'):
    g.recruit!==undefined?btn('recruit','Battle team','primary'):
    win&&wild?btn('adv:gate:'+wild.mon.id,'Star Gate'):''
  const quest=win&&g.recruit===undefined&&g.questReady?btn('quests','Quest rewards','primary'):''
  return `<section class="panel frame outcome" role="dialog" aria-modal="true" aria-label="${heading}">
    <h2>${heading}</h2>${gains}
    <div class="result">${captures}${notes}</div>
    ${actions(btn('close','Continue '+key('E'),quest||extra?'':'primary')+extra+quest)}
  </section>`
}
function mountPicker(g:Game){
  const selected=g.mount
  const options=stable.map(m=>{
    const locked=!g.mounts.includes(m)
    return `<button data-do="mount${m.id}" aria-pressed="${selected===m}" ${locked?'disabled':''}>
      ${pic(m.id===3?'air':'leaf')}<span>${m.name}<small>${locked?'Lv. '+m.level:m.skill+' · '+Math.floor(g.save.adventure.rides[m.id]/1000)%60+'/60s'}</small></span></button>`
  }).join('')
  return `<div class="mountPicker" role="group" aria-label="Travel mount"><b>Travel mount</b>${options}</div>`
}
function teamPanel(g:Game,scene:number,placing:boolean){
  const lineup=g.lineup,party=g.party,who=g.detail,m=party[who],cells=g.save.formation
  const active=lineup.includes(who),full=lineup.length===g.teamSize
  const presets=formations.map(({name,cells:pattern},index)=>{
    const dots=Array.from({length:9},(_,i)=>`<i class="${pattern.slice(0,g.teamSize).includes(i)?'dot':''}"></i>`).join('')
    const chosen=pattern.every((cell,slot)=>cells[slot]===cell)
    return `<button data-do="preset${index}" aria-pressed="${chosen}"><span aria-hidden="true">${dots}</span>${name}</button>`
  }).join('')
  const ranks=['Rear','Middle','Front']
  const stage=Array.from({length:9},(_,cell)=>{
    const slot=cells.indexOf(cell),i=lineup[slot],unit=party[i]
    const location=ranks[cell%3]+' · '+['upper','centre','lower'][Math.floor(cell/3)]
    const action=`data-do="cell${cell}"`
    if(!unit)return `<button class="vacancy" ${action} aria-label="Move to ${location}" ${!active&&full?'disabled':''}><span>+</span></button>`
    const name=nameOf(unit),role=slot?'Support':'Leader'
    return `<button ${action} class="teamSlot ${!unit.hp?'fainted':''}" aria-label="${role} · ${name} · ${location}" aria-pressed="${i===who}">
      ${actor(unit)}${slot?'':'<b>★</b>'}<strong>${name}</strong>${meter(unit.hp,stats(unit).hp,'hp')}
    </button>`
  }).join('')
  const choices=party.map((unit,i)=>{
    const slot=lineup.indexOf(i),role=slot<0?'Reserve':slot===0?'Leader':'Support'
    return `<button data-do="detail${i}" aria-label="${nameOf(unit)} · ${role}" title="${nameOf(unit)} · ${role}"
      aria-pressed="${i===who}" class="${slot>=0?'onTeam':''} ${unit.hp?'':'fainted'}">
      ${face(unit)}${slot>=0?`<b>${slot?'✓':'★'}</b>`:''}</button>`
  }).join('')
  const buttons=btn('companion','Details')+(who===0?btn('enhance','Enhance')+btn('close','Done','primary'):
      btn('lead','Set leader','',!m.hp)+btn(active?'remove':full?'cancelPlace':'add',
        active?'Remove':full?'Cancel':'Add to team',active||full?'':'primary',!active&&!m.hp))
  const hint=!active?(full?'Tap a support to replace it.':'Tap an open position to deploy.')
    :placing?'Tap a position to move or swap.':'Select a creature, then tap a position.'
  return `<div class="tactics" role="group" aria-label="Formations">${presets}</div>
    <div class="teamLayout">
      <div class="teamBoard">
        <div class="ranks">${ranks.map((rank,i)=>`<span>${rank}${i===2?' →':''}</span>`).join('')}</div>
        <div class="scenic deployment" data-land="${scene}">${stage}</div>
        <div class="teamHint" aria-live="polite">${hint}</div>
      </div>
      <div class="teamPicker">
        ${rowTitle('Companions',lineup.length+' / '+g.teamSize+' active')}
        <div class="teamChoices">${choices}</div>
        ${party.length>g.teamSize?'':`<p>${party.length===1?'Recruit companions at the Star Gate.':'Your team joins battles automatically.'}</p>`}
      </div>
    </div><div class="teamControls">
      <div class="teamSelection" aria-live="polite">${pic('type'+m.id)}<div>
        <strong>${nameOf(m)}<em>${who===0?'Leader':active?'Support':'Reserve'}</em></strong>
        <small>Lv. ${m.level} · ${m.hp} / ${stats(m).hp} HP</small>
      </div></div>${actions(buttons)}
    </div>`
}
function creaturePanel(g:Game,page:number){
  const journal=g.pane==='journal',s=g.save
  const list=journal?species.map((_,i)=>s.party.find(a=>a.id===i)??makeMon(i)):s.party
  const m=list[g.detail]||list[0],a=species[m.id],vals=stats(m)
  const have=(id:number)=>s.party.some(c=>c.id===id)
  const seen=(id:number)=>have(id)||!!(s.adventure.seen&1<<id)
  const state=(id:number)=>have(id)?'Recruited':seen(id)?'Discovered':'Unseen'
  const choices=list.map((q,i)=>`<button data-do="detail${i}" aria-pressed="${q===m}"
    class="${state(q.id).toLowerCase()}" title="${nameOf(q)} · ${state(q.id)}">${face(q)}</button>`).join('')
  const tabs=['Stats','Moves','Specials'].map((title,i)=>
    `<button data-do="album${i}" aria-pressed="${page===i}">${title}</button>`).join('')
  const habitat=['SW of Willowbrook','Reedwater','Ashfall Reach','Ashfall Reach','Ashfall Reach','Crown Isles','Ashfall Reach','Ashfall Reach','Crown Isles','Amberwood','Amberwood','Amberwood','Sunspire beach'][m.id-9]
  const scene=[9,4,2,0,11,7,16,16,16,7,2,17,17,17,17,17,17,17,7,7,7,16][m.id]
  const rank=rarityOf(m.id)
  const portrait=scenic(scene,actor(m)+`<div class="name">${nameOf(m)} ${type(m)}</div>`)
  const collection=journal?`<div class="albumCount">${list.filter(q=>seen(q.id)).length} / ${list.length} seen</div>`:''
  const controls=journal?(have(m.id)?btn('enhance','Enhance','primary',!!g.fight):seen(m.id)?btn('adv:gate:'+m.id,'Travel to Star Gate','primary',!!g.fight):''):
    btn('potion',pic('potion')+'Potion × '+s.potions,'',!s.potions||m.hp===vals.hp||!!g.fight)+btn('enhance','Enhance','primary',!!g.fight)+btn('backTeam','Team')
  const note=have(m.id)?`Lv. ${m.level} · ${m.xp} / ${xpNeeded(m)} XP`:habitat||'Find in the wild'
  const detail=page===0?`<p>${a.description}</p>
    <dl class="albumStats">${Object.entries(vals).map(([k,v])=>`<div><dt>${k==='hp'?'HP':k}</dt><dd>${k==='hp'?m.hp+'/':''}${v}${['critical','dodge'].includes(k)?'%':''}</dd></div>`).join('')}</dl>
    <small>${evolved(m)?'Evolved from '+a.name:'Evolves into '+a.evolution+' at Lv. 4'}${pathOf(m)?' · '+pathOf(m)+' ascension':evolved(m)?' · Ascend at Lv. 12':''}</small>
    ${m.crowned?'<small>Event crown · +5% attack</small>':''}`:
    page===1?`<div class="albumMoves">${movesFor(m.id).map((move,i)=>`<div>
      ${pic('skill'+m.id+'-'+i)}<strong>${move.name}</strong><small>${i?move.cooldown+'s cooldown':'Basic attack'}</small>
      <span>${move.description}</span></div>`).join('')}</div>`:
    `<div class="albumMoves">${specialAttacks.map(a=>`<div class="${m.level<a.level?'locked':''}">${pic('skill'+m.id+'-'+a.move)}<strong>${a.name}</strong>
      <small>Lv. ${a.level}${m.level>=a.level?' ✓':''}</small><span>${a.description}</span></div>`).join('')}</div>
      <small>Every third attack · Strongest first</small>`
  return `${collection}<div class="albumStrip">${choices}</div><div class="albumPage">
    <div class="albumPortrait">${portrait}<div class="albumMeta">${journal?'<b>'+state(m.id)+'</b>':'<b style="color:'+rarityColors[rank]+'">'+rarityNames[rank]+'</b>'}${note}</div>
      ${controls?actions(controls):''}</div>
    <div class="albumInfo"><div class="albumTabs">${tabs}</div>${detail}</div>
  </div>`
}
function loadout(g:Game){
  const list=g.save.spells
  return `${rowTitle('Auto spells',list.length+' / '+slots)}
    <div class="loadout">${moves.map((key,i)=>{
      const {name,description}=spellInfo[key],on=list.includes(key)
      return `<button data-do="equip${i}" aria-pressed="${on}" class="${on?'chosen':''}">
      ${pic(key)}<span><strong>${name}</strong><small>${description}</small></span></button>`
    }).join('')}</div>`
}
const typeIcon=(id:number)=>icon(species[id].type.toLowerCase())
const channelLabels={music:'Music',ambience:'Ambience',sfx:'Sound effects'}
function volumeRow(g:Game,key:Channel){
  const level=g.sound.volume(key),label=channelLabels[key]
  return `<div class="volume-row" style="--level:${level}%">
    <button class="mute" data-do="${key}" aria-label="Mute ${label.toLowerCase()}" aria-pressed="${!level}">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M2 9h4V7h2V5h2V3h2v18h-2v-2H8v-2H6v-2H2z"/>
        <path class="waves" d="M14 8h2v2h2v4h-2v2h-2v-2h2v-4h-2zm4-4h2v3h2v3h1v4h-1v3h-2v3h-2v-3h2V7h-2z"/>
        <path class="cross" fill="none" stroke="currentColor" stroke-width="2.5" d="M15 8l8 8m0-8-8 8"/>
      </svg>
    </button>
    <label for="volume-${key}">${label}</label><output for="volume-${key}">${level}%</output>
    <input id="volume-${key}" type="range" min="0" max="100" step="1" value="${level}" data-volume="${key}" aria-valuetext="${level}%">
  </div>`
}
function drawIcons(el:HTMLElement,g:Game){
  for(const node of el.querySelectorAll<HTMLElement>('[data-pic]')){
    const name=node.dataset.pic!
    let a:HTMLCanvasElement
    if(name.startsWith('buddy')){
      const art=petIcon(Number(name.slice(5)))
      a=document.createElement('canvas');a.width=art.width;a.height=art.height
      a.getContext('2d')!.drawImage(art,0,0)
    }
    else if(name.startsWith('steed'))a=mountPreview(Number(name.slice(5)))
    else if(name.startsWith('visitor')){
      const other=g.visitors.get(+name.slice(7))
      if(!other)continue
      a=portrait(-1,false,other.character,other.gear)
    }
    else if(name.startsWith('npc'))a=portrait(-1,false,keepers[+name.slice(3)].character)
    else if(name.startsWith('talent'))a=talentArt(+name.slice(6),g.save.character.job)
    else if(name.startsWith('magic')){
      const [slot,tier]=name.slice(5).split('-').map(Number)
      a=gearIcon(g.save.character.job,slot,tier)
    }
    else if(name.startsWith('skill')){
      const [id,move]=name.slice(5).split('-').map(Number)
      a=paintAttack(id,14,4,move as 0|1|2)
    }
    else if(name==='face-1')a=portrait(-1,false,g.save.character,g.save.gear)
    else if(name==='scroll')a=scrollIcon()
    else if(name==='market')a=marketIcon()
    else if(name==='equipment')a=gearIcon(g.save.character.job)
    else if(name==='capePrize')a=gearIcon(g.save.character.job,prize.slot,prize.tier)
    else if(name==='reward'){
      const q=quests[g.save.quests.index-(g.pane==='reward'?1:0)]
      a=gearIcon(g.save.character.job,q.slot,q.tier)
    }
    else if(name.startsWith('face')){const n=Number(name.slice(4));a=portrait(n%species.length,n>=species.length)}
    else if(name.startsWith('type'))a=typeIcon(+name.slice(4))
    else a=icon(name)
    node.replaceChildren(a)
  }
}
function status(m:Mon){
  return `<span class="avatar">${face(m)}</span><span class="meter-block">${title(m)}${meter(m.hp,stats(m).hp,'hp')}${meter(m.xp,xpNeeded(m))}</span>`
}
function formation(fighters:Fighter[],side:0|1){
  const cards=fighters.map(({mon:m,side:team,maxHP,boss},i)=>{
    if(team!==side)return ''
    return `<button type="button" data-do="watch${i}" aria-pressed="false" aria-label="Follow ${side?'enemy':'allied'} ${boss??nameOf(m)}" data-unit="${i}" class="fighter frame">${face(m)}<span class="meter-block">
      ${boss?'<strong>'+boss+'</strong>':title(m)}${meter(m.hp,maxHP,side?'danger':'hp')}<span class="action"></span></span></button>`
  }).join('')
  return `<div class="formation ${side?'opponents':'allies'}" role="group" aria-label="${side?'Opponents':'Your companions'}">${cards}</div>`
}
function trackFighter(f:Fighter,button:HTMLElement){
  const m=f.mon,max=f.maxHP,attacks=movesFor(m.id)
  const bar=button.querySelector<HTMLElement>('.meter span')!
  const label=button.querySelector('.action')!
  let hp=-1,selected=false,watch=false,paired=false,lastMove='',until=0
  return (g:Game)=>{
    if(hp!==m.hp){
      hp=m.hp
      button.classList.toggle('out',!hp)
      button.classList.toggle('critical',hp>0&&hp/max<=.25)
      bar.style.width=100*hp/max+'%'
      button.title=(f.boss??nameOf(m))+' · '+hp+'/'+max+' HP · Tap to follow'
      button.toggleAttribute('disabled',!hp)
    }
    if(f.side&&selected!==(g.target===f)){
      selected=g.target===f
      button.classList.toggle('focused',selected)
    }
    const watched=g.watched
    if(watch!==(watched===f)){
      watch=watched===f
      button.setAttribute('aria-pressed',String(watch))
    }
    const opponent=!!watched&&g.fight?.opponentOf(watched)===f
    if(paired!==opponent){
      paired=opponent
      button.classList.toggle('paired',paired)
    }
    if(f.state==='attack'){
      lastMove=f.signature?.name??attacks[f.move].name
      until=g.time+.8
    }
    const casting=hp>0&&g.time<until
    const status=f.rootTime>0?'Rooted':f.guardTime>0?'Guarded':f.markTime>0?'Marked':''
    const text=!hp?'Out':casting?lastMove:status?status+' · '+hp:hp+' / '+max+' HP'
    if(label.textContent!==text){
      label.textContent=text
      label.classList.toggle('casting',casting)
    }
  }
}
function paceButton(slow=false){
  return `<button type="button" class="pace" data-do="pace" aria-label="Slow battle playback" aria-pressed="${slow}" title="Change battle speed">${slow?'0.75':'1'}×</button>`
}
function trackSpells(hud:HTMLElement){
  const label=hud.querySelector('.castingBar strong')!
  const icons=Array.from(hud.querySelectorAll<HTMLElement>('[data-spell]'),node=>({
    node,spell:node.dataset.spell as Spell,time:node.querySelector('em')!
  }))
  return (g:Game)=>{
    const caster=g.keeper!,cast=caster.cast
    const caption=cast?spellInfo[cast.spell].name:'Auto battle'
    if(label.textContent!==caption)label.textContent=caption
    for(const {node,spell,time} of icons){
      const seconds=Math.ceil(caster.cooldown[spell]),text=seconds?String(seconds):''
      if(time.textContent!==text)time.textContent=text
      node.classList.toggle('active',cast?.spell===spell)
    }
  }
}
export class UI{
  hud=document.getElementById('hud')!
  modal=document.getElementById('overlay')!
  toast=document.getElementById('toast')!
  timer=0
  lastZone=''
  private appUpdates=new AppUpdates()
  private chapter?:number
  private note=0
  private placing=false
  private albumPage=0
  private talents=new TalentMenu()
  private collection=new CollectionMenu()
  private mini:Minimap
  private showing:Game['fight']=null
  private updates:((game:Game)=>void)[]=[]
  readonly account:Account
  constructor(public g:Game,public r:Renderer){
    this.account=new Account(g)
    this.mini=new Minimap(g)
    g.render=()=>this.draw()
    g.onLevels=gains=>queueMicrotask(()=>showLevels(g,gains))
    g.notify=text=>{
      clearTimeout(this.timer);this.toast.textContent=text;this.toast.classList.add('visible')
      this.timer=window.setTimeout(()=>this.toast.classList.remove('visible'),2800)
    }
    const click=(e:MouseEvent)=>{
      const action=(e.target as HTMLElement).closest<HTMLElement>('[data-do]')?.dataset.do
      if(action){
        this.action(action)
        if(e.detail)(document.activeElement as HTMLElement)?.blur()
        else this.modal.querySelector<HTMLElement>('[data-do="'+action+'"]')?.focus({preventScroll:true})
      }
      else if(e.target===this.modal)this.close()
    }
    this.hud.onclick=click;this.modal.onclick=click
    this.modal.oninput=e=>{
      const input=e.target as HTMLInputElement
      const key=input.dataset.volume as Channel|undefined
      if(!key)return
      g.sound.setVolume(key,input.valueAsNumber)
      this.showVolume(key)
    }
    this.modal.onchange=e=>{
      const key=(e.target as HTMLInputElement).dataset.volume
      if(!key)return
      g.sound.remember()
      if(key==='sfx')g.sound.play('tap')
    }
    this.draw()
  }
  private showVolume(key:Channel){
    // Update in place to keep focus and pointer capture throughout a drag.
    const level=this.g.sound.volume(key)
    const input=this.modal.querySelector<HTMLInputElement>('#volume-'+key)!
    const row=input.parentElement!
    row.style.setProperty('--level',level+'%')
    row.querySelector('output')!.value=level+'%'
    row.querySelector('button')!.setAttribute('aria-pressed',String(!level))
    input.value=String(level)
    input.setAttribute('aria-valuetext',level+'%')
  }
  draw(){
    const g=this.g
    const previous=this.modal.dataset.pane
    if(g.pane!=='party')this.placing=false
    if(g.pane!==previous)this.albumPage=0
    if((g.pane==='enhance'||g.pane==='retinue')&&g.pane!==previous)this.collection.open(g)
    if(g.pane==='profile'&&previous!=='profile')this.talents.open(g)
    this.modal.dataset.pane=g.pane
    this.hud.inert=!!g.pane
    this.hud.hidden=g.pane==='creation'
    if(this.hud.hidden){
      this.modal.className='show'
      if(!this.modal.querySelector('.creation'))mountCreation(this.modal,g.save.character,c=>g.createCharacter(c),g.save.gear)
      return
    }
    if(!g.fight||this.showing!==g.fight)this.drawHud()
    if(g.pane){
      if(!this.modal.childElementCount)this.toast.classList.remove('visible')
      this.modal.className='show'
      if(g.pane==='auras'){mountAuras(this.modal,g);return}
      if(g.pane==='equipment'||g.pane==='shop'||g.pane==='bag'){
        mountGear(this.modal,g,g.pane==='bag'?'equipment':g.pane)
        return
      }
      const stripOffset=previous===g.pane?this.modal.querySelector('.albumStrip')?.scrollLeft:undefined
      const offers=this.modal.querySelector('.petOffers,.donors,.teamChoices')?.scrollTop
      const scroll=previous===g.pane?this.modal.firstElementChild?.scrollTop:0
      this.modal.innerHTML=g.pane==='coast'?coastPanel(g):['archive','quests','chapter'].includes(g.pane)?
        questPanel(g,g.pane==='archive',g.pane==='chapter'?this.chapter:undefined):this.panel()
      const root=this.modal.firstElementChild as HTMLElement
      if(previous!==g.pane)root.classList.add('arrive')
      paintMenu(root,g)
      drawIcons(this.modal,g)
      const guardians=this.modal.querySelector<HTMLElement>('.gateList')
      const choice=guardians?.querySelector<HTMLElement>('[aria-pressed=true]')
      if(guardians&&choice)guardians.scrollTop=Math.max(0,choice.offsetTop-guardians.offsetTop-choice.offsetHeight-8)
      const strip=this.modal.querySelector<HTMLElement>('.albumStrip')
      if(strip){
        const selected=strip.querySelector<HTMLElement>('[aria-pressed=true]')
        strip.scrollLeft=stripOffset??0
        if(selected){
          const x=selected.offsetLeft-strip.offsetLeft
          if(x<strip.scrollLeft||x+selected.offsetWidth>strip.scrollLeft+strip.clientWidth)
            strip.scrollLeft=x+(selected.offsetWidth-strip.clientWidth)/2
        }
      }
      const pets=this.modal.querySelector('.petOffers,.donors,.teamChoices')
      if(pets&&offers)pets.scrollTop=offers
      if(scroll)this.modal.firstElementChild!.scrollTop=scroll
      if(g.pane==='map')this.map()
    }else if(this.modal.childElementCount){
      this.modal.className=''
      this.modal.replaceChildren()
    }
    this.update()
  }
  private signs:HTMLButtonElement[]=[]
  positionSigns(){
    const placed:{x:number,y:number,r:number}[]=[]
    for(let i=0;i<this.signs.length;i++){
      const sign=this.signs[i],door=storefronts[i]
      const dx=this.g.hero.x-door.x,dy=this.g.hero.y-door.y
      const d=Math.hypot(dx,dy)
      const point=this.r.screen(door)
      const x=Math.round(point.x)
      const compact=screenBox.height<=520
      const lift=i===0?(compact?61:65):i===2?104:i===1?63:74
      let y=Math.round(point.y-this.r.scale*lift)
      // Tuck the gate label between the clock and quest tracker when
      // there is room above the arch on a landscape phone.
      const gateGap=compact&&i===2&&x>screenBox.width/2+69&&x<screenBox.width-234
      if(gateGap&&point.y>84)y=Math.max(36,y)
      else if(compact&&point.y>84){
        const narrow=screenBox.width<700
        if(i===2&&x>screenBox.width-234)y=Math.max(108,y)
        else if(i===1&&narrow)y=Math.max(102,y)
        else y=Math.max(68,y)
      }
      // Reserve space for the names, arrows and touch targets. Estimate
      // from the font size to avoid forcing layout while the camera moves.
      const font=Math.max(11,Math.min(14,.0105*screenBox.width))
      const r=Math.max(22,screenBox.width<=680?door.name.length*2.6+9:font*(1+door.name.length*.26)+6)
      const gap=40
      const top=gateGap?28:compact?60:90
      if(y>top&&d<332&&dy> -25){
        for(const a of placed)if(Math.abs(x-a.x)<r+a.r+4&&Math.abs(y-a.y)<gap)y=a.y+gap
      }
      const visible=d<332&&dy> -25&&y>top&&y<screenBox.height-16&&x>50&&x<screenBox.width-50
      if(sign.hidden===visible)sign.hidden=!visible
      if(!visible)continue
      placed.push({x,y,r})
      sign.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`
      sign.style.opacity=String(Math.min(1,(332-d)/52,(dy+25)/18))
    }
  }
  private drawHud(){
    const g=this.g,s=g.save,a=starters[g.selected].mon
    this.showing=g.fight
    this.updates=[]
    this.signs=[]
    if(g.flight){
      this.hud.className='airborne'
      this.hud.innerHTML=`<div role="status" class="passage">
        <small>${g.flight.mount.name} &nbsp;·&nbsp; ${g.flight.mount.skill}</small>
        <strong>${g.flight.destination}</strong><div><i></i></div></div>`
      return
    }
    this.lastZone=g.areaName
    const wallet=`<span class="money">${pic('coin')}${s.coins}</span>`
    const xp=progressOf(s.xp)
    const pending=!g.starter&&g.talentPoints>0
    const perk=pending?' title="Spend talent points" aria-label="Spend talent points"':''
    const profile=`<span class="keeperIcon"${perk}><span class="avatar">${face()}</span>${pending?'<b aria-hidden="true">+</b>':''}</span><span class="meter-block"><span class="row"><strong>${s.character.name}</strong><small>Lv. ${g.level}</small></span>${meter(xp.current,xp.needed,'energy')}</span>`
    const compass=g.fight||g.starter?'':'<button class="compass" data-do="map" aria-label="Map (M)" title="Map (M)"><span>N</span><i></i></button>'
    let html=`${compass}<div class="profile">${btn('profile',profile,'unit frame')}${wallet}</div>
    <div class="location"><div><b></b>${g.areaName}<b></b></div><span>${pic('sun')}<time></time></span></div>
    <div class="tools">${tool('bag','bag','Backpack (B)')}${tool('journal','book','Field guide (J)')}${compass?'':tool('map','map','Map (M)')}${tool('settings','gear','Settings (Esc)')}</div>`
    if(g.starter){
      for(let i=0;i<3;i++){
        const point=this.r.screen(starters[i]),mon=starters[i].mon
        html+=`<button data-do="select${i}" class="tag ${i===g.selected?'on':''}" style="left:${point.x}px;top:${point.y+this.r.scale*9}px">${pic('type'+mon.id)}${nameOf(mon)}</button>`
      }
      html+=`<section class="choice frame">
        <h1>Choose your companion</h1>
        <div class="chooser">${btn('prev','<span role="img" aria-label="Previous companion"></span>','arrow prev')}
          <div class="selection">${face(a)}<div><div class="row"><strong>${nameOf(a)}</strong>${type(a)}</div><span>${species[a.id].move}</span></div></div>
          ${btn('next','<span role="img" aria-label="Next companion"></span>','arrow next')}
          ${btn('choose','Choose '+key('E'),'primary')}
        </div></section>`
    }else{
      if(g.fight){
        html=`<div class="tools">${tool('settings','gear','Pause (Esc)')}</div>`+
          formation(g.fight.fighters,0)+formation(g.fight.fighters,1)+
          `<div class="castingBar frame"><strong>Auto battle</strong>${g.keeper!.spells.map(spell=>
            `<span data-spell="${spell}">${pic(spell)}<em></em></span>`).join('')}${paceButton(s.slowBattle)}</div>`
      }else{
        if(g.area===0)html=storefronts.map((shop,i)=>`<button class="shopSign" hidden data-do="visit${i}" style="--enamel:${shop.color}">${pic(shop.icon)}${shop.name}</button>`).join('')+html
        html+=tracker(g)
        html+=`<button class="routeCue frame" data-do="cancelRoute" hidden aria-label="Stop walking" title="Stop walking (Esc)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffe5a0" d="M12 1 22 22 12 17 2 22z"/><path fill="#cd833d" d="M12 5 19 19 12 15z"/></svg>
          <span></span><b aria-hidden="true">×</b><i></i></button>`
        html+=btn('party',status(g.party[0]),'companion unit frame')
        html+=`<div class="explore">${tool('arena','sword','Adventures & arena (G)')}${tool('party','paw','Battle team (C)')}${tool('spells','link','Auto spells')}</div>`
        if(g.contact)html+=btn('interact',key('E')+g.contact.name,'interact frame')
        else if(s.wins===0)html+='<div class="hint">Tap to move or use WASD</div>'
      }
    }
    this.hud.className=g.fight?'battle':g.starter?'opening':'roaming'
    if(!g.starter&&!g.fight)html+=`<button class="worldBadge frame" data-do="account" title="Willow Vale · Account and online keepers" ${this.account.online?'':'hidden'}><svg aria-hidden="true" viewBox="0 0 16 14" fill="currentColor"><circle cx="6" cy="4" r="3"/><path d="M.6 13V11Q1 8 6 8t5.4 3v2zM10 2a2.5 2.5 0 1 1 0 4q2-2 0-4m1 6q5 0 5 4h-3q0-3-2-4"/></svg><span>${this.account.count} / 10</span></button>`
    this.hud.innerHTML=html;drawIcons(this.hud,g)
    this.signs=Array.from(this.hud.querySelectorAll<HTMLButtonElement>('.shopSign'))
    this.positionSigns()
    if(compass)this.mini.attach(this.hud.querySelector('.compass')!)
    if(g.fight){
      this.updates=g.fight.fighters.map((f,i)=>{
        return trackFighter(f,this.hud.querySelector<HTMLElement>(`[data-unit="${i}"]`)!)
      })
      this.updates.push(trackSpells(this.hud))
    }
  }
  update(){
    const g=this.g
    if(g.flight){
      const f=g.flight,h=this.hud.querySelector<HTMLElement>('.passage')!
      h.style.opacity=String(Math.min(1,f.age*4,(f.duration-f.age)*3))
      h.querySelector('i')!.style.transform='scaleX('+f.age/f.duration+')'
      return
    }
    if(this.showing!==g.fight)return this.draw()
    if(g.fight){
      this.hud.classList.toggle('bonding',g.trial?.kind==='bond'&&g.fight.result==='win')
      for(const update of this.updates)update(g)
      return
    }
    if(this.lastZone!==g.areaName)return this.draw()
    if(!g.starter){
      this.mini.update()
      const cue=this.hud.querySelector<HTMLButtonElement>('.routeCue')!
      const end=g.destination,next=g.path[0]
      cue.hidden=!next||!end||end.length<135
      if(!cue.hidden&&end){
        const remaining=g.routeLength
        const caption=(g.tracking?'Guided route':'Walking')+' · '+Math.ceil(remaining/10)+' m'
        const text=cue.querySelector('span')!
        if(text.textContent!==caption)text.textContent=caption
        const a=this.r.screen(g.hero),b=this.r.screen(next)
        cue.querySelector('svg')!.style.transform='rotate('+Math.atan2(b.x-a.x,a.y-b.y)+'rad)'
        cue.querySelector('i')!.style.transform='scaleX('+Math.min(1,1-remaining/end.length)+')'
      }
    }
    const time=this.hud.querySelector('time')!
    const label=timeLabel(g.save.time)
    if(time.textContent!==label){
      time.textContent=label
      const symbol=time.previousElementSibling as HTMLElement
      const night=isNight(g.save.time)
      const name=night?'moon':'sun'
      if(symbol.dataset.pic!==name){
        symbol.dataset.pic=name;symbol.replaceChildren(icon(name))
      }
      this.hud.classList.toggle('night',night)
    }
  }
  map(){
    mountAtlas(this.modal.querySelector<HTMLElement>('.atlas')!,this.mini,this.g)
  }
  panel(){
    const g=this.g,s=g.save
    if(g.pane==='starGate')return gatePanel(g)
    const journey=journeyPanel(g)
    if(journey)return journey
    let heading='',body=''
    const close='<button type="button" class="close" aria-label="Close" data-do="close">×</button>'
    const here=g.hero.y>1215?17:regionScene[g.area]
    switch(g.pane){
      case 'enhance':return this.collection.growth(g,here??11)
      case 'retinue':return this.collection.retinue(g)
      case 'profile':return this.talents.panel(g,here??11)
      case 'guide':
        heading='Field notes'
        body=guide(this.note)
        break
      case 'spells':heading='Keeper spells';body=`${loadout(g)}
        <p>Tap a spell to equip or remove it. Healing fades after 24 seconds of battle. Attacks grow stronger after 28 seconds.</p>
        ${actions(btn('guide','Field notes')+btn('close','Done','primary'))}`;break
      case 'inn':
        heading='Rest by the fire'
        body=scenic(g.area===5?16:0,'')+
          `<p>Wake at <b>${timeLabel(s.time+restDuration)}</b> with all companions at full health.</p>`+
          actions(btn('rest',`Rest for ${restHours} hours · Free`,'primary'))
        break
      case 'party':
        heading='Battle team'
        body=teamPanel(g,here,this.placing)
        break
      case 'journal':case 'companion':
        heading=g.pane==='journal'?'Creature album':'Companions'
        body=creaturePanel(g,this.albumPage)
        break
      case 'map':heading='World map';body=`<div class="atlas"></div><div class="legend">
        ${g.starter?'Choose a companion to start exploring.':g.fight?'':mountPicker(g)}${g.fight||g.starter?'':btn('coast','Sunspire Coast · '+(s.lights===15?'Restored':signalCount(s.lights)+'/3')+'  ›','coastLink')}</div>`;break
      case 'account':heading='Account & multiplayer';body=this.account.panel();break
      case 'updates':heading='Game updates';body=this.appUpdates.panel();break
      case 'settings':
        heading='Settings'
        body=`<div class="settingsBody">
          <div class="mixer"><h3>Sound</h3>${channels.map(key=>volumeRow(g,key)).join('')}</div>
          <div class="prefs"><h3>Gameplay</h3>${[['footsteps','Footsteps',g.sound.footsteps],['closeView','Close camera (Z)',s.close],['low','Reduced effects',s.low]].map(([k,l,v])=>`<button data-do="${k}" role="switch" aria-checked="${v}">${l}<span>${v?'On':'Off'}</span></button>`).join('')}</div></div>
          ${g.fight?'<p>Progress saves after battle.</p>':btn('account','Account & multiplayer · Cloud saves','accountLink')}${actions(btn('guide','Field notes')+(nativeAndroid&&!g.fight?btn('updates','Check for updates'):'')+(canExpand?btn('fullscreen',expanded()?'Exit fullscreen':'Fullscreen'):'')+btn('close','Resume','primary'))}`;break
      case 'coastReward':{
        heading='The light returns'
        const [cape,...gains]=g.result.split('\n')
        body=`<div class="relic">${pic('capePrize')}</div><h3>${cape}</h3>
          <p>Far out at sea, a ship answers with two flashes of gold.</p>
          <p class="result">${gains.join('\n')}</p>${actions(btn('equipment','Equipment')+btn('close','See the light','primary'))}`
        break
      }
      case 'reward':{
        heading='Quest rewards'
        const [gear,...gains]=g.result.split('\n')
        body=`<div class="relic">${pic('reward')}</div><h3>${gear}</h3><p class="result">${gains.join('\n')}</p>
          ${actions(btn('equipment','Equipment')+btn('quests',active(s.quests)?'Next quest':'Epilogue','primary'))}`
        break
      }
      case 'win':case 'lose':return outcomePanel(g)
    }
    const art=headingIcon[g.pane]
    return `<section class="panel frame ${g.pane==='companion'||g.pane==='journal'?'bestiary':''}" role="dialog" aria-modal="true" aria-label="${heading}">${close}<h2${art?' class="fieldTitle"':''}>${art?pic(art):''}${heading}</h2>${body}</section>`
  }
  close(){
    if(this.g.pane==='creation')return
    if(this.g.pane==='account')return this.account.close()
    if(this.g.pane==='updates')return this.g.paneTo('settings')
    if(this.g.pane==='enhance')return this.g.paneTo('companion')
    if(this.g.pane==='retinue')return this.g.paneTo('bag')
    if(this.g.pane==='companion')return this.g.paneTo('party')
    this.g.sound.play('tap')
    this.g.paneTo()
  }
  action(action:string){
    if(this.g.flight)return
    const g=this.g,s=g.save,i=+action.slice(-1)
    g.sound.unlock()
    if(nativeAndroid&&!g.fight){
      if(action==='updates')return this.appUpdates.open(g)
      if(g.pane==='updates'){
        if(action==='checkUpdate')return void this.appUpdates.run('check',g)
        if(action==='downloadUpdate')return void this.appUpdates.run('download',g)
        if(action==='installUpdate')return void this.appUpdates.run('install',g)
      }
    }
    if(action==='cancelRoute'&&!g.fight){g.stop();this.update();return}
    if(action==='account')return this.account.open()
    if(action.startsWith('cloud-')&&g.pane==='account')return void this.account.run(action.slice(6))
    if(action==='fullscreen'){
      void toggleDisplay().then(ok=>{if(!ok)g.notify('Fullscreen unavailable in this browser')})
      return
    }
    if(action==='close')return this.close()
    if(action.startsWith('collect:'))return this.collection.action(g,action.slice(8))
    if(g.pane==='profile'&&this.talents.action(g,action))return
    if(action.startsWith('adv:'))return journeyAction(g,action)
    if(action==='arena'&&g.starter)return
    if(g.fight?.result)return
    if(g.fight&&action==='pace'){
      s.slowBattle=!s.slowBattle
      const button=this.hud.querySelector<HTMLButtonElement>('.pace')!
      button.textContent=g.battleRate+'×'
      button.setAttribute('aria-pressed',String(s.slowBattle))
      g.sound.play('tap')
      return
    }
    if(g.fight&&action.startsWith('watch')){
      g.watch(Number(action.slice(5)))
      this.update();g.sound.play('tap');return
    }
    if(/^equip[0-2]$/.test(action))return g.equipSpell(moves[i])
    if(/^note[0-7]$/.test(action)){this.note=i;return this.draw()}
    if(action.startsWith('chapter')){
      this.chapter=Number(action.slice(7))
      return g.paneTo('chapter')
    }
    if(action.startsWith('mount'))return g.selectMount(Number(action.slice(5)))
    if(action==='followSignal')return g.followSignal()
    if(action==='trackQuest')return g.trackQuest()
    if(action==='claimQuest')return g.claimQuest()
    if(action.startsWith('visit')&&storefronts[i])return g.go(storefronts[i],true)
    if(action==='walkMarket'){g.paneTo();return g.go(places[0],true)}
    if(action==='quests'&&g.starter)return
    if(action==='choose')return g.choose()
    if(action==='next'||action==='prev')return g.select(g.selected+(action==='next'?1:-1))
    if(action.startsWith('select'))return g.select(i)
    if(action==='interact')return g.interact()
    if(action==='recruit'&&g.recruit!==undefined){
      g.detail=g.recruit
      return g.paneTo('party')
    }
    if(/^album[0-2]$/.test(action)){this.albumPage=i;return this.draw()}
    if(action==='enhance'&&!g.fight&&!g.starter){
      if(g.pane==='journal'){
        const index=g.party.findIndex(m=>m.id===g.detail)
        if(index<0)return
        g.detail=index
      }
      return g.paneTo('enhance')
    }
    if(action==='backTeam')return g.paneTo('party')
    if(g.pane==='party'){
      if(action==='companion')return g.paneTo('companion')
      if(/^cell[0-8]$/.test(action)){
        const member=g.lineup[s.formation.indexOf(i)]
        if(member!==undefined&&!this.placing&&g.lineup.includes(g.detail)){
          this.placing=true;g.detail=member
          return this.draw()
        }
        this.placing=false
        return g.placeMember(g.detail,i)
      }
      this.placing=action.startsWith('detail')
      if(/^preset[0-2]$/.test(action))return g.setFormation(i)
      if(action==='cancelPlace'){g.detail=0;return this.draw()}
      if(action==='add'||action==='remove')return g.setSupport(g.detail)
    }
    if(action==='lead')return g.lead(g.detail)
    if(action==='potion')return g.usePotion(g.detail)
    if(action==='rest')return g.rest()
    if(action==='closeView'){s.close=!s.close}
    else if(action==='footsteps'){g.sound.footsteps=!g.sound.footsteps;g.sound.remember()}
    else if(action.startsWith('detail'))g.detail=Number(action.slice(6))
    else if(action==='music'||action==='ambience'||action==='sfx'){
      g.sound.toggle(action)
      g.sound.remember()
      this.showVolume(action)
      g.sound.play('tap')
      return
    }else if(action==='low'){
      s.low=!s.low
    }else{
      if(action==='party'&&g.starter)return
      g.detail=action==='journal'?(g.party[0]?.id??0):0;return g.paneTo(action)
    }
    g.sound.play('tap');g.persist();g.render()
  }
}
