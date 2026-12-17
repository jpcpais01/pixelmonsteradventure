import {isNight,restDuration,restHours,timeLabel} from './clock'
import {AppUpdates} from './updates'
import {nativeAndroid,canExpand,expanded,screenBox,toggleDisplay} from './display'
import {prize,signalCount} from './coastStory'
import {channels,type Channel} from './audio'
import {moves,spellInfo,slots,type Spell} from './keeper'
import {jobs,keeperStats,progressOf,perks} from './progression'
import {gearPower} from './gear'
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
import './outcome.css'
import './battle.css'
import {journeyPanel,journeyAction} from './adventureUI'
import {keepers} from './adventure'
import {paintAttack} from './attackArt'
import {paintMenu} from './gallery'
import {Minimap} from './minimap'
import {Game,starters,places} from './game'
import {Renderer,portrait} from './render'
import {specialAttacks,makeMon,stats,nameOf,travelSkill,species,evolved,xpNeeded,movesFor,type Mon,type Fighter} from './combat'
import {icon} from './icons'
import {W,H,mapWidth} from './world'

const pic=(name:string)=>`<i data-pic="${name}"></i>`
const face=(m?:Mon)=>`<i data-pic="face${m?m.id+(evolved(m)?species.length:0):-1}" role="img" aria-label="${m?nameOf(m):'Keeper'}"></i>`
const key=(k:string)=>`<kbd>${k}</kbd>`
const btn=(id:string,label:string,cl='',disabled=false)=>`<button data-do="${id}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`
const tool=(id:string,name:string,label:string)=>`<button data-do="${id}" class="tool frame" title="${label}" aria-label="${label}">${pic(name)}</button>`
const meter=(n:number,total:number,cl='')=>`<span class="meter ${cl}"><span style="width:${100*n/total}%"></span></span>`
const type=(m:Mon)=>`<span class="type t${m.id}">${pic('type'+m.id)}${species[m.id].type}</span>`
const title=(m:Mon)=>`<span class="row"><strong>${nameOf(m)}</strong><small>Lv. ${m.level}</small></span>`
const actor=(m?:Mon,boss=false)=>`<canvas width="240" height="168" data-actor="${m?.id??-1}" ${boss||m&&evolved(m)?'data-evo':''} aria-hidden="true"></canvas>`
const scenic=(i:number,content:string)=>`<div class="scenic" data-land="${i}">${content}</div>`
const regionScene=[0,7,11,4,2,16]
const actions=(buttons:string)=>`<footer class="actions">${buttons}</footer>`
const rowTitle=(title:string,value:string)=>`<div class="loadoutTitle">${title}<span>${value}</span></div>`
function outcomePanel(g:Game){
  const win=g.pane==='win',heading=win?'Victory':'Defeat'
  const {fighterXP,keeperXP,coins}=g.battleRewards
  const gains=win&&fighterXP?`<div class="gains">
    <span>${pic('paw')}+${fighterXP} XP each</span><span>${face()}+${keeperXP} Keeper XP</span><span aria-label="+${coins} coins">${pic('coin')}+${coins}</span>
  </div>`:''
  const captures=g.captureLog.map(line=>g.recruit===undefined?`<p>${line}</p>`:
    btn('recruit',face(g.party[g.recruit])+line+'<b aria-hidden="true">›</b>','newFriend')).join('')
  const notes=g.result?g.result.split('\n').map(line=>'<p>'+line+'</p>').join(''):''
  const quest=win&&g.questReady?btn('quests','Quest rewards','primary'):''
  return `<section class="panel frame outcome" role="dialog" aria-modal="true" aria-label="${heading}">
    <h2>${heading}</h2>${gains}
    <div class="result">${captures}${notes}</div>
    ${actions(btn('close','Continue '+key('E'),quest?'':'primary')+quest)}
  </section>`
}
function mountPicker(g:Game){
  if(!g.mounts.length)return 'Recruit Gale or Rillhart for long trips.'
  const selected=g.mount
  const options=g.mounts.map(m=>`<button data-do="mount${m.id}" aria-pressed="${selected===m}" ${m.hp?'':'disabled'}>
    ${face(m)}<span>${nameOf(m)}<small>${m.hp?travelSkill(m)+' · '+Math.floor(g.save.adventure.rides[m.id]/1000)%60+'/60s':'Needs healing'}</small></span></button>`).join('')
  return `<div class="mountPicker" role="group" aria-label="Travel mount"><b>Travel mount</b>${options}</div>`
}
function teamPanel(g:Game,scene:number,swap:boolean){
  const lineup=g.lineup,party=g.party,who=g.detail,m=party[who]
  const active=lineup.includes(who),full=lineup.length===g.teamSize
  const stage=(g.teamSize===3?[1,0,2]:g.teamSize===4?[1,0,2,3]:[3,1,0,2,4]).map(slot=>{
    const i=lineup[slot],unit=party[i]
    if(!unit)return `<button class="vacancy" data-do="fill${slot}" aria-label="Choose a support"><span>+</span><small>Support</small></button>`
    const name=nameOf(unit),role=slot?'Support':'Leader'
    return `<button data-do="slot${slot}" class="teamSlot ${slot?'':'captain'}" aria-label="${role} · ${name}" aria-pressed="${i===who}">
      ${actor(unit)}<span><small>${role}</small><strong>${name}</strong>${meter(unit.hp,stats(unit).hp,'hp')}</span>
    </button>`
  }).join('')
  const choices=party.map((unit,i)=>{
    const slot=lineup.indexOf(i),role=slot<0?'Reserve':slot===0?'Leader':'Support'
    return `<button data-do="detail${i}" aria-label="${nameOf(unit)} · ${role}" title="${nameOf(unit)} · ${role}"
      aria-pressed="${i===who}" class="${slot>=0?'onTeam':''}">
      ${face(unit)}${slot>=0?`<b>${slot?'✓':'★'}</b>`:''}</button>`
  }).join('')
  const buttons=swap?
    btn('cancelSwap','Cancel')+lineup.slice(1).map((idx,n)=>btn('swap'+n,nameOf(party[idx]))).join(''):
    btn('companion','Details')+(who===0?btn('spells','Auto spells')+btn('close','Done','primary'):
      btn('lead','Set leader','',!m.hp)+btn(active?'remove':full?'swap':'add',
        active?'Remove':full?'Swap in':'Add to team',active?'':'primary',!active&&!m.hp))
  return `<div class="teamLayout">
    <div class="scenic ${g.teamSize>3?'wideTeam':''}" style="--slots:${g.teamSize}" data-land="${scene}">${stage}</div>
    <div class="teamPicker">
      ${rowTitle('Companions',lineup.length+' / '+g.teamSize+' active')}
      <div class="teamChoices">${choices}</div>
      <p>${party.length===1?'Use Link to recruit your first support.':travelSkill(m)?'Choose your travel mount on the map.':!active&&!full?'Add this companion to your battle team.':'Your team joins battles automatically.'}</p>
    </div>
    </div><div class="teamControls">
      <div class="teamSelection" aria-live="polite">${pic('type'+m.id)}<div>
        <strong>${swap?'Swap out':nameOf(m)}</strong>
        <small>${swap?'For '+nameOf(m):'Lv. '+m.level+' · '+m.hp+' / '+stats(m).hp+' HP'}</small>
      </div></div>${actions(buttons)}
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
    if(name.startsWith('npc'))a=portrait(-1,false,keepers[+name.slice(3)].character)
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
    const text=!hp?'Out':casting?lastMove:hp+' / '+max+' HP'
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
  private swapping=false
  private mini:Minimap
  private showing:Game['fight']=null
  private updates:((game:Game)=>void)[]=[]
  constructor(public g:Game,public r:Renderer){
    this.mini=new Minimap(g)
    g.render=()=>this.draw()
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
    if(g.pane!=='party')this.swapping=false
    this.modal.dataset.pane=g.pane
    this.hud.inert=!!g.pane
    this.hud.hidden=g.pane==='creation'
    if(this.hud.hidden){
      this.modal.className='show'
      if(!this.modal.childElementCount)mountCreation(this.modal,g.save.character,c=>g.createCharacter(c),g.save.gear)
      return
    }
    if(!g.fight||this.showing!==g.fight)this.drawHud()
    if(g.pane){
      if(!this.modal.childElementCount)this.toast.classList.remove('visible')
      this.modal.className='show'
      if(g.pane==='equipment'||g.pane==='shop'){
        mountGear(this.modal,g,g.pane)
        return
      }
      const offers=this.modal.querySelector('.petOffers')?.scrollTop
      const scroll=previous===g.pane?this.modal.firstElementChild?.scrollTop:0
      this.modal.innerHTML=g.pane==='coast'?coastPanel(g):['archive','quests','chapter'].includes(g.pane)?
        questPanel(g,g.pane==='archive',g.pane==='chapter'?this.chapter:undefined):this.panel()
      const root=this.modal.firstElementChild as HTMLElement
      if(previous!==g.pane)root.classList.add('arrive')
      paintMenu(root,g)
      drawIcons(this.modal,g)
      const pets=this.modal.querySelector('.petOffers')
      if(pets&&offers)pets.scrollTop=offers
      if(scroll)this.modal.firstElementChild!.scrollTop=scroll
      if(g.pane==='map')this.map()
    }else if(this.modal.childElementCount){
      this.modal.className=''
      this.modal.replaceChildren()
    }
    this.update()
  }
  private drawHud(){
    const g=this.g,s=g.save,a=starters[g.selected].mon
    this.showing=g.fight
    this.updates=[]
    if(g.flight){
      this.hud.className='airborne'
      this.hud.innerHTML=`<div role="status" class="passage">
        <small>${nameOf(g.flight.mount)} &nbsp;·&nbsp; ${travelSkill(g.flight.mount)}</small>
        <strong>${g.flight.destination}</strong><div><i></i></div></div>`
      return
    }
    this.lastZone=g.areaName
    const wallet=`<span class="money">${pic('coin')}${s.coins}</span>`
    const xp=progressOf(s.xp)
    const profile=`<span class="avatar">${face()}</span><span class="meter-block"><span class="row"><strong>${s.character.name}</strong><small>Lv. ${g.level}</small></span>${meter(xp.current,xp.needed,'energy')}</span>`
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
        html+=tracker(g)
        html+=btn('party',status(g.party[0]),'companion unit frame')
        html+=`<div class="explore">${tool('arena','sword','Adventures & arena (G)')}${tool('party','paw','Battle team (C)')}${tool('spells','link','Auto spells')}</div>`
        if(g.contact)html+=btn('interact',key('E')+g.contact.name,'interact frame')
        else if(s.wins===0)html+='<div class="hint">Tap to move or use WASD</div>'
      }
    }
    this.hud.className=g.fight?'battle':g.starter?'opening':'roaming'
    this.hud.innerHTML=html;drawIcons(this.hud,g)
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
      for(const update of this.updates)update(g)
      return
    }
    if(this.lastZone!==g.areaName)return this.draw()
    if(!g.starter)this.mini.update()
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
    const atlas=this.mini.full(),g=this.g
    this.modal.querySelector('.atlas')!.append(atlas)
    atlas.onclick=e=>{
      if(g.starter||g.fight)return
      const r=atlas.getBoundingClientRect()
      // Resolve the pointer while the map still has a layout box.
      const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
      const x=((screenBox.turned?v:u)*atlas.offsetWidth-atlas.clientLeft)/atlas.clientWidth
      const y=((screenBox.turned?1-u:v)*atlas.offsetHeight-atlas.clientTop)/atlas.clientHeight
      g.paneTo();g.go({x:x*mapWidth-W,y:y*H*2-H})
    }
  }
  panel(){
    const g=this.g,s=g.save
    const journey=journeyPanel(g)
    if(journey)return journey
    let heading='',body=''
    const close='<button type="button" class="close" aria-label="Close" data-do="close">×</button>'
    const coins=pic('coin')+s.coins
    const here=regionScene[g.area]
    switch(g.pane){
      case 'profile':{
        const {job}=s.character,xp=progressOf(s.xp),power=gearPower(s.gear)
        heading=s.character.name
        body=`<div class="twoCol">
          <div class="keeperBio">${scenic(here,actor())}
            <h3>${jobs[job]} · Lv. ${xp.level}</h3>
            ${meter(xp.current,xp.needed,'energy')}<small>${xp.current} / ${xp.needed} XP · ${s.wins} wins</small>
            <div class="stats">${Object.entries(keeperStats(job,s.xp,power)).map(([k,v])=>`<span>${k}<strong>${v}</strong></span>`).join('')}</div>
          </div>
          <div>${rowTitle('Class abilities',power+' gear power')}
          <div class="perks">${perks(job).map(p=>`<div class="${g.level>=p.level?'active':''}"><b>Lv. ${p.level}</b>
            <div><strong>${p.name}${g.level>=p.level?' ✓':''}</strong><small>${p.description}</small></div></div>`).join('')}</div></div>
        </div>${actions(btn('spells','Auto spells')+btn('equipment','Equipment','primary'))}`
        break
      }
      case 'guide':heading='Field notes';body=`<div class="notes">
        ${[
          ['map','Explore','Tap the ground, drag to steer or use WASD. Hold Shift to angle a step by 22.5°. Open the map with M.'],
          ['scroll','Follow the story','Tap the tracker to travel. Open the scroll with Q to read a chapter or claim gear.'],
          ['paw','Travel mounts','Open the map to choose Gale for flight or Rillhart for ground travel. Ride from reserve. Earn 40 XP per minute and 600 bonus XP every 30 minutes on that mount.'],
          ['paw','Battle team','Pick a team with C or the paw. Tap a portrait to follow a fighter and its target. Tap 1× to slow the battle.'],
          ['link','Recruit a creature','Equip Link before a battle. Tap a wild creature to target it or approach the nearest one. Link catches it at 30% HP. A repeat link earns 25 coins.'],
          ['sword','Adventures','Open the sword (G) for side quests, guilds and markets. The arena and daily boss open at keeper Lv. 5.'],
          ['market','Visit Willow Market','Open the backpack with B to travel to town. Manage equipment with I and companions with C.']
        ].map(([icon,title,copy])=>`<div>${pic(icon)}<div><strong>${title}</strong><p>${copy}</p></div></div>`).join('')}
        </div>${actions(btn('close','Got it','primary'))}`;break
      case 'spells':heading='Keeper spells';body=`${loadout(g)}
        <p>Tap an equipped spell to free a slot. Your keeper casts automatically. Link catches the creature you tap or approach at 30% HP.</p>
        ${actions(btn('guide','Field notes')+btn('close','Done','primary'))}`;break
      case 'bag':{
        heading='Backpack'
        body=`${rowTitle('Supplies',coins)}<div class="item">${pic('potion')}<div><strong>Berry potion × ${s.potions}</strong><p>Restores one companion to full health.</p></div>
          ${g.starter?'':btn('party','Use','',!s.potions)}</div>
          <div class="bagMenu">${btn('equipment',pic('equipment')+'Equipment')+btn('spells',pic('link')+'Auto spells')+
          (g.starter?'':btn('quests',pic('scroll')+'Quest log')+btn('walkMarket',pic('market')+'Go to market'))}</div>`
        break
      }
      case 'inn':
        heading='Rest by the fire'
        body=scenic(g.area===5?16:0,'')+
          `<p>Wake at <b>${timeLabel(s.time+restDuration)}</b> with all companions at full health.</p>`+
          actions(btn('rest',`Rest for ${restHours} hours · Free`,'primary'))
        break
      case 'party':
        heading='Battle team'
        body=teamPanel(g,here,this.swapping)
        break
      case 'journal':case 'companion':{
        const journal=g.pane==='journal'
        heading=journal?'Creature album':'Companions'
        const list=journal?species.map((_,i)=>s.party.find(a=>a.id===i)??makeMon(i)):s.party
        const m=list[g.detail]||list[0],a=species[m.id],vals=stats(m)
        const seen=(id:number)=>!!(s.adventure.seen&1<<id)
        const have=(id:number)=>s.party.some(c=>c.id===id)
        const status=have(m.id)?(m.crowned?'Event crown · +5% attack':'Recruited'):seen(m.id)?'Discovered':'Unseen · Find this creature in the wild'
        body=`<div class="roster">${list.map((q,i)=>btn('detail'+i,face(q),(i===g.detail?'chosen ':'')+(journal&&!have(q.id)?seen(q.id)?'sighted':'unseen':''))).join('')}</div>
          ${journal?`<p class="albumHint">${list.filter(c=>seen(c.id)).length}/${list.length} seen · ${status}${seen(m.id)&&!have(m.id)?btn('adv:bond:'+m.id,'Win to recruit'):''}</p>`:''}
          <div class="twoCol">
          <div class="dossier">
            ${scenic([9,4,2,0,11,7,16,16,16,7,2][m.id],actor(m))}
            <div class="name">${nameOf(m)} ${type(m)}</div>
            <small>Lv. ${m.level} · ${m.xp} / ${xpNeeded(m)} XP${travelSkill(m)?' · '+travelSkill(m):''}${journal?(m.id===9?' · SW of Willowbrook':m.id===10?' · Reedwater':''):''}</small>
            <div class="stats">${Object.entries(vals).map(([k,v])=>`<span>${k==='hp'?'HP':k} <strong>${k==='hp'?m.hp+'/':''}${v}${['critical','dodge'].includes(k)?'%':''}</strong></span>`).join('')}</div>
          </div>
          <div>${rowTitle('Techniques',evolved(m)?'Evolved':'Base form')}
            <div class="techniques">${movesFor(m.id).map((move,i)=>`<div>
              ${pic('skill'+m.id+'-'+i)}<strong>${move.name}</strong><small>${i?move.cooldown+'s cooldown':'Basic attack'}</small>
              <span>${move.description}</span></div>`).join('')}
              <details><summary>Special attacks · ${specialAttacks.filter(a=>m.level>=a.level).length}/3 unlocked</summary>
              <small>Every third attack · Strongest first</small><section class="techniques">
              ${specialAttacks.map(a=>`<div class="${m.level<a.level?'dormant':''}">${pic('skill'+m.id+'-'+a.move)}<strong>${a.name}</strong>
              <small>Lv. ${a.level}${m.level>=a.level?' ✓':''}</small><span>${a.description}</span></div>`).join('')}</section></details>
            </div>
            <p class="evolution">${!evolved(m)?'Evolves into '+a.evolution+' at Lv. 4':'Evolved from '+a.name}</p>
          </div>
          </div>`
        if(!journal)body+=actions(btn('potion',pic('potion')+'Potion × '+s.potions,'',!s.potions||m.hp===vals.hp||!!g.fight)+btn('backTeam','Battle team','primary'))
        break
      }
      case 'map':heading='Willow Vale & Sunspire';body=`<div class="atlas"></div><div class="legend">
        <p><span>You</span><span>Wild creatures</span><span class="questKey">Quest</span><span class="survey">Compasses · ${g.surveyCount}/10</span></p>
        ${g.starter?'Choose a companion to start exploring.':g.fight?'':mountPicker(g)}${g.fight||g.starter?'':btn('coast','Sunspire Coast · '+(s.lights===15?'Restored':signalCount(s.lights)+'/3')+'  ›','coastLink')}</div>`;break
      case 'updates':heading='Game updates';body=this.appUpdates.panel();break
      case 'settings':
        heading='Wildlands · Settings'
        body=`<div class="settingsBody">
          <div class="mixer">${channels.map(key=>volumeRow(g,key)).join('')}</div>
          <div class="prefs">${[['footsteps','Footsteps',g.sound.footsteps],['closeView','Close camera (Z)',s.close],['low','Reduced effects',s.low]].map(([k,l,v])=>`<button data-do="${k}" role="switch" aria-checked="${v}">${l}<span>${v?'On':'Off'}</span></button>`).join('')}</div></div>
          <p>Progress saves on this device.</p>${actions(btn('guide','Field notes')+(nativeAndroid&&!g.fight?btn('updates','Check for updates'):'')+(canExpand?btn('fullscreen',expanded()?'Exit fullscreen':'Fullscreen'):'')+btn('close','Resume','primary'))}`;break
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
    return `<section class="panel frame ${g.pane==='companion'||g.pane==='journal'?'bestiary':''}" role="dialog" aria-modal="true" aria-label="${heading}">${close}<h2>${heading}</h2>${body}</section>`
  }
  close(){
    if(this.g.pane==='creation')return
    if(this.g.pane==='updates')return this.g.paneTo('settings')
    if(this.g.pane==='companion')return this.g.paneTo('party')
    if(this.swapping){this.swapping=false;return this.draw()}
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
    if(action==='fullscreen'){
      void toggleDisplay().then(ok=>{if(!ok)g.notify('Fullscreen unavailable in this browser')})
      return
    }
    if(action==='close')return this.close()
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
    if(/^equip[0-3]$/.test(action))return g.equipSpell(moves[i])
    if(action.startsWith('chapter')){
      this.chapter=Number(action.slice(7))
      return g.paneTo('chapter')
    }
    if(action.startsWith('mount'))return g.selectMount(Number(action.slice(5)))
    if(action==='followSignal')return g.followSignal()
    if(action==='trackQuest')return g.trackQuest()
    if(action==='claimQuest')return g.claimQuest()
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
    if(action==='backTeam')return g.paneTo('party')
    if(g.pane==='party'){
      if(action==='companion')return g.paneTo('companion')
      if(action==='swap'||action==='cancelSwap'){
        this.swapping=action==='swap'
        return this.draw()
      }
      this.swapping=false
      if(action.startsWith('fill')){
        const reserve=g.party.findIndex((m,index)=>m.hp>0&&!g.lineup.includes(index))
        if(reserve<0)return g.notify(g.party.length===g.lineup.length?'Recruit a companion with Link first':'Restore a companion with a potion first')
        if(!g.lineup.includes(g.detail))return g.setSupport(g.detail)
        g.detail=reserve
        return this.draw()
      }
      if(action==='add'||action==='remove')return g.setSupport(g.detail)
      if(/^swap[0-3]$/.test(action))return g.setSupport(g.detail,i)
      if(action.startsWith('slot')){g.detail=g.lineup[i];return this.draw()}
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
